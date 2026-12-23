package com.enriquegq.purgatorio

import java.io.BufferedInputStream
import java.io.ByteArrayOutputStream
import java.io.EOFException
import java.io.IOException
import java.io.InputStream
import java.io.OutputStream
import java.net.Inet4Address
import java.net.InetAddress
import java.net.InetSocketAddress
import java.net.NetworkInterface
import java.net.ServerSocket
import java.net.Socket
import java.security.MessageDigest
import java.util.Base64
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.LinkedBlockingQueue
import java.util.concurrent.atomic.AtomicBoolean
import java.util.concurrent.atomic.AtomicInteger
import java.util.zip.GZIPOutputStream
import kotlin.concurrent.thread

/**
 * Sala local. Entrega la página del juego a los celulares de la misma red y habla con ellos por WebSocket.
 * No conoce el juego: pasa textos en los dos sentidos. Solo responde a direcciones locales y a quien trae el código.
 */
class Servidor(private val leer: (String) -> InputStream, private val oye: Oyente, private val tope: Int = 8192, private val ritmo: Double = 20.0) {
    interface Oyente { fun abre(id: Int); fun texto(id: Int, t: String); fun cierra(id: Int) }

    @Volatile private var puerta: ServerSocket? = null
    @Volatile private var codigo = ""
    private val enlaces = ConcurrentHashMap<Int, Enlace>()
    private val serie = AtomicInteger()
    private val abiertas = AtomicInteger()
    private val listos = ConcurrentHashMap<String, ByteArray>()
    private val fallos = ConcurrentHashMap<InetAddress, LongArray>()

    val abierta get() = puerta != null
    /** Abre la sala con ese código y devuelve el puerto, o 0 si no se pudo. Si ya estaba abierta, suelta a todos: vuelven solos. */
    @Synchronized fun abre(c: String, desde: Int = PUERTO): Int {
        codigo = c; fallos.clear(); enlaces.values.forEach { it.cuelga() }
        puerta?.let { if (!it.isClosed) return it.localPort }
        for (p in desde..desde + 9) {
            val s = ServerSocket()
            try { s.reuseAddress = true; s.bind(InetSocketAddress(p), 64) } catch (_: IOException) { s.close(); continue }
            puerta = s; thread(name = "sala", isDaemon = true) { escucha(s) }; return p
        }
        return 0
    }
    @Synchronized fun cierra() { try { puerta?.close() } catch (_: IOException) { }; puerta = null; codigo = ""; enlaces.values.forEach { it.despide() } }
    fun manda(id: Int, t: String) { enlaces[id]?.encola(1, t.toByteArray()) }
    /** Termina una conexión después de entregarle lo que ya tenía pendiente. */
    fun corta(id: Int) { enlaces[id]?.despide() }

    private fun escucha(s: ServerSocket) {
        while (!s.isClosed) {
            val c = try { s.accept() } catch (_: IOException) { if (s.isClosed) return; Thread.sleep(50); continue }
            if (abiertas.get() >= 160 || !local(c.inetAddress)) { cerrar(c); continue }
            abiertas.incrementAndGet()
            thread(name = "sala-c", isDaemon = true) { try { atiende(c) } catch (_: IOException) { } catch (_: RuntimeException) { } finally { cerrar(c); abiertas.decrementAndGet() } }
        }
    }

