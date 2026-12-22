package com.enriqueapp

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log
import org.json.JSONArray
import org.json.JSONObject
import java.util.Calendar

/** Programa las alarmas. La lista la escribe la interfaz; aquí solo se calcula cuándo toca cada una. */
object Alarms {
    const val FIRE = "com.enriqueapp.SONAR"
    const val CHECK = "com.enriqueapp.COMPROBAR"
    const val AWAKE = "com.enriqueapp.DESPIERTO"
    const val WATCH = "com.enriqueapp.VIGIA"
    const val MAX_RING = 60 * 60_000L

    fun list(c: Context): JSONArray = runCatching { JSONArray(c.devicePrefs().getString("lista", "[]")) }.getOrDefault(JSONArray())
    fun find(c: Context, id: String): JSONObject? = list(c).let { a -> (0 until a.length()).map { a.getJSONObject(it) }.find { it.optString("id") == id } }

    fun save(c: Context, json: String) {
        if (c.devicePrefs().getString("lista", "") == json) return
        c.devicePrefs().edit().putString("lista", json).commit()
        scheduleAll(c)
    }

    /** Las de una sola vez se apagan al sonar; la interfaz se entera con [takeFired]. */
    fun turnOff(c: Context, id: String) {
        val a = list(c)
        for (i in 0 until a.length()) if (a.getJSONObject(i).optString("id") == id) a.getJSONObject(i).put("on", false)
        val p = c.devicePrefs()
        p.edit().putString("lista", a.toString()).putStringSet("sonaron", p.getStringSet("sonaron", emptySet())!! + id).commit()
    }
    fun takeFired(c: Context): String {
        val s = c.devicePrefs().getStringSet("sonaron", emptySet())!!
        if (s.isNotEmpty()) c.devicePrefs().edit().remove("sonaron").commit()
        return JSONArray(s.toList()).toString()
    }

    /** Próxima vez que toca, en milisegundos, o null si está apagada. days: 1 = lunes … 7 = domingo; vacío = una sola vez. */
    fun next(a: JSONObject, from: Long = System.currentTimeMillis()): Long? {
        if (!a.optBoolean("on")) return null
        val days = a.optJSONArray("days").ints()
        for (i in 0..7) {
            val t = Calendar.getInstance().apply {
                timeInMillis = from; add(Calendar.DAY_OF_YEAR, i)
                set(Calendar.HOUR_OF_DAY, a.getInt("h")); set(Calendar.MINUTE, a.getInt("m")); set(Calendar.SECOND, 0); set(Calendar.MILLISECOND, 0)
            }
            val wd = (t.get(Calendar.DAY_OF_WEEK) + 5) % 7 + 1
            if (t.timeInMillis > from && (days.isEmpty() || wd in days)) return t.timeInMillis
        }
        return null
    }

    fun scheduleAll(c: Context) {
        val p = c.devicePrefs(); val old = p.getStringSet("ids", emptySet())!!; val now = mutableSetOf<String>(); val a = list(c)
        for (i in 0 until a.length()) {
            val o = a.getJSONObject(i); val id = o.optString("id"); val t = next(o) ?: continue
            set(c, t, fire(c, id)); now += id
        }
        val am = c.getSystemService(AlarmManager::class.java)
        (old - now).forEach { am.cancel(fire(c, it)) }
        p.edit().putStringSet("ids", now).apply()
    }

    /** Vigía: si algo cierra la app mientras suena, en un minuto la alarma vuelve sola. */
    fun watch(c: Context, on: Boolean) {
        val am = c.getSystemService(AlarmManager::class.java); val pi = action(c, WATCH, "vigia"); val t = System.currentTimeMillis() + 60_000
        if (!on) am.cancel(pi) else runCatching { am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, pi) }
    }

    fun fire(c: Context, id: String): PendingIntent = PendingIntent.getBroadcast(c, id.hashCode(), Intent(c, AlarmReceiver::class.java).setAction(FIRE).putExtra("id", id), FLAGS)
    fun action(c: Context, act: String, id: String): PendingIntent = PendingIntent.getBroadcast(c, act.hashCode(), Intent(c, AlarmReceiver::class.java).setAction(act).putExtra("id", id), FLAGS)

    /** setAlarmClock es la única que Android respeta siempre: ignora el ahorro de batería y muestra el icono de alarma. */
    fun set(c: Context, t: Long, pi: PendingIntent) {
        val am = c.getSystemService(AlarmManager::class.java)
        val show = PendingIntent.getActivity(c, 1, Intent(c, MainActivity::class.java).putExtra("abrir", "alarma"), FLAGS)
        try {
            am.setAlarmClock(AlarmManager.AlarmClockInfo(t, show), pi)
        } catch (e: SecurityException) { // Android 12 con el permiso de alarmas exactas retirado
            Log.w("EnriqueApp", "sin permiso de alarma exacta", e)
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, pi)
        }
    }

    const val FLAGS = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
}

fun JSONArray?.ints(): List<Int> = if (this == null) emptyList() else (0 until length()).map { getInt(it) }

class AlarmReceiver : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        val id = i.getStringExtra("id") ?: return
        when (i.action) {
            Alarms.FIRE -> {
                val pref = c.devicePrefs()
                val cfg = if (id == "prueba") pref.getString("prueba", null)?.let { JSONObject(it) } else Alarms.find(c, id)
                AlarmService.start(c, (cfg ?: JSONObject()).put("since", System.currentTimeMillis()).toString())
                if (cfg != null && id != "prueba" && cfg.optJSONArray("days").ints().isEmpty()) Alarms.turnOff(c, id)
                Alarms.scheduleAll(c) // deja lista la siguiente repetición
            }
            Alarms.WATCH -> AlarmService.current(c)?.let { if (!AlarmService.running) AlarmService.start(c, it.toString()) }
            Alarms.CHECK -> WakeCheck.ask(c, id)
            Alarms.AWAKE -> WakeCheck.confirm(c)
        }
    }
}

/** Reprograma todo al reiniciar, actualizar la app o cambiar la hora. */
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        Alarms.scheduleAll(c)
        if (i.action != Intent.ACTION_LOCKED_BOOT_COMPLETED) Reminders.scheduleAll(c)
        // Reiniciar el teléfono no apaga la alarma: si estaba sonando, vuelve.
        val r = c.devicePrefs().getString("sonando", null) ?: return
        val o = runCatching { JSONObject(r) }.getOrNull() ?: return
        if (AlarmService.running) return
        if (System.currentTimeMillis() - o.optLong("since") < Alarms.MAX_RING && !o.optBoolean("test")) {
            c.devicePrefs().edit().putString("prueba", r).commit()
            Alarms.set(c, System.currentTimeMillis() + 4000, Alarms.fire(c, "prueba"))
        } else c.devicePrefs().edit().remove("sonando").apply()
    }
}
