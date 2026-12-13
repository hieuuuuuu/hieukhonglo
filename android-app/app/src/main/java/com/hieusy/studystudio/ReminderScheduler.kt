package com.hieusy.studystudio

import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.RingtoneManager
import android.os.Build
import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Locale
import java.util.TimeZone

object ReminderScheduler {
    const val CHANNEL_ID = "study_studio_reminders_v1"
    const val PREFS_NAME = "study_studio_prefs"
    const val KEY_REMINDERS = "reminders_json"
    const val KEY_AUTH_COOKIE = "auth_cookie"
    const val BASE_URL = "https://study-studio-hieusy.hieusy-hust.workers.dev"

    fun ensureChannel(context: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            if (nm.getNotificationChannel(CHANNEL_ID) == null) {
                val soundUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
                val attrs = AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_NOTIFICATION)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build()
                val ch = NotificationChannel(
                    CHANNEL_ID,
                    "Nhắc nhở Study Studio",
                    NotificationManager.IMPORTANCE_HIGH
                ).apply {
                    description = "Chuông báo đúng giờ cho Nhiệm vụ & Deadline từ Study Studio"
                    enableVibration(true)
                    vibrationPattern = longArrayOf(0, 350, 200, 350)
                    enableLights(true)
                    lockscreenVisibility = android.app.Notification.VISIBILITY_PUBLIC
                    setSound(soundUri, attrs)
                }
                nm.createNotificationChannel(ch)
            }
        }
    }

    fun parseVnTimeMillis(iso: String): Long? {
        val s = iso.trim()
        if (s.length < 16) return null
        return try {
            val fmt = SimpleDateFormat("yyyy-MM-dd'T'HH:mm", Locale.US)
            fmt.timeZone = TimeZone.getTimeZone("GMT+07:00")
            fmt.parse(s.substring(0, 16))?.time
        } catch (_: Exception) {
            null
        }
    }

    fun syncAll(context: Context, jsonStr: String) {
        ensureChannel(context)
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val oldStr = prefs.getString(KEY_REMINDERS, "[]") ?: "[]"

        // Hủy các alarm cũ trước khi đặt lại
        try {
            val oldArr = JSONArray(oldStr)
            for (i in 0 until oldArr.length()) {
                val o = oldArr.optJSONObject(i) ?: continue
                val id = o.optString("id", "")
                if (id.isNotEmpty()) cancelAlarm(context, id)
            }
        } catch (_: Exception) {}

        val now = System.currentTimeMillis()
        val kept = JSONArray()
        try {
            val arr = JSONArray(jsonStr)
            for (i in 0 until arr.length()) {
                val o = arr.optJSONObject(i) ?: continue
                val id = o.optString("id", "").trim()
                val title = o.optString("title", "Nhiệm vụ Study Studio").trim()
                val remAt = o.optString("reminderAt", "").trim()
                if (id.isEmpty() || remAt.isEmpty()) continue
                val triggerMs = parseVnTimeMillis(remAt) ?: continue
                // Chỉ đặt lịch nếu còn trong tương lai (hoặc vừa trễ dưới 2 phút)
                if (triggerMs >= now - 120_000L) {
                    val fireAt = if (triggerMs < now + 1500L) now + 1500L else triggerMs
                    scheduleExact(context, id, title, fireAt)
                    val saved = JSONObject()
                    saved.put("id", id)
                    saved.put("title", title)
                    saved.put("reminderAt", remAt)
                    kept.put(saved)
                }
            }
        } catch (_: Exception) {}

        prefs.edit().putString(KEY_REMINDERS, kept.toString()).apply()
    }

    fun rescheduleSaved(context: Context) {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val raw = prefs.getString(KEY_REMINDERS, "[]") ?: "[]"
        syncAll(context, raw)
    }

    fun scheduleExact(context: Context, noteId: String, title: String, triggerAtMillis: Long) {
        ensureChannel(context)
        val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val intent = Intent(context, ReminderReceiver::class.java).apply {
            action = "com.hieusy.studystudio.ALARM_FIRE"
            putExtra("note_id", noteId)
            putExtra("title", title)
        }
        val reqCode = noteId.hashCode()
        val pi = PendingIntent.getBroadcast(
            context,
            reqCode,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val showIntent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val showPi = PendingIntent.getActivity(
            context,
            reqCode + 1,
            showIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        try {
            // setAlarmClock() là cấp báo thức hệ thống: Honor MagicOS KHÔNG BAO GIỜ chặn hoặc trễ!
            val info = AlarmManager.AlarmClockInfo(triggerAtMillis, showPi)
            am.setAlarmClock(info, pi)
        } catch (_: SecurityException) {
            try {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pi)
            } catch (_: Exception) {}
        }
    }

    fun cancelAlarm(context: Context, noteId: String) {
        val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val intent = Intent(context, ReminderReceiver::class.java).apply {
            action = "com.hieusy.studystudio.ALARM_FIRE"
        }
        val pi = PendingIntent.getBroadcast(
            context,
            noteId.hashCode(),
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        am.cancel(pi)
    }
}
