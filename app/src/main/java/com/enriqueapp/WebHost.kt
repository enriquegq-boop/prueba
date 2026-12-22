package com.enriqueapp

import android.annotation.SuppressLint
import android.app.Activity
import android.app.NotificationManager
import android.content.Context
import android.content.res.Configuration
import android.graphics.Color
import android.media.AudioManager
import android.os.Build
import android.os.PowerManager
import android.os.VibrationEffect
import android.os.Vibrator
import android.provider.Settings
import android.speech.tts.TextToSpeech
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
import org.json.JSONObject
import java.io.ByteArrayInputStream
import java.util.Locale

/** Muestra la interfaz (HTML incluido en la app, sin internet) y le da acceso a las funciones del teléfono. */
@SuppressLint("SetJavaScriptEnabled")
class WebHost(private val act: Activity, private val alarm: Boolean, private val onDead: () -> Unit) {
    val root = FrameLayout(act)
    val web = WebView(act)
    var ready = false; private set
    var onReady: () -> Unit = {}
    private var insets = 0 to 0
    private val preview = Preview(act)
    private var tts: TextToSpeech? = null

    init {
        edgeToEdge()
        web.settings.apply {
            javaScriptEnabled = true; domStorageEnabled = true; allowFileAccess = false; allowContentAccess = false
            mediaPlaybackRequiresUserGesture = false; setSupportZoom(false)
            textZoom = (act.resources.configuration.fontScale * 100).toInt().coerceIn(100, 115)
        }
        web.overScrollMode = View.OVER_SCROLL_NEVER; web.isHapticFeedbackEnabled = false; web.setOnLongClickListener { true }
        web.setBackgroundColor(Color.TRANSPARENT); web.alpha = 0f
        web.webViewClient = Client()
        web.webChromeClient = object : WebChromeClient() {
            override fun onConsoleMessage(m: ConsoleMessage): Boolean { Log.d("EnriqueApp", "${m.message()} (${m.sourceId()}:${m.lineNumber()})"); return true }
        }
        WebView.setWebContentsDebuggingEnabled(act.applicationInfo.flags and android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE != 0)
        web.addJavascriptInterface(Bridge(), "Native")
        root.addView(web, ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        root.setOnApplyWindowInsetsListener { _, i -> applyInsets(i); consumed(i) }
        web.loadUrl("$ORIGIN/index.html" + if (alarm) "?alarm=1" else "")
    }

    fun js(code: String) { if (ready) web.evaluateJavascript("window.EA&&($code)", null) }
    fun back(orElse: () -> Unit) { if (!ready) orElse() else web.evaluateJavascript("!!(window.EA&&EA.back())") { if (it != "true") orElse() } }
    fun stopSounds() { preview.stop(); tts?.stop() }
    fun destroy() { stopSounds(); tts?.shutdown(); root.removeAllViews(); web.destroy() }

    // ───── Bordes de la pantalla
    @Suppress("DEPRECATION")
    private fun edgeToEdge() {
        val w = act.window; w.decorView // crea la ventana antes, o el tema pisaría estos ajustes
        w.statusBarColor = Color.TRANSPARENT; w.navigationBarColor = Color.TRANSPARENT
        if (Build.VERSION.SDK_INT >= 28) w.attributes = w.attributes.apply { layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES }
        if (Build.VERSION.SDK_INT >= 29) { w.isNavigationBarContrastEnforced = false; w.isStatusBarContrastEnforced = false }
        if (Build.VERSION.SDK_INT >= 30) w.setDecorFitsSystemWindows(false) else w.decorView.systemUiVisibility = LAYOUT
        w.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE)
    }