    private class Pedido(val ruta: String, val datos: String, val campos: Map<String, String>)
    private fun atiende(c: Socket) {
        c.soTimeout = 8000; c.tcpNoDelay = true
        val ent = BufferedInputStream(c.getInputStream()); val sal = c.getOutputStream(); val p = pedido(ent) ?: return responde(sal, 400)
        // Una página de internet no puede hacerse pasar por esta: se exige una dirección y no un nombre
        val host = p.campos["host"].orEmpty(); if (!DIRECCION.matches(host)) return responde(sal, 403)
        when (p.ruta) {
            "/sala" -> responde(sal, if (entra(p, c.inetAddress)) 200 else 403)
            "/ws" -> {
                val llave = p.campos["sec-websocket-key"]
                if (llave == null || p.campos["origin"] != "http://$host" || !entra(p, c.inetAddress)) return responde(sal, 403)
                if (enlaces.size >= 40) return responde(sal, 503)
                val firma = Base64.getEncoder().encodeToString(MessageDigest.getInstance("SHA-1").digest((llave + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").toByteArray()))
                sal.write("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: $firma\r\n\r\n".toByteArray()); sal.flush()
                Enlace(serie.incrementAndGet(), c, ent, sal).vive()
            }
            else -> {
                val ruta = if (p.ruta == "/") "invitado.html" else p.ruta.drop(1); if (!PUBLICO.matches(ruta)) return responde(sal, 404)
                // Las letras, los fondos y los sonidos ya vienen comprimidos y no cambian de una partida a otra: el navegador los guarda
                val fijo = ruta.endsWith("woff2") || ruta.endsWith("webp") || ruta.endsWith("bin"); val datos = listos.getOrPut(ruta) { val x = leer(ruta).use { it.readBytes() }; if (fijo) x else comprime(x) }
                responde(sal, 200, datos, TIPOS.getValue(ruta.substringAfterLast('.')), if (fijo) "" else "Content-Encoding: gzip\r\n", if (fijo) "max-age=604800" else "no-store")
            }
        }
    }
    private fun entra(p: Pedido, de: InetAddress): Boolean {
        val ya = System.nanoTime() / 1_000_000_000; val f = fallos.getOrPut(de) { longArrayOf(0, ya) }
        synchronized(f) {
            if (ya - f[1] > 60) { f[0] = 0; f[1] = ya }; if (f[0] >= 20) return false
            val si = codigo.isNotEmpty() && p.datos == "c=$codigo"; if (!si) f[0]++; return si
        }
    }
    private fun pedido(ent: InputStream): Pedido? {
        val fin = System.nanoTime() + 10_000_000_000; val b = ByteArrayOutputStream(1024)
        while (true) {
            // Lo que no empieza como GET se corta ya: así el navegador que prueba https primero pasa enseguida a http
            val x = ent.read(); if (x < 0 || b.size() > 16_384 || System.nanoTime() > fin || b.size() == 0 && x != 'G'.code) return null; b.write(x)
            if (x == 10) { val a = b.toByteArray(); val n = a.size; if (n > 3 && a[n - 2] == 13.toByte() && a[n - 3] == 10.toByte()) break }
        }
        val l = b.toString("ISO-8859-1").split("\r\n"); val (metodo, camino) = l[0].split(' ').takeIf { it.size == 3 } ?: return null; if (metodo != "GET" || camino.length > 200) return null
        return Pedido(camino.substringBefore('?'), camino.substringAfter('?', ""), l.drop(1).filter { ':' in it }.associate { it.substringBefore(':').trim().lowercase() to it.substringAfter(':').trim() })
    }
    private fun responde(sal: OutputStream, estado: Int, datos: ByteArray = VACIO, tipo: String = "text/plain", mas: String = "", guarda: String = "no-store") {
        sal.write("HTTP/1.1 $estado ${if (estado == 200) "OK" else "No"}\r\nContent-Type: $tipo; charset=utf-8\r\nContent-Length: ${datos.size}\r\n${mas}Cache-Control: $guarda\r\nX-Content-Type-Options: nosniff\r\nReferrer-Policy: no-referrer\r\nConnection: close\r\n\r\n".toByteArray()); sal.write(datos); sal.flush()
    }
    private fun comprime(x: ByteArray) = ByteArrayOutputStream().also { b -> GZIPOutputStream(b).use { it.write(x) } }.toByteArray()

    /** Un celular conectado. Lee en su propio hilo y escribe en otro, para que uno lento no frene a la mesa. */
    private inner class Enlace(val id: Int, val c: Socket, val ent: InputStream, val sal: OutputStream) {
        private val cola = LinkedBlockingQueue<ByteArray>(400); private val fuera = AtomicBoolean()
        fun encola(op: Int, d: ByteArray) { if (!fuera.get() && !cola.offer(marco(op, d))) cuelga() }
        fun despide() { encola(8, byteArrayOf(3, 0xE8.toByte())); if (!cola.offer(VACIO)) cuelga() }
        fun cuelga() { fuera.set(true); cerrar(c); cola.offer(VACIO) }
        fun vive() {
            enlaces[id] = this; oye.abre(id)
            thread(name = "sala-e$id", isDaemon = true) { try { while (true) { val m = cola.take(); if (m.isEmpty()) break; sal.write(m); if (cola.isEmpty()) sal.flush() }; sal.flush() } catch (_: IOException) { } finally { cuelga() } }
            try { lee() } catch (_: IOException) { } finally { enlaces.remove(id); cuelga(); oye.cierra(id) }
        }
        private fun byte() = ent.read().also { if (it < 0) throw EOFException() }
        private fun lee() {
            c.soTimeout = 14_000; val texto = ByteArrayOutputStream(); var fichas = 60.0; var antes = System.nanoTime()
            while (!fuera.get()) {
                val a = byte(); val b = byte(); val op = a and 15; val fin = a and 128 != 0; if (a and 112 != 0 || b and 128 == 0) return
                val n = when (val x = b and 127) { 126 -> (byte() shl 8) or byte(); 127 -> return; else -> x }; if (n > tope || texto.size() + n > tope) return
                val mascara = IntArray(4) { byte() }; val d = ByteArray(n); var i = 0; while (i < n) { val k = ent.read(d, i, n - i); if (k < 0) return; i += k }; for (j in 0 until n) d[j] = (d[j].toInt() xor mascara[j and 3]).toByte()
                val ya = System.nanoTime(); fichas = minOf(60.0, fichas + (ya - antes) / 1e9 * ritmo); antes = ya; if (--fichas < 0) return
                when (op) { 0, 1 -> { texto.write(d); if (fin) { val t = texto.toString("UTF-8"); texto.reset(); oye.texto(id, t) } }; 8 -> { despide(); return }; 9 -> encola(10, d); 10 -> Unit; else -> return }
            }
        }
    }

    companion object {
        const val PUERTO = 8666; private val VACIO = ByteArray(0)
        private val DIRECCION = Regex("""(\d{1,3}(\.\d{1,3}){3}|localhost)(:\d{1,5})?"""); private val PUBLICO = Regex("""invitado\.(html|js)|estilo\.css|LICENCIAS\.txt|sonidos\.bin|fuentes/[a-z0-9-]+\.woff2|fondos/[a-z]+\.webp""")
        private val TIPOS = mapOf("html" to "text/html", "js" to "text/javascript", "css" to "text/css", "txt" to "text/plain", "woff2" to "font/woff2", "webp" to "image/webp", "bin" to "application/octet-stream")
        private val DATOS = Regex("^(rmnet|r_rmnet|ccmni|cc\\dmni|ccemni|seth|sipa|umts|wwan|pdp|tun|ppp|dummy|p2p|v4-|clat|ipsec)"); private val WIFI = Regex("^(wlan|swlan|ap|softap|wl|wifi|eth|br)")
        private fun cerrar(c: Socket) { try { c.close() } catch (_: IOException) { } }
        private fun local(d: InetAddress) = d.isSiteLocalAddress || d.isLoopbackAddress || d.isLinkLocalAddress
        private fun marco(op: Int, d: ByteArray) = ByteArrayOutputStream(d.size + 10).apply { write(128 or op); when { d.size < 126 -> write(d.size); d.size < 65536 -> { write(126); write(d.size shr 8); write(d.size) }; else -> { write(127); repeat(4) { write(0) }; for (k in 24 downTo 0 step 8) write(d.size shr k) } }; write(d) }.toByteArray()

        /** Direcciones de este celular donde otros lo pueden alcanzar: por WiFi («wifi») o por su propia zona WiFi («zona»). */
        fun redes(): List<Pair<String, String>> = try {
            val l = NetworkInterface.getNetworkInterfaces()?.toList().orEmpty().filter { it.isUp && !it.isLoopback && !it.isPointToPoint && !DATOS.containsMatchIn(it.name) }
            // Cada fabricante le pone su nombre a la zona WiFi: las que no se reconocen solo se ofrecen si no hay otra
            l.filter { WIFI.containsMatchIn(it.name) && it.inetAddresses.toList().any { d -> d is Inet4Address } }.ifEmpty { l }
                .flatMap { n -> n.inetAddresses.toList().filter { it is Inet4Address && it.isSiteLocalAddress }.map { it.hostAddress.orEmpty() to if (Regex("^(wlan0|eth)").containsMatchIn(n.name)) "wifi" else "zona" } }.sortedBy { it.second }
        } catch (_: IOException) { emptyList() }
    }
}
