package com.hieusy.studystudio

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == Intent.ACTION_BOOT_COMPLETED ||
            intent.action == Intent.ACTION_MY_PACKAGE_REPLACED
        ) {
            ReminderScheduler.rescheduleSaved(context)
            AlarmScheduler.rescheduleSaved(context)
            StudyNudgeManager.restoreOnBoot(context)
            ReminderSyncWorker.enqueuePeriodic(context)
        }
    }
}
