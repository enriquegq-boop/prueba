package com.enriquegq.purgatorio

import android.annotation.SuppressLint
import android.app.Activity
import android.content.Context
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.os.VibrationEffect
import android.os.Vibrator
import android.provider.Settings
import android.util.Log
import android.view.View
import android.view.ViewGroup
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.view.WindowManager
import android.webkit.ConsoleMessage
import android.webkit.JavascriptInterface
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import java.io.ByteArrayInputStream
import org.json.JSONArray
import org.json.JSONObject

private const val HOST = "purgatorio.local"

/** Muestra el juego, que viene completo dentro de la app, y le presta vibración, compartir y la sala local. */
@Suppress("DEPRECATION")
class MainActivity : Activity() {
    private lateinit var raiz: FrameLayout
    private var web: WebView? = null
    private var lista = false
    private var bordes = 0 to 0
    private val sala = Servidor({ assets.open("www/$it") }, object : Servidor.Oyente {
        override fun abre(id: Int) = avisa("abre", id); override fun texto(id: Int, t: String) = avisa("msg", id, t); override fun cierra(id: Int) = avisa("cierra", id)
        private fun avisa(que: String, id: Int, t: String = "") { raiz.post { js("PG.red('$que',$id,${JSONObject.quote(t)})") } }
    })

    override fun onCreate(estado: Bundle?) {
        super.onCreate(estado)
        raiz = FrameLayout(this); setContentView(raiz)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        window.statusBarColor = Color.TRANSPARENT; window.navigationBarColor = Color.TRANSPARENT
        if (Build.VERSION.SDK_INT >= 28) window.attributes = window.attributes.apply { layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES }
        if (Build.VERSION.SDK_INT >= 29) { window.isNavigationBarContrastEnforced = false; window.isStatusBarContrastEnforced = false }
        window.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE)
        if (Build.VERSION.SDK_INT >= 30) { window.setDecorFitsSystemWindows(false); window.insetsController?.setSystemBarsAppearance(WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS, WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS) }
        else window.decorView.systemUiVisibility = View.SYSTEM_UI_FLAG_LAYOUT_STABLE or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION or View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR
        raiz.setOnApplyWindowInsetsListener { _, i -> medir(i); i }
        abrir()
        if (Build.VERSION.SDK_INT >= 33) onBackInvokedDispatcher.registerOnBackInvokedCallback(0) { atras() }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun abrir() {
        lista = false; sala.cierra() // una página nueva no conoce a los que estaban: se abre otra vez al continuar la partida
        val w = WebView(this); web = w
        w.settings.apply { javaScriptEnabled = true; domStorageEnabled = true; allowFileAccess = false; allowContentAccess = false; blockNetworkLoads = true; mediaPlaybackRequiresUserGesture = false; setSupportZoom(false); textZoom = (resources.configuration.fontScale * 100).toInt().coerceIn(100, 112) }
        w.overScrollMode = View.OVER_SCROLL_NEVER; w.isHapticFeedbackEnabled = false; w.setOnLongClickListener { it.hitTestTexto() }
        w.setBackgroundColor(Color.TRANSPARENT); w.alpha = 0f
        w.webViewClient = Cliente()
        w.webChromeClient = object : WebChromeClient() { override fun onConsoleMessage(m: ConsoleMessage): Boolean { Log.d("Purgatorio", "${m.message()} (${m.lineNumber()})"); return true } }
        WebView.setWebContentsDebuggingEnabled(applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE != 0)
        w.addJavascriptInterface(Puente(), "Native")
        raiz.addView(w, ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        w.loadUrl("https://$HOST/index.html")
    }

    /** Solo deja la pulsación larga (pegar, seleccionar) en los campos de texto. */
    private fun View.hitTestTexto() = (this as WebView).hitTestResult.type != WebView.HitTestResult.EDIT_TEXT_TYPE

    private fun medir(i: WindowInsets) {
        val d = resources.displayMetrics.density; val arriba: Int; val abajo: Int; val teclado: Int
        if (Build.VERSION.SDK_INT >= 30) {
            val b = i.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout()); arriba = b.top; abajo = b.bottom; teclado = i.getInsets(WindowInsets.Type.ime()).bottom
        } else { arriba = i.systemWindowInsetTop; val b = i.systemWindowInsetBottom; teclado = if (b > 150 * d) b else 0; abajo = if (teclado > 0) 0 else b }
        raiz.setPadding(0, 0, 0, teclado)
        bordes = (arriba / d).toInt() to if (teclado > 0) 0 else (abajo / d).toInt()
        js("PG.insets(${bordes.first},${bordes.second})")
    }

