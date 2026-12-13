package com.hieusy.studystudio

import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.PowerManager
import androidx.core.app.NotificationCompat

class AlarmRingReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        AlarmScheduler.ensureAlarmChannel(context)
        val alarmId = intent.getStringExtra("alarm_id") ?: "al_${System.currentTimeMillis()}"
        val time = intent.getStringExtra("time") ?: ""
        val label = intent.getStringExtra("label") ?: "Báo thức Study Studio"
        val repeat = intent.getStringExtra("repeat") ?: "once"

        // Nếu báo thức lặp hằng ngày, tự động đặt lại cho ngày mai
        if (repeat == "daily" && time.isNotEmpty()) {
            val nextMs = AlarmScheduler.computeNextTriggerMillis(time, "", "daily")
            if (nextMs != null) {
                AlarmScheduler.scheduleAlarm(context, alarmId, time, label, repeat, nextMs)
            }
        }

        val track = AlarmScheduler.pickRandomTrack(context)

        try {
            val pm = context.getSystemService(Context.POWER_SERVICE) as PowerManager
            @Suppress("DEPRECATION")
            val wl = pm.newWakeLock(
                PowerManager.SCREEN_BRIGHT_WAKE_LOCK or PowerManager.ACQUIRE_CAUSES_WAKEUP,
                "StudyStudio:AlarmWake"
            )
            wl.acquire(10_000L)
        } catch (_: Exception) {}

        val fullIntent = Intent(context, AlarmActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
            putExtra("alarm_id", alarmId)
            putExtra("time", time)
            putExtra("label", label)
            putExtra("track_title", track?.first ?: "")
            putExtra("track_url", track?.second ?: "")
        }

        val fullPi = PendingIntent.getActivity(
            context,
            ("al_ui_" + alarmId).hashCode(),
            fullIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val notif = NotificationCompat.Builder(context, AlarmScheduler.ALARM_CHANNEL_ID)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle("⏰ Báo thức · $time")
            .setContentText(label + if (track != null) " · 🎵 ${track.first}" else "")
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setFullScreenIntent(fullPi, true)
            .setAutoCancel(true)
            .build()
        nm.notify(("al_n_" + alarmId).hashCode(), notif)

        try {
            context.startActivity(fullIntent)
        } catch (_: Exception) {}
    }
}
