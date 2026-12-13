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
import java.util.Calendar
import java.util.TimeZone

object AlarmScheduler {
    const val ALARM_CHANNEL_ID = "study_studio_alarms_v1"
    const val KEY_ALARMS_JSON = "alarms_payload_json"

    fun ensureAlarmChannel(context: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            if (nm.getNotificationChannel(ALARM_CHANNEL_ID) == null) {
                val soundUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
                    ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
                val attrs = AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build()
                val ch = NotificationChannel(
                    ALARM_CHANNEL_ID,
                    "Báo thức Study Studio",
                    NotificationManager.IMPORTANCE_HIGH
                ).apply {
                    description = "Báo thức phát nhạc SoundCloud từ Study Studio"
                    enableVibration(true)
                    vibrationPattern = longArrayOf(0, 500, 300, 500, 300, 500)
                    lockscreenVisibility = android.app.Notification.VISIBILITY_PUBLIC
                    setSound(soundUri, attrs)
                }
                nm.createNotificationChannel(ch)
            }
        }
    }

    fun syncAlarms(context: Context, jsonStr: String) {
        ensureAlarmChannel(context)
        val prefs = context.getSharedPreferences(ReminderScheduler.PREFS_NAME, Context.MODE_PRIVATE)
        val oldRaw = prefs.getString(KEY_ALARMS_JSON, "{}") ?: "{}"

        // Hủy toàn bộ báo thức cũ trước khi đặt lại
        try {
            val oldObj = JSONObject(oldRaw)
            val oldArr = oldObj.optJSONArray("alarms") ?: JSONArray()
            for (i in 0 until oldArr.length()) {
                val a = oldArr.optJSONObject(i) ?: continue
                val id = a.optString("id", "")
                if (id.isNotEmpty()) cancelAlarm(context, id)
            }
        } catch (_: Exception) {}

        prefs.edit().putString(KEY_ALARMS_JSON, jsonStr).apply()

        try {
            val root = JSONObject(jsonStr)
            val alarms = root.optJSONArray("alarms") ?: JSONArray()
            for (i in 0 until alarms.length()) {
                val a = alarms.optJSONObject(i) ?: continue
                if (!a.optBoolean("enabled", true)) continue
                val id = a.optString("id", "").trim()
                val time = a.optString("time", "").trim()
                val date = a.optString("date", "").trim()
                val label = a.optString("label", "Báo thức Study Studio").trim()
                val repeat = a.optString("repeat", "once").trim()
                if (id.isEmpty() || time.isEmpty()) continue
                val triggerAt = computeNextTriggerMillis(time, date, repeat) ?: continue
                scheduleAlarm(context, id, time, label, repeat, triggerAt)
            }
        } catch (_: Exception) {}
    }

    fun rescheduleSaved(context: Context) {
        val prefs = context.getSharedPreferences(ReminderScheduler.PREFS_NAME, Context.MODE_PRIVATE)
        val raw = prefs.getString(KEY_ALARMS_JSON, "{}") ?: "{}"
        syncAlarms(context, raw)
    }

    fun pickRandomTrack(context: Context): Pair<String, String>? {
        return try {
            val prefs = context.getSharedPreferences(ReminderScheduler.PREFS_NAME, Context.MODE_PRIVATE)
            val raw = prefs.getString(KEY_ALARMS_JSON, "{}") ?: "{}"
            val tracks = JSONObject(raw).optJSONArray("tracks") ?: JSONArray()
            if (tracks.length() == 0) return null
            val idx = (Math.random() * tracks.length()).toInt().coerceIn(0, tracks.length() - 1)
            val tr = tracks.optJSONObject(idx) ?: return null
            val url = tr.optString("url", "").trim()
            val title = tr.optString("title", "Nhạc báo thức SoundCloud").trim()
            if (url.isEmpty()) null else Pair(title, url)
        } catch (_: Exception) {
            null
        }
    }

    fun computeNextTriggerMillis(hhmm: String, dateIso: String, repeat: String): Long? {
        val parts = hhmm.split(":")
        if (parts.size < 2) return null
        val hh = parts[0].toIntOrNull() ?: return null
        val mm = parts[1].toIntOrNull() ?: return null
        val tz = TimeZone.getTimeZone("GMT+07:00")
        val now = System.currentTimeMillis()
        val cal = Calendar.getInstance(tz)

        if (dateIso.length == 10 && repeat != "daily") {
            val dp = dateIso.split("-")
            if (dp.size == 3) {
                val y = dp[0].toIntOrNull()
                val m = dp[1].toIntOrNull()
                val d = dp[2].toIntOrNull()
                if (y != null && m != null && d != null) {
                    cal.set(y, m - 1, d, hh, mm, 0)
                    cal.set(Calendar.MILLISECOND, 0)
                    return if (cal.timeInMillis >= now - 60_000L) {
                        maxOf(cal.timeInMillis, now + 2000L)
                    } else null
                }
            }
        }

        cal.set(Calendar.HOUR_OF_DAY, hh)
        cal.set(Calendar.MINUTE, mm)
        cal.set(Calendar.SECOND, 0)
        cal.set(Calendar.MILLISECOND, 0)
        if (cal.timeInMillis <= now + 1000L) {
            cal.add(Calendar.DAY_OF_MONTH, 1)
        }
        return cal.timeInMillis
    }

    fun scheduleAlarm(
        context: Context,
        alarmId: String,
        time: String,
        label: String,
        repeat: String,
        triggerAtMillis: Long
    ) {
        ensureAlarmChannel(context)
        val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val intent = Intent(context, AlarmRingReceiver::class.java).apply {
            action = "com.hieusy.studystudio.ALARM_RING"
            putExtra("alarm_id", alarmId)
            putExtra("time", time)
            putExtra("label", label)
            putExtra("repeat", repeat)
        }
        val reqCode = ("al_" + alarmId).hashCode()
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
            am.setAlarmClock(AlarmManager.AlarmClockInfo(triggerAtMillis, showPi), pi)
        } catch (_: SecurityException) {
            try {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pi)
            } catch (_: Exception) {}
        }
    }

    fun cancelAlarm(context: Context, alarmId: String) {
        val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val intent = Intent(context, AlarmRingReceiver::class.java).apply {
            action = "com.hieusy.studystudio.ALARM_RING"
        }
        val pi = PendingIntent.getBroadcast(
            context,
            ("al_" + alarmId).hashCode(),
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        am.cancel(pi)
    }
}
