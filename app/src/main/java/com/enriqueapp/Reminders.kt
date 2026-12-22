package com.enriqueapp

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import org.json.JSONArray
import org.json.JSONObject
import java.util.Calendar

/** Recordatorios de estudio, rutina, quehaceres y racha. Cada cambio en la app reescribe la lista completa. */
object Reminders {
    private fun prefs(c: Context) = c.getSharedPreferences("recordatorios", Context.MODE_PRIVATE)
    private fun list(c: Context) = runCatching { JSONArray(prefs(c).getString("lista", "[]")) }.getOrDefault(JSONArray())
    fun find(c: Context, id: String) = list(c).let { a -> (0 until a.length()).map { a.getJSONObject(it) }.find { it.optString("id") == id } }

    fun save(c: Context, json: String) {
        if (prefs(c).getString("lista", "") == json) return
        prefs(c).edit().putString("lista", json).commit(); scheduleAll(c)
    }

    private fun next(o: JSONObject, from: Long): Long? {
        val days = o.optJSONArray("days").ints(); val date = o.optString("date"); val skip = o.optString("skip")
        for (i in 0..7) {
            val t = Calendar.getInstance().apply { timeInMillis = from; add(Calendar.DAY_OF_YEAR, i); set(Calendar.HOUR_OF_DAY, o.getInt("h")); set(Calendar.MINUTE, o.getInt("m")); set(Calendar.SECOND, 0); set(Calendar.MILLISECOND, 0) }
            if (date.isNotEmpty()) { val (y, m, d) = date.split("-").map { it.toInt() }; t.set(y, m - 1, d) }
            if (t.timeInMillis <= from) { if (date.isNotEmpty()) return null; continue }
            val key = "%04d-%02d-%02d".format(java.util.Locale.ROOT, t.get(Calendar.YEAR), t.get(Calendar.MONTH) + 1, t.get(Calendar.DAY_OF_MONTH))
            if (key == skip) { if (date.isNotEmpty()) return null; continue }
            if (date.isNotEmpty() || ((t.get(Calendar.DAY_OF_WEEK) + 5) % 7 + 1) in days) return t.timeInMillis
        }
        return null
    }

    fun scheduleAll(c: Context) {
        val p = prefs(c); val old = p.getStringSet("ids", emptySet())!!; val a = list(c); val ids = mutableSetOf<String>(); val now = System.currentTimeMillis()
        for (i in 0 until a.length()) { val o = a.getJSONObject(i); val t = next(o, now) ?: continue; at(c, t, pi(c, o.getString("id"))); ids += o.getString("id") }
        val am = c.getSystemService(AlarmManager::class.java); (old - ids).forEach { am.cancel(pi(c, it)) }
        p.edit().putStringSet("ids", ids).apply()
    }

    fun once(c: Context, id: String, t: Long, title: String, body: String) {
        prefs(c).edit().putString("una_$id", JSONObject().put("title", title).put("body", body).toString()).commit(); at(c, t, pi(c, "una_$id"))
    }
    fun cancelOnce(c: Context, id: String) = c.getSystemService(AlarmManager::class.java).cancel(pi(c, "una_$id"))
    fun onceData(c: Context, id: String) = prefs(c).getString(id, null)?.let { JSONObject(it) }

    private fun at(c: Context, t: Long, pi: PendingIntent) {
        val am = c.getSystemService(AlarmManager::class.java)
        try { am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, pi) } catch (e: SecurityException) { am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, pi) }
    }
    private fun pi(c: Context, id: String) = PendingIntent.getBroadcast(c, id.hashCode(), Intent(c, ReminderReceiver::class.java).putExtra("id", id), Alarms.FLAGS)
}

class ReminderReceiver : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        val id = i.getStringExtra("id") ?: return
        val o = (if (id.startsWith("una_")) Reminders.onceData(c, id) else Reminders.find(c, id)) ?: return
        val tab = when (id) { "estudio" -> "estudiar"; "rutina" -> "entrenar"; else -> "hoy" }
        val open = PendingIntent.getActivity(c, id.hashCode(), Intent(c, MainActivity::class.java).putExtra("abrir", tab).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), Alarms.FLAGS)
        c.getSystemService(NotificationManager::class.java).notify(id.hashCode(), Notification.Builder(c, CH_REMIND).setSmallIcon(R.drawable.ic_noti)
            .setContentTitle(o.optString("title")).setContentText(o.optString("body")).setStyle(Notification.BigTextStyle().bigText(o.optString("body"))).setContentIntent(open).setAutoCancel(true).build())
        if (!id.startsWith("una_")) Reminders.scheduleAll(c)
    }
}
