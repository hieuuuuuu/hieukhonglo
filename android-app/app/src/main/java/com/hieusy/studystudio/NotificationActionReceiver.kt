package com.hieusy.studystudio

import android.app.NotificationManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

class NotificationActionReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val action = intent.action ?: return
        if (action == "ACTION_NUDGE_DONE") {
            StudyNudgeManager.resetTwoHours(context)
            return
        }
        val noteId = intent.getStringExtra("note_id") ?: return
        val title = intent.getStringExtra("title") ?: "Nhiệm vụ Study Studio"
        val notifId = intent.getIntExtra("notif_id", noteId.hashCode())

        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        nm.cancel(notifId)

        if (action == "ACTION_SNOOZE") {
            val triggerAt = System.currentTimeMillis() + 15 * 60 * 1000L
            ReminderScheduler.scheduleExact(context, noteId, title, triggerAt)
            return
        }

        if (action == "ACTION_DONE") {
            val pending = goAsync()
            Thread {
                try {
                    val prefs = context.getSharedPreferences(ReminderScheduler.PREFS_NAME, Context.MODE_PRIVATE)
                    val cookie = prefs.getString(ReminderScheduler.KEY_AUTH_COOKIE, "") ?: ""
                    val url = URL("${ReminderScheduler.BASE_URL}/api/note-action")
                    val conn = (url.openConnection() as HttpURLConnection).apply {
                        requestMethod = "POST"
                        connectTimeout = 8000
                        readTimeout = 8000
                        doOutput = true
                        setRequestProperty("Content-Type", "application/json")
                        if (cookie.isNotEmpty()) setRequestProperty("Cookie", cookie)
                    }
                    val body = JSONObject().apply {
                        put("action", "done")
                        put("noteId", noteId)
                    }.toString()
                    conn.outputStream.use { it.write(body.toByteArray(Charsets.UTF_8)) }
                    conn.responseCode
                    conn.disconnect()
                } catch (_: Exception) {
                } finally {
                    pending.finish()
                }
            }.start()
        }
    }
}