    @Suppress("DEPRECATION")
    private fun applyInsets(i: WindowInsets) {
        val d = act.resources.displayMetrics.density; val top: Int; val bottom: Int; val ime: Int
        if (Build.VERSION.SDK_INT >= 30) {
            val b = i.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout()); top = b.top; bottom = b.bottom
            ime = i.getInsets(WindowInsets.Type.ime()).bottom
        } else {
            top = i.systemWindowInsetTop; val b = i.systemWindowInsetBottom
            ime = if (b > 150 * d) b else 0; bottom = if (ime > 0) 0 else b
        }
        root.setPadding(0, 0, 0, ime)
        insets = (top / d).toInt() to if (ime > 0) 0 else (bottom / d).toInt()
        js("EA.insets(${insets.first},${insets.second})")
    }
    @Suppress("DEPRECATION")
    private fun consumed(i: WindowInsets): WindowInsets = if (Build.VERSION.SDK_INT >= 30) WindowInsets.CONSUMED else i.consumeSystemWindowInsets()

    @Suppress("DEPRECATION")
    private fun bars(top: Boolean, bottom: Boolean) {
        val w = act.window
        if (Build.VERSION.SDK_INT >= 30) {
            val s = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS; val n = WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
            w.insetsController?.setSystemBarsAppearance((if (top) s else 0) or (if (bottom) n else 0), s or n)
        } else w.decorView.systemUiVisibility = LAYOUT or (if (top) View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR else 0) or (if (bottom) View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR else 0)
    }

    // ───── Archivos de la interfaz
    private inner class Client : WebViewClient() {
        override fun shouldInterceptRequest(v: WebView, r: WebResourceRequest): WebResourceResponse {
            val path = r.url.path.orEmpty().trimStart('/')
            if (r.url.scheme == "https" && r.url.host == HOST && ".." !in path) try {
                return WebResourceResponse(mime(path), "utf-8", 200, "OK", mapOf("Cache-Control" to "no-cache"), act.assets.open("www/$path"))
            } catch (e: java.io.IOException) { Log.w("EnriqueApp", "falta $path") }
            return WebResourceResponse("text/plain", "utf-8", 404, "Not Found", emptyMap(), ByteArrayInputStream(ByteArray(0)))
        }
        override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest) = r.url.host != HOST
        override fun onRenderProcessGone(v: WebView, d: RenderProcessGoneDetail): Boolean { ready = false; onDead(); return true }
    }
    private fun mime(p: String) = when (p.substringAfterLast('.')) { "html" -> "text/html"; "js" -> "text/javascript"; "css" -> "text/css"; "woff2" -> "font/woff2"; "json" -> "application/json"; else -> "application/octet-stream" }

    // ───── Lo que la interfaz puede pedir (js/native.js)
    @Suppress("unused")
    inner class Bridge {
        private var rev = -1
        private fun ui(f: () -> Unit) = act.runOnUiThread { runCatching(f).onFailure { Log.w("EnriqueApp", it) } }
        private val main get() = act as? MainActivity

        @JavascriptInterface fun load(): String = Store.load(act).let { rev = it.second; it.first }
        @JavascriptInterface fun save(json: String) { rev = Store.save(act, json, rev) }
        @JavascriptInterface fun setAlarms(json: String) = Alarms.save(act.applicationContext, json)
        @JavascriptInterface fun fired(): String = Alarms.takeFired(act)
        @JavascriptInterface fun setReminders(json: String) = Reminders.save(act.applicationContext, json)
        @JavascriptInterface fun widget(json: String) = RachaWidget.refresh(act.applicationContext, json)
        @JavascriptInterface fun notifyAt(id: String, ms: String, title: String, body: String) = Reminders.once(act.applicationContext, id, ms.toDouble().toLong(), title, body)
        @JavascriptInterface fun cancelNotify(id: String) = Reminders.cancelOnce(act.applicationContext, id)

        @JavascriptInterface fun haptic(kind: String) {
            @Suppress("DEPRECATION") val v = act.getSystemService(Vibrator::class.java) ?: return
            val e = when (kind) {
                "tap" -> VibrationEffect.createOneShot(8, 60)
                "check", "pip" -> VibrationEffect.createOneShot(16, 120)
                "ok" -> VibrationEffect.createWaveform(longArrayOf(0, 14, 60, 22), intArrayOf(0, 110, 0, 190), -1)
                "mal" -> VibrationEffect.createWaveform(longArrayOf(0, 55, 45, 55), intArrayOf(0, 170, 0, 170), -1)
                "gana" -> VibrationEffect.createWaveform(longArrayOf(0, 20, 70, 20, 70, 60), intArrayOf(0, 120, 0, 160, 0, 220), -1)
                else -> VibrationEffect.createOneShot(45, 200)
            }
            runCatching { v.vibrate(e) }
        }

        @JavascriptInterface fun speak(text: String) = ui {
            val t = tts
            if (t != null) t.speak(text, TextToSpeech.QUEUE_FLUSH, null, "v")
            else tts = TextToSpeech(act) { ok -> if (ok == TextToSpeech.SUCCESS) tts?.run { language = Locale("es", Locale.getDefault().country.ifEmpty { "ES" }).let { l -> if (isLanguageAvailable(l) >= 0) l else Locale("es") }; speak(text, TextToSpeech.QUEUE_FLUSH, null, "v") } }
        }
        @JavascriptInterface fun hush() = ui { tts?.stop() }

        @JavascriptInterface fun perms(): String {
            val nm = act.getSystemService(NotificationManager::class.java)
            return JSONObject().put("notif", nm.areNotificationsEnabled())
                .put("exact", Build.VERSION.SDK_INT < 31 || act.getSystemService(android.app.AlarmManager::class.java).canScheduleExactAlarms())
                .put("full", Build.VERSION.SDK_INT < 34 || nm.canUseFullScreenIntent())
                .put("overlay", Settings.canDrawOverlays(act))
                .put("battery", act.getSystemService(PowerManager::class.java).isIgnoringBatteryOptimizations(act.packageName)).toString()
        }
        @JavascriptInterface fun fix(name: String) = ui { main?.fix(name) }

        @JavascriptInterface fun alarm(): String = AlarmService.current(act)?.toString() ?: "null"
        @JavascriptInterface fun alarmTouch() { if (alarm) AlarmService.touch() }
        @JavascriptInterface fun alarmSolved() { if (alarm) AlarmService.solved(act.applicationContext) }
        @JavascriptInterface fun alarmFinish() = ui { (act as? AlarmActivity)?.leave() }
        @JavascriptInterface fun testAlarm(json: String) {
            act.devicePrefs().edit().putString("prueba", JSONObject(json).put("test", true).toString()).commit()
            Alarms.set(act.applicationContext, System.currentTimeMillis() + 5000, Alarms.fire(act.applicationContext, "prueba"))
        }

        @JavascriptInterface fun ready() = ui {
            if (ready) return@ui
            ready = true; js("EA.insets(${insets.first},${insets.second})")
            web.animate().alpha(1f).setDuration(160).start(); onReady()
        }
        @JavascriptInterface fun preview(tone: String, vol: Int) = ui { act.volumeControlStream = AudioManager.STREAM_ALARM; preview.play(tone, vol) }
        @JavascriptInterface fun stopPreview() = ui { act.volumeControlStream = AudioManager.USE_DEFAULT_STREAM_TYPE; preview.stop() }
        @JavascriptInterface fun pickTone() = ui { main?.pickTone() }
        @JavascriptInterface fun exportData(name: String, json: String) = ui { main?.export(name, json) }
        @JavascriptInterface fun importData() = ui { main?.import() }
        @JavascriptInterface fun dark(): Boolean = act.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK == Configuration.UI_MODE_NIGHT_YES
        @JavascriptInterface fun bars(top: Boolean, bottom: Boolean) = ui { this@WebHost.bars(top, bottom) }
        @JavascriptInterface fun keepOn(on: Boolean) = ui { if (on) act.window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON) else if (!alarm) act.window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON) }
    }

    companion object {
        private const val HOST = "enriqueapp.local"
        private const val ORIGIN = "https://$HOST"
        @Suppress("DEPRECATION") private const val LAYOUT = View.SYSTEM_UI_FLAG_LAYOUT_STABLE or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
    }
}
