package com.enriqueapp

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews
import org.json.JSONObject

/** Widget de inicio con la racha, los puntos de hoy y los tres aros. */
class RachaWidget : AppWidgetProvider() {
    override fun onUpdate(c: Context, m: AppWidgetManager, ids: IntArray) = ids.forEach { m.updateAppWidget(it, views(c)) }

    companion object {
        fun refresh(c: Context, json: String) {
            val p = c.getSharedPreferences("widget", Context.MODE_PRIVATE)
            if (p.getString("d", "") == json) return
            p.edit().putString("d", json).apply()
            AppWidgetManager.getInstance(c).updateAppWidget(ComponentName(c, RachaWidget::class.java), views(c))
        }
        private fun views(c: Context): RemoteViews {
            val o = runCatching { JSONObject(c.getSharedPreferences("widget", Context.MODE_PRIVATE).getString("d", "{}")!!) }.getOrDefault(JSONObject())
            val n = o.optInt("streak"); val r = o.optJSONArray("rings"); val next = o.optString("next")
            return RemoteViews(c.packageName, R.layout.widget_racha).apply {
                setTextViewText(R.id.racha, "$n"); setTextViewText(R.id.dias, if (n == 1) "día seguido" else "días seguidos")
                setTextViewText(R.id.pie, if (next.isEmpty()) "${o.optInt("pts")} puntos hoy" else "Alarma $next")
                listOf(R.id.mente, R.id.cuerpo, R.id.orden).forEachIndexed { i, v -> setProgressBar(v, 100, ((r?.optDouble(i) ?: 0.0) * 100).toInt(), false) }
                setOnClickPendingIntent(R.id.raiz, PendingIntent.getActivity(c, 3, Intent(c, MainActivity::class.java), Alarms.FLAGS))
            }
        }
    }
}
