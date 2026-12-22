package com.enriqueapp

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.app.NotificationManager
import android.content.ActivityNotFoundException
import android.content.Intent
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.util.Log
import android.widget.Toast
import org.json.JSONObject

class MainActivity : Activity() {
    private var host: WebHost? = null
    private var pendingTab: String? = null
    private var pendingJs: String? = null
    private var exporting: String? = null

    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        pendingTab = intent.getStringExtra("abrir")
        exporting = b?.getString("exporting")
        start()
        if (Build.VERSION.SDK_INT >= 33) onBackInvokedDispatcher.registerOnBackInvokedCallback(0) { back() }
    }

    private fun start() {
        host?.destroy()
        host = WebHost(this, false) { start() }.also { h -> setContentView(h.root); h.onReady = { openPending() } }
    }

    private fun openPending() {
        pendingTab?.let { host?.js("EA.open(${JSONObject.quote(it)})") }; pendingTab = null
        pendingJs?.let { host?.js(it) }; pendingJs = null
    }

    override fun onNewIntent(i: Intent) { super.onNewIntent(i); pendingTab = i.getStringExtra("abrir") }

    override fun onResume() {
        super.onResume()
        // Si hay una alarma sonando, no se puede usar la app hasta resolverla.
        AlarmService.current(this)?.let {
            if (System.currentTimeMillis() - it.optLong("since") < Alarms.MAX_RING) {
                if (!AlarmService.running) AlarmService.start(this, it.toString())
                startActivity(Intent(this, AlarmActivity::class.java)); return
            }
            AlarmService.stop(this)
        }
        host?.web?.onResume(); host?.js("EA.resume()"); if (host?.ready == true) openPending()
    }
    override fun onPause() { host?.stopSounds(); host?.web?.onPause(); super.onPause() }
    override fun onDestroy() { host?.destroy(); host = null; super.onDestroy() }
    override fun onSaveInstanceState(o: Bundle) { super.onSaveInstanceState(o); if ((exporting?.length ?: 0) < 200_000) o.putString("exporting", exporting) }
    override fun onConfigurationChanged(c: Configuration) { super.onConfigurationChanged(c); host?.js("EA.resume()") }

    private fun back() { host?.back { moveTaskToBack(true) } }
    @SuppressLint("GestureBackNavigation") @Deprecated("Android 12 y anteriores") override fun onBackPressed() = back()

    // ───── Permisos
    fun fix(name: String) {
        val pkg = Uri.parse("package:$packageName")
        when (name) {
            "notif" -> if (getSystemService(NotificationManager::class.java).areNotificationsEnabled()) return else if (Build.VERSION.SDK_INT >= 33 && (!asked() || shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS)) && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                getPreferences(MODE_PRIVATE).edit().putBoolean("pedido", true).apply()
                requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 9)
            } else open(Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, packageName))
            "exact" -> if (Build.VERSION.SDK_INT >= 31) open(Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, pkg))
            "full" -> if (Build.VERSION.SDK_INT >= 34) open(Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, pkg))
            "overlay" -> open(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, pkg))
            "battery" -> @SuppressLint("BatteryLife") { open(Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, pkg)) }
        }
    }
    private fun asked() = getPreferences(MODE_PRIVATE).getBoolean("pedido", false)
    private fun open(i: Intent) = try { startActivity(i) } catch (e: ActivityNotFoundException) { startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName"))) }

    // ───── Tonos y copias
    fun pickTone() = ask(Intent(RingtoneManager.ACTION_RINGTONE_PICKER).putExtra(RingtoneManager.EXTRA_RINGTONE_TYPE, RingtoneManager.TYPE_ALARM)
        .putExtra(RingtoneManager.EXTRA_RINGTONE_SHOW_SILENT, false).putExtra(RingtoneManager.EXTRA_RINGTONE_TITLE, "Tono de la alarma"), TONE)
    fun export(name: String, json: String) { exporting = json; ask(Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json").putExtra(Intent.EXTRA_TITLE, name), EXPORT) }
    fun import() = ask(Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), IMPORT)
    @Suppress("DEPRECATION") private fun ask(i: Intent, code: Int) = try { startActivityForResult(i, code) } catch (e: ActivityNotFoundException) { say("Tu teléfono no tiene una app para esto") }
    private fun say(s: String) = Toast.makeText(this, s, Toast.LENGTH_LONG).show()

    @Deprecated("Sin AndroidX no hay alternativa")
    override fun onActivityResult(code: Int, res: Int, d: Intent?) {
        if (res != RESULT_OK || d == null) return
        try {
            when (code) {
                TONE -> {
                    @Suppress("DEPRECATION") val u = d.getParcelableExtra<Uri>(RingtoneManager.EXTRA_RINGTONE_PICKED_URI) ?: return
                    val t = RingtoneManager.getRingtone(this, u)?.getTitle(this) ?: "Tono del teléfono"
                    pendingJs = "EA.tone(${JSONObject.quote(u.toString())},${JSONObject.quote(t)})"
                }
                EXPORT -> { contentResolver.openOutputStream(d.data!!, "wt")!!.use { it.write((exporting ?: return).toByteArray()) }; exporting = null; say("Copia guardada") }
                IMPORT -> { val s = contentResolver.openInputStream(d.data!!)!!.use { it.readBytes().toString(Charsets.UTF_8) }; pendingJs = "EA.importData(${JSONObject.quote(s)})" }
            }
        } catch (e: Exception) { Log.w("EnriqueApp", e); say("No se pudo abrir ese archivo") }
    }

    private companion object { const val TONE = 1; const val EXPORT = 2; const val IMPORT = 3 }
}
