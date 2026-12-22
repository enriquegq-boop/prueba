package com.enriqueapp

import android.app.Application
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import android.media.AudioAttributes
import android.os.UserManager

const val CH_ALARM = "alarma"
const val CH_RING = "sonando"
const val CH_REMIND = "recordatorios"

class App : Application() {
    override fun onCreate() {
        super.onCreate()
        val nm = getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel(CH_ALARM, "Alarma", NotificationManager.IMPORTANCE_HIGH).apply {
            description = "La alarma que se apaga resolviendo"
            setSound(null, null) // el sonido lo pone el servicio
            enableVibration(false)
            setBypassDnd(true)
            lockscreenVisibility = android.app.Notification.VISIBILITY_PUBLIC
        })
        nm.createNotificationChannel(NotificationChannel(CH_RING, "Alarma sonando", NotificationManager.IMPORTANCE_LOW).apply { setBypassDnd(true); lockscreenVisibility = android.app.Notification.VISIBILITY_PUBLIC })
        nm.createNotificationChannel(NotificationChannel(CH_REMIND, "Recordatorios", NotificationManager.IMPORTANCE_HIGH).apply {
            description = "Estudio, rutina, quehaceres y racha"
        })
        Alarms.scheduleAll(this)
        if (getSystemService(UserManager::class.java).isUserUnlocked) Reminders.scheduleAll(this)
    }
}

/** Preferencias legibles antes del primer desbloqueo, para que la alarma suene aunque el teléfono se reinicie de noche. */
fun Context.devicePrefs() = createDeviceProtectedStorageContext().getSharedPreferences("alarmas", Context.MODE_PRIVATE)!!

val ALARM_AUDIO: AudioAttributes = AudioAttributes.Builder()
    .setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build()
