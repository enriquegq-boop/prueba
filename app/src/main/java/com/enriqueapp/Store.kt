package com.enriqueapp

import android.content.Context
import android.util.AtomicFile
import java.io.File

/**
 * Un único archivo JSON con todo el progreso, escrito de forma atómica.
 * La app y la pantalla de la alarma tienen cada una su copia en memoria: si una guarda,
 * la otra no puede pisar esos datos hasta volver a leerlos.
 */
object Store {
    private var rev = 0
    private fun file(c: Context) = AtomicFile(File(c.filesDir, "progreso.json"))

    @Synchronized fun load(c: Context): Pair<String, Int> = (runCatching { file(c).readFully().toString(Charsets.UTF_8) }.getOrDefault("")) to rev

    /** Devuelve la nueva revisión, o la misma si la copia estaba desfasada y no se guardó. */
    @Synchronized fun save(c: Context, json: String, seen: Int): Int {
        if (seen != rev) return seen
        val f = file(c); val o = f.startWrite()
        try { o.write(json.toByteArray()); f.finishWrite(o) } catch (e: Exception) { f.failWrite(o); throw e }
        return ++rev
    }
}
