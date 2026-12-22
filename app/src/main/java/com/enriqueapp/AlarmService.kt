package com.enriqueapp

import android.app.Notification
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioManager
import android.media.MediaPlayer
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.os.SystemClock
import android.os.VibrationEffect
import android.os.Vibrator
import android.provider.Settings
import android.util.Log
import org.json.JSONObject

/**
 * Hace sonar la alarma hasta que se resuelven los ejercicios.
 * Sube el volumen poco a poco, lo baja mientras respondes y trae de vuelta la pantalla si te sales.
 */
class AlarmService : Service() {
    private val h = Handler(Looper.getMainLooper())
    private var player: MediaPlayer? = null
    private var wake: PowerManager.WakeLock? = null
    private var cfg = JSONObject()
    private var began = 0L
    private var oldVolume = -1
    private var vibrating = false
    private var lastCall = 0L
    private var watched = 0L
    private var calling = false
    private val nm by lazy { getSystemService(NotificationManager::class.java) }
    private val audio by lazy { getSystemService(AudioManager::class.java) }
    @Suppress("DEPRECATION") private val vib by lazy { getSystemService(Vibrator::class.java) }

    override fun onBind(i: Intent?): IBinder? = null

    override fun onStartCommand(i: Intent?, flags: Int, startId: Int): Int {
        if (i?.action == STOP) { finish(); return START_NOT_STICKY }
        val s = i?.getStringExtra("cfg") ?: devicePrefs().getString("sonando", null)
        // Hay que mostrar la notificación siempre, o Android cierra el proceso.
        foreground()
        if (s == null) { finish(); return START_NOT_STICKY }
        if (running && player != null) return START_STICKY
        running = true; cfg = JSONObject(s); began = SystemClock.elapsedRealtime(); touched = 0
        devicePrefs().edit().putString("sonando", s).commit()
        if (wake?.isHeld == true) wake?.release()
        wake = getSystemService(PowerManager::class.java).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "EnriqueApp:alarma").apply { acquire(Alarms.MAX_RING + 60_000) }
        WakeCheck.hide(this)
        play(); h.removeCallbacks(loop); h.post(loop)
        call(); if (canPopUp()) openScreen()
        return START_STICKY
    }

    private fun screenIntent() = Intent(this, AlarmActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_USER_ACTION)
    private fun openScreen() { runCatching { startActivity(screenIntent()) }.onFailure { Log.w("EnriqueApp", "no se pudo abrir la pantalla", it) } }
    private fun canPopUp() = Build.VERSION.SDK_INT < 29 || Settings.canDrawOverlays(this)

    private fun notice(channel: String) = Notification.Builder(this, channel).setSmallIcon(R.drawable.ic_noti).setContentTitle("Hora de despertar")
        .setContentText("Toca aquí y resuelve para apagar la alarma").setCategory(Notification.CATEGORY_ALARM).setOngoing(true)
        .setVisibility(Notification.VISIBILITY_PUBLIC).setContentIntent(screenPi())
    private fun screenPi() = PendingIntent.getActivity(this, 2, screenIntent(), Alarms.FLAGS)

    /** Notificación fija y discreta que Android exige mientras suena. */
    private fun foreground() {
        val n = notice(CH_RING).apply { if (Build.VERSION.SDK_INT >= 31) setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE) }.build()
        if (Build.VERSION.SDK_INT >= 29) startForeground(NID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK) else startForeground(NID, n)
    }

    /** Aviso a pantalla completa: enciende la pantalla y abre los ejercicios. Se repite mientras no se vean. */
    private fun call() { hang(); nm.notify(CALL, notice(CH_ALARM).setFullScreenIntent(screenPi(), true).build()); calling = true }
    private fun hang() { if (calling) nm.cancel(CALL); calling = false }

    private fun play() {
        if (oldVolume < 0) oldVolume = audio.getStreamVolume(AudioManager.STREAM_ALARM)
        for (u in toneSources(this, cfg.optString("tone"))) {
            val p = MediaPlayer()
            try {
                p.setAudioAttributes(ALARM_AUDIO); p.setDataSource(this, u); p.isLooping = true
                p.setOnErrorListener { _, _, _ -> runCatching { p.release() }; if (player === p) player = null; true }
                p.setWakeMode(this, PowerManager.PARTIAL_WAKE_LOCK); p.prepare(); p.setVolume(0.15f, 0.15f); p.start(); player = p
                return
            } catch (e: Exception) { Log.w("EnriqueApp", "tono no disponible: $u", e); p.release() }
        }
    }

    /** Cada segundo: ajusta volumen, vibración y comprueba que la pantalla siga visible. */
    private val loop = object : Runnable {
        override fun run() {
            val t = SystemClock.elapsedRealtime(); val age = t - began
            if (age > Alarms.MAX_RING) { finish(); return }
            val inCall = audio.mode == AudioManager.MODE_IN_CALL || audio.mode == AudioManager.MODE_IN_COMMUNICATION || audio.mode == AudioManager.MODE_RINGTONE
            val idle = t - touched; val solving = AlarmActivity.visible && touched > 0 && idle < 30_000
            val ramp = (0.15f + 0.85f * (age / 45_000f)).coerceAtMost(1f)
            val v = when { inCall -> 0f; solving -> 0.12f; touched > 0 && AlarmActivity.visible -> (0.12f + 0.88f * ((idle - 30_000) / 15_000f)).coerceIn(0.12f, 1f); else -> ramp }
            if (player == null) play() // el reproductor falló: vuelve a empezar
            runCatching { player?.setVolume(v, v) }
            val max = audio.getStreamMaxVolume(AudioManager.STREAM_ALARM); val want = Math.round(max * cfg.optInt("vol", 90).coerceIn(20, 100) / 100f)
            if (audio.getStreamVolume(AudioManager.STREAM_ALARM) != want) runCatching { audio.setStreamVolume(AudioManager.STREAM_ALARM, want, 0) }
            vibrate(cfg.optBoolean("vib", true) && !inCall && !solving)
            if (t - watched > 20_000) { watched = t; Alarms.watch(this@AlarmService, true) }
            if (AlarmActivity.visible) hang()
            else if (!inCall && age > 5000 && t - lastCall > 5000) { lastCall = t; if (canPopUp()) openScreen() else call() }
            h.postDelayed(this, 1000)
        }
    }

    private fun vibrate(on: Boolean) {
        if (on == vibrating) return
        vibrating = on
        if (on) vib?.vibrate(VibrationEffect.createWaveform(longArrayOf(0, 600, 500, 600, 1300), 0), ALARM_AUDIO) else vib?.cancel()
    }

    private fun finish() {
        h.removeCallbacksAndMessages(null); hang()
        runCatching { player?.stop() }; player?.release(); player = null
        vibrate(false)
        if (oldVolume >= 0) runCatching { audio.setStreamVolume(AudioManager.STREAM_ALARM, oldVolume, 0) }
        oldVolume = -1
        if (wake?.isHeld == true) wake?.release()
        devicePrefs().edit().remove("sonando").commit()
        running = false; Alarms.watch(this, false)
        stopForeground(STOP_FOREGROUND_REMOVE); stopSelf()
    }

    override fun onDestroy() { h.removeCallbacksAndMessages(null); player?.release(); player = null; vib?.cancel(); running = false; super.onDestroy() }

    companion object {
        const val STOP = "com.enriqueapp.PARAR"
        const val NID = 76
        const val CALL = 78
        @Volatile var running = false
        /** Último toque en la pantalla de la alarma (tiempo desde el arranque). */
        @Volatile var touched = 0L
        fun start(c: Context, cfg: String) { c.startForegroundService(Intent(c, AlarmService::class.java).putExtra("cfg", cfg)) }
        fun stop(c: Context) { c.devicePrefs().edit().remove("sonando").commit(); if (running) c.startService(Intent(c, AlarmService::class.java).setAction(STOP)) }
        fun touch() { touched = SystemClock.elapsedRealtime() }
        fun solved(c: Context) {
            val cfg = current(c); stop(c)
            if (cfg != null && cfg.optBoolean("check") && !cfg.optBoolean("test")) WakeCheck.begin(c, cfg)
        }
        fun current(c: Context): JSONObject? = c.devicePrefs().getString("sonando", null)?.let { runCatching { JSONObject(it) }.getOrNull() }
    }
}
