package com.hieusy.studystudio

import android.app.AlarmManager
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent

object StudyNudgeManager {
    private const val TWO_HOURS_MS = 2L * 60L * 60L * 1000L
    private const val FIVE_MIN_MS = 5L * 60L * 1000L
    const val NOTIF_ID = 990022
    private const val REQ_CODE = 990023
    private const val KEY_ENABLED = "study_nudge_enabled"
    private const val KEY_NAGGING = "study_nudge_nagging"
    private const val KEY_COUNT = "study_nudge_count"
    private const val KEY_NEXT_AT = "study_nudge_next_at"

    fun isEnabled(context: Context): Boolean {
        val prefs = context.getSharedPreferences(ReminderScheduler.PREFS_NAME, Context.MODE_PRIVATE)
        return prefs.getBoolean(KEY_ENABLED, true)
    }

    fun setEnabled(context: Context, enabled: Boolean) {
        val prefs = context.getSharedPreferences(ReminderScheduler.PREFS_NAME, Context.MODE_PRIVATE)
        prefs.edit().putBoolean(KEY_ENABLED, enabled).apply()
        if (enabled) {
            ensureScheduled(context)
        } else {
            cancelAll(context)
        }
    }

    fun ensureScheduled(context: Context) {
        if (!isEnabled(context)) return
        val prefs = context.getSharedPreferences(ReminderScheduler.PREFS_NAME, Context.MODE_PRIVATE)
        val nextAt = prefs.getLong(KEY_NEXT_AT, 0L)
        if (nextAt <= System.currentTimeMillis()) {
            resetTwoHours(context)
        } else {
            scheduleAt(context, nextAt)
        }
    }

    fun resetTwoHours(context: Context) {
        cancelNotification(context)
        val prefs = context.getSharedPreferences(ReminderScheduler.PREFS_NAME, Context.MODE_PRIVATE)
        val nextAt = System.currentTimeMillis() + TWO_HOURS_MS
        prefs.edit()
            .putBoolean(KEY_NAGGING, false)
            .putInt(KEY_COUNT, 0)
            .putLong(KEY_NEXT_AT, nextAt)
            .apply()
        if (prefs.getBoolean(KEY_ENABLED, true)) {
            scheduleAt(context, nextAt)
        }
    }

    fun incrementCount(context: Context): Int {
        val prefs = context.getSharedPreferences(ReminderScheduler.PREFS_NAME, Context.MODE_PRIVATE)
        val c = prefs.getInt(KEY_COUNT, 0) + 1
        prefs.edit().putInt(KEY_COUNT, c).putBoolean(KEY_NAGGING, true).apply()
        return c
    }

    fun scheduleNextFiveMin(context: Context) {
        if (!isEnabled(context)) return
        val nextAt = System.currentTimeMillis() + FIVE_MIN_MS
        val prefs = context.getSharedPreferences(ReminderScheduler.PREFS_NAME, Context.MODE_PRIVATE)
        prefs.edit().putBoolean(KEY_NAGGING, true).putLong(KEY_NEXT_AT, nextAt).apply()
        scheduleAt(context, nextAt)
    }

    fun restoreOnBoot(context: Context) {
        if (!isEnabled(context)) return
        val prefs = context.getSharedPreferences(ReminderScheduler.PREFS_NAME, Context.MODE_PRIVATE)
        val nagging = prefs.getBoolean(KEY_NAGGING, false)
        if (nagging) {
            scheduleNextFiveMin(context)
        } else {
            ensureScheduled(context)
        }
    }

    fun cancelAll(context: Context) {
        cancelNotification(context)
        val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val intent = Intent(context, StudyNudgeReceiver::class.java).apply {
            action = "com.hieusy.studystudio.STUDY_NUDGE"
        }
        val pi = PendingIntent.getBroadcast(
            context,
            REQ_CODE,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        am.cancel(pi)
        context.getSharedPreferences(ReminderScheduler.PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putBoolean(KEY_NAGGING, false)
            .putInt(KEY_COUNT, 0)
            .putLong(KEY_NEXT_AT, 0L)
            .apply()
    }

    fun cancelNotification(context: Context) {
        try {
            val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            nm.cancel(NOTIF_ID)
        } catch (_: Exception) {}
    }

    private fun scheduleAt(context: Context, triggerAtMillis: Long) {
        ReminderScheduler.ensureChannel(context)
        val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val intent = Intent(context, StudyNudgeReceiver::class.java).apply {
            action = "com.hieusy.studystudio.STUDY_NUDGE"
        }
        val pi = PendingIntent.getBroadcast(
            context,
            REQ_CODE,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val showIntent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val showPi = PendingIntent.getActivity(
            context,
            REQ_CODE + 1,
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
}
