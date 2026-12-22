package com.enriqueapp

import android.content.Context
import android.media.AudioManager
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.net.Uri

/** Candidatos por orden: si el tono elegido ya no existe, suena uno incluido en la app. */
fun toneSources(c: Context, tone: String): List<Uri> {
    val own = { id: Int -> Uri.parse("android.resource://${c.packageName}/$id") }
    return when {
        tone.startsWith("content:") -> listOf(Uri.parse(tone), own(R.raw.amanecer))
        tone == "sistema" -> listOfNotNull(RingtoneManager.getActualDefaultRingtoneUri(c, RingtoneManager.TYPE_ALARM)) + own(R.raw.campana)
        tone == "campana" -> listOf(own(R.raw.campana))
        tone == "sirena" -> listOf(own(R.raw.sirena))
        else -> listOf(own(R.raw.amanecer))
    }
}

/** Escucha previa en el editor de alarmas, al volumen elegido. */
class Preview(private val c: Context) {
    private var player: MediaPlayer? = null
    private var old = -1
    private val audio = c.getSystemService(AudioManager::class.java)

    fun play(tone: String, vol: Int) {
        stop()
        old = audio.getStreamVolume(AudioManager.STREAM_ALARM)
        runCatching { audio.setStreamVolume(AudioManager.STREAM_ALARM, Math.round(audio.getStreamMaxVolume(AudioManager.STREAM_ALARM) * vol / 100f), 0) }
        for (u in toneSources(c, tone)) {
            val p = MediaPlayer()
            try { p.setAudioAttributes(ALARM_AUDIO); p.setDataSource(c, u); p.prepare(); p.start(); player = p; return } catch (e: Exception) { p.release() }
        }
    }
    fun stop() {
        runCatching { player?.stop() }; player?.release(); player = null
        if (old >= 0) runCatching { audio.setStreamVolume(AudioManager.STREAM_ALARM, old, 0) }
        old = -1
    }
}