    private fun js(codigo: String) { if (lista) web?.evaluateJavascript("window.PG&&($codigo)", null) }
    private fun atras() { val w = web; if (!lista || w == null) finish() else w.evaluateJavascript("!!(window.PG&&PG.atras())") { if (it != "true") moveTaskToBack(true) } }
    @Deprecated("Android 12 y anteriores") override fun onBackPressed() = atras()
    override fun onPause() { super.onPause(); js("PG.pausa(true)"); if (!sala.abierta) web?.onPause() } // con la sala abierta, los demás siguen jugando
    override fun onResume() { super.onResume(); web?.onResume(); js("PG.pausa(false)") }
    override fun onDestroy() { sala.cierra(); raiz.removeAllViews(); web?.destroy(); web = null; super.onDestroy() }

    private inner class Cliente : WebViewClient() {
        override fun shouldInterceptRequest(v: WebView, r: WebResourceRequest): WebResourceResponse {
            val ruta = r.url.path.orEmpty().trimStart('/')
            if (r.url.host == HOST && ".." !in ruta) try {
                val tipo = when (ruta.substringAfterLast('.')) { "html" -> "text/html"; "js" -> "text/javascript"; "css" -> "text/css"; "woff2" -> "font/woff2"; "webp" -> "image/webp"; "bin" -> "application/octet-stream"; else -> "text/plain" }
                return WebResourceResponse(tipo, "utf-8", 200, "OK", mapOf("Cache-Control" to "no-cache"), assets.open("www/$ruta"))
            } catch (_: java.io.IOException) { }
            return WebResourceResponse("text/plain", "utf-8", 404, "Not Found", emptyMap(), ByteArrayInputStream(ByteArray(0)))
        }
        override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest) = r.url.host != HOST
        // Si el sistema cierra el motor gráfico, se vuelve a abrir: la partida está guardada
        override fun onRenderProcessGone(v: WebView, d: RenderProcessGoneDetail): Boolean { raiz.removeAllViews(); v.destroy(); if (!isFinishing) abrir(); return true }
    }

    inner class Puente {
        @JavascriptInterface fun listo() = runOnUiThread { lista = true; js("PG.insets(${bordes.first},${bordes.second})"); web?.animate()?.alpha(1f)?.setDuration(350)?.start() }
        @JavascriptInterface fun salir() = runOnUiThread { finishAndRemoveTask() }
        /** «30» vibra una vez; «0,500,80,300» alterna pausa y vibración. */
        @JavascriptInterface fun vibrar(patron: String) {
            val v = getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator ?: return
            val t = patron.split(',').mapNotNull { it.trim().toLongOrNull()?.coerceIn(0, 1000) }.take(12)
            try { when { t.isEmpty() || t.sum() == 0L -> Unit; t.size == 1 -> v.vibrate(VibrationEffect.createOneShot(t[0], VibrationEffect.DEFAULT_AMPLITUDE)); else -> v.vibrate(VibrationEffect.createWaveform((if (t[0] == 0L) t else listOf(0L) + t).toLongArray(), -1)) } } catch (_: RuntimeException) { }
        }
        @JavascriptInterface fun compartir(texto: String) = runOnUiThread { try { startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, texto), null)) } catch (_: RuntimeException) { } }
        /** Abre la sala local con ese código. Responde el puerto (0 si no se pudo) y las direcciones de este celular. */
        @JavascriptInterface fun sala(codigo: String) = JSONObject().put("puerto", sala.abre(codigo)).put("redes", lasRedes()).toString()
        @JavascriptInterface fun redes() = lasRedes().toString()
        private fun lasRedes() = JSONArray(Servidor.redes().map { (ip, tipo) -> JSONObject().put("ip", ip).put("tipo", tipo) })
        @JavascriptInterface fun manda(id: Int, texto: String) = sala.manda(id, texto)
        @JavascriptInterface fun corta(id: Int) = sala.corta(id)
        @JavascriptInterface fun cierra() = sala.cierra()
        /** Ajustes de la zona WiFi. No hay una acción oficial: si el fabricante la cambió de lugar, se abren los de redes. */
        @JavascriptInterface fun zona() = runOnUiThread {
            for (i in listOf(Intent().setClassName("com.android.settings", "com.android.settings.TetherSettings"), Intent(Settings.ACTION_WIRELESS_SETTINGS), Intent(Settings.ACTION_SETTINGS)))
                try { startActivity(i); break } catch (_: RuntimeException) { }
        }
    }
}
