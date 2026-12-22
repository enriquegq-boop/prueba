package com.enriqueapp

import android.annotation.SuppressLint
import android.app.Activity
import android.app.KeyguardManager
import android.content.Intent
import android.content.res.Configuration
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.UserManager
import android.util.Log
import android.view.KeyEvent
import android.view.WindowManager

/** Pantalla de la alarma. No tiene botón de apagar ni de posponer: solo se cierra resolviendo. */
class AlarmActivity : Activity() {
    private var host: WebHost? = null
    private var since = 0L
    private val h = Handler(Looper.getMainLooper())

    override fun onCreate(b: Bundle?) {
        super.onCreate(null)
        @Suppress("DEPRECATION")
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON or WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON)
        if (Build.VERSION.SDK_INT >= 27) { setShowWhenLocked(true); setTurnScreenOn(true) }
        since = AlarmService.current(this)?.optLong("since") ?: run { finishAndRemoveTask(); return }
        if (Build.VERSION.SDK_INT >= 33) onBackInvokedDispatcher.registerOnBackInvokedCallback(1_000_000) { }
        // Antes del primer desbloqueo no hay acceso a tu progreso: se usa el reto básico.
        if (!getSystemService(UserManager::class.java).isUserUnlocked) { plainChallenge("bloqueado"); return }
        try {
            val w = WebHost(this, true) { plainChallenge("la interfaz se cerró") }
            host = w; w.onReady = { h.removeCallbacksAndMessages(null) }; setContentView(w.root)
            h.postDelayed({ if (!w.ready) plainChallenge("la interfaz no cargó") }, if (applicationInfo.flags and android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE != 0) 120_000 else 15_000)
        } catch (e: Exception) { Log.w("EnriqueApp", e); plainChallenge("sin WebView") }
    }

    private fun plainChallenge(why: String) {
        Log.w("EnriqueApp", "reto básico: $why"); h.removeCallbacksAndMessages(null)
        host?.destroy(); host = null
        val n = AlarmService.current(this)?.optInt("n", 3) ?: 3
        setContentView(PlainChallenge(this, n) { AlarmService.solved(applicationContext); leave() })
    }

    fun leave() {
        val open = { startActivity(Intent(this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); finishAndRemoveTask() }
        val k = getSystemService(KeyguardManager::class.java)
        if (!k.isKeyguardLocked) open()
        else k.requestDismissKeyguard(this, object : KeyguardManager.KeyguardDismissCallback() {
            override fun onDismissSucceeded() = open()
            override fun onDismissCancelled() = finishAndRemoveTask()
            override fun onDismissError() = finishAndRemoveTask()
        })
    }

    override fun onNewIntent(i: Intent) {
        super.onNewIntent(i)
        // Llega una alarma nueva mientras seguía abierta la pantalla final de la anterior
        AlarmService.current(this)?.let { if (it.optLong("since") != since) recreate() }
    }
    override fun onResume() { super.onResume(); visible = true; host?.web?.onResume() }
    override fun onPause() { visible = false; super.onPause() }
    override fun onDestroy() { visible = false; h.removeCallbacksAndMessages(null); host?.destroy(); host = null; super.onDestroy() }
    override fun onConfigurationChanged(c: Configuration) { super.onConfigurationChanged(c); host?.js("EA.resume()") }

    @SuppressLint("GestureBackNavigation", "MissingSuperCall") @Deprecated("Android 12 y anteriores")
    override fun onBackPressed() { if (AlarmService.current(this) == null) leave() }

    /** Las teclas de volumen no silencian la alarma. */
    override fun dispatchKeyEvent(e: KeyEvent): Boolean = when (e.keyCode) {
        KeyEvent.KEYCODE_VOLUME_UP, KeyEvent.KEYCODE_VOLUME_DOWN, KeyEvent.KEYCODE_VOLUME_MUTE -> AlarmService.running || super.dispatchKeyEvent(e)
        else -> super.dispatchKeyEvent(e)
    }

    companion object { @Volatile var visible = false }
}
