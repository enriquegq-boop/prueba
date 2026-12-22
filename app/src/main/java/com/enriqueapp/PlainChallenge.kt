package com.enriqueapp

import android.annotation.SuppressLint
import android.app.Activity
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.view.Gravity
import android.view.View
import android.widget.Button
import android.widget.GridLayout
import android.widget.LinearLayout
import android.widget.TextView
import kotlin.random.Random

/** Reto de respaldo sin WebView ni datos guardados: derivadas, límites e integrales con respuesta numérica. */
@SuppressLint("ViewConstructor", "SetTextI18n")
class PlainChallenge(act: Activity, private val total: Int, private val done: () -> Unit) : LinearLayout(act) {
    private var ok = 0; private var want = 0; private var typed = ""; private val used = mutableSetOf<String>()
    private val d = resources.displayMetrics.density
    private val count = text(16f, 0xFFC9D6FF.toInt()); private val ask = text(26f, Color.WHITE); private val out = text(40f, 0xFFFFDD3C.toInt()); private val msg = text(16f, Color.WHITE)

    init {
        orientation = VERTICAL; gravity = Gravity.CENTER_HORIZONTAL or Gravity.BOTTOM; setBackgroundColor(0xFF1C3FC4.toInt())
        val p = (20 * d).toInt(); setPadding(p, p * 2, p, p * 2)
        listOf(count, ask, out, msg).forEach { addView(it, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT).apply { bottomMargin = p / 2 }) }
        val grid = GridLayout(act).apply { columnCount = 3 }
        for (k in listOf("1", "2", "3", "4", "5", "6", "7", "8", "9", "−", "0", "⌫")) grid.addView(key(k) { press(k) }, GridLayout.LayoutParams(GridLayout.spec(GridLayout.UNDEFINED), GridLayout.spec(GridLayout.UNDEFINED, 1f)).apply { width = 0; height = (58 * d).toInt(); setMargins(p / 5, p / 5, p / 5, p / 5) })
        addView(grid, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT))
        addView(key("Comprobar", 0xFFFFDD3C.toInt(), 0xFF2B2400.toInt()) { check() }, LayoutParams(LayoutParams.MATCH_PARENT, (58 * d).toInt()).apply { topMargin = p / 2 })
        next()
    }

    private fun text(size: Float, color: Int) = TextView(context).apply { textSize = size; setTextColor(color); gravity = Gravity.CENTER }
    private fun key(t: String, bg: Int = 0x33FFFFFF, fg: Int = Color.WHITE, f: () -> Unit): View = Button(context).apply {
        text = t; textSize = 22f; isAllCaps = false; setTextColor(fg); stateListAnimator = null; background = GradientDrawable().apply { cornerRadius = 14 * d; setColor(bg) }
        contentDescription = when (t) { "⌫" -> "Borrar"; "−" -> "Signo menos"; else -> t }; setOnClickListener { AlarmService.touch(); f() }
    }

    private fun press(k: String) {
        typed = when (k) { "⌫" -> typed.dropLast(1); "−" -> if (typed.startsWith("-")) typed.drop(1) else "-$typed"; else -> if (typed.length < 5) typed + k else typed }
        out.text = typed.replace('-', '−').ifEmpty { "?" }; msg.text = ""
    }
    private fun check() {
        val v = typed.toIntOrNull() ?: return
        if (v == want) { ok++; if (ok >= total) done() else { next(); msg.text = "Correcto" } } else { val w = want; next(); msg.text = "No era. La respuesta era ${"$w".replace('-', '−')}." }
    }
    private fun next() {
        var q: Pair<String, Int>
        do q = make() while (!used.add(q.first))
        want = q.second; typed = ""; out.text = "?"; ask.text = q.first; count.text = "Resuelve para apagar la alarma: $ok de $total"
    }
    private fun s(n: Int) = if (n < 0) "− ${-n}" else "+ $n"
    private fun make(): Pair<String, Int> {
        val a = Random.nextInt(2, 8); val b = Random.nextInt(1, 10) * if (Random.nextBoolean()) 1 else -1; val c = Random.nextInt(1, 5)
        return when (Random.nextInt(4)) {
            0 -> "f(x) = ${a}x² ${s(b)}x\n\nf′($c) = ?" to 2 * a * c + b
            1 -> "lím (${a}x² ${s(b)})\nx → $c" to a * c * c + b
            2 -> "lím  (x² − ${a * a}) / (x − $a)\nx → $a" to 2 * a
            else -> "∫ de 0 a $c\nde (${2 * a}x ${s(b)}) dx" to a * c * c + b * c
        }
    }
}
