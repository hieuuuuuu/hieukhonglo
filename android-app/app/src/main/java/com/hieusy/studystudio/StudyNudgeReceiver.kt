package com.hieusy.studystudio

import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.media.RingtoneManager
import android.os.PowerManager
import androidx.core.app.NotificationCompat

class StudyNudgeReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (!StudyNudgeManager.isEnabled(context)) return
        ReminderScheduler.ensureChannel(context)

        val count = StudyNudgeManager.incrementCount(context)

        // Đánh thức màn hình Honor
        try {
            val pm = context.getSystemService(Context.POWER_SERVICE) as PowerManager
            @Suppress("DEPRECATION")
            val wl = pm.newWakeLock(
                PowerManager.SCREEN_BRIGHT_WAKE_LOCK or PowerManager.ACQUIRE_CAUSES_WAKEUP,
                "StudyStudio:StudyNudgeWake"
            )
            wl.acquire(5000L)
        } catch (_: Exception) {}

        val openIntent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val openPi = PendingIntent.getActivity(
            context,
            StudyNudgeManager.NOTIF_ID,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val doneIntent = Intent(context, NotificationActionReceiver::class.java).apply {
            action = "ACTION_NUDGE_DONE"
            putExtra("notif_id", StudyNudgeManager.NOTIF_ID)
        }
        val donePi = PendingIntent.getBroadcast(
            context,
            StudyNudgeManager.NOTIF_ID + 11,
            doneIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val title = if (count <= 1) "HỌC NGAY ĐI" else "HỌC NGAY ĐI (Lần $count)"
        val msg = "Đã quá 2 tiếng ông chưa nhắn gì cho Edward rồi! Bấm Hoàn thành để tắt nhắc mỗi 5 phút."
        val soundUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)

        val notif = NotificationCompat.Builder(context, ReminderScheduler.CHANNEL_ID)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(title)
            .setContentText(msg)
            .setStyle(NotificationCompat.BigTextStyle().bigText(msg))
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOngoing(true)
            .setSound(soundUri)
            .setVibrate(longArrayOf(0, 450, 200, 450, 200, 450))
            .setContentIntent(openPi)
            .addAction(0, "✓ Hoàn thành", donePi)
            .addAction(0, "💬 Nhắn Edward", openPi)
            .build()

        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        nm.notify(StudyNudgeManager.NOTIF_ID, notif)

        // Nếu không bấm Hoàn thành, tự động bắn thông báo tiếp theo sau ĐÚNG 5 phút!
        StudyNudgeManager.scheduleNextFiveMin(context)
    }
}
