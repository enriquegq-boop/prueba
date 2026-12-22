package com.enriqueapp

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationManager
import android.content.Context
import org.json.JSONObject

/** "¿Sigues despierto?": pregunta 5 minutos después; si en 3 minutos nadie contesta, la alarma vuelve a sonar. */
object WakeCheck {
    private const val NID = 77
    fun begin(c: Context, cfg: JSONObject) {
        c.devicePrefs().edit().putString("prueba", cfg.toString()).commit()
        Alarms.set(c, System.currentTimeMillis() + 5 * 60_000, Alarms.action(c, Alarms.CHECK, "prueba"))
    }
    fun ask(c: Context, id: String) {
        val yes = Alarms.action(c, Alarms.AWAKE, id)
        val n = Notification.Builder(c, CH_REMIND).setSmallIcon(R.drawable.ic_noti).setContentTitle("¿Sigues despierto?")
            .setContentText("Toca para confirmar. En 3 minutos vuelve a sonar la alarma.").setContentIntent(yes).setAutoCancel(true)
            .setCategory(Notification.CATEGORY_ALARM).addAction(Notification.Action.Builder(null, "Sí, ya me levanté", yes).build()).build()
        c.getSystemService(NotificationManager::class.java).notify(NID, n)
        Alarms.set(c, System.currentTimeMillis() + 3 * 60_000, Alarms.fire(c, "prueba"))
    }
    fun hide(c: Context) = c.getSystemService(NotificationManager::class.java).cancel(NID)
    fun confirm(c: Context) {
        val am = c.getSystemService(AlarmManager::class.java)
        am.cancel(Alarms.fire(c, "prueba")); am.cancel(Alarms.action(c, Alarms.CHECK, "prueba"))
        hide(c)
    }
}
