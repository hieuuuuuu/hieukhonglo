package com.hieusy.studystudio

import android.content.Context
import androidx.work.Constraints
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.Worker
import androidx.work.WorkerParameters
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.TimeUnit

class ReminderSyncWorker(context: Context, params: WorkerParameters) : Worker(context, params) {
    override fun doWork(): Result {
        return try {
            val prefs = applicationContext.getSharedPreferences(ReminderScheduler.PREFS_NAME, Context.MODE_PRIVATE)
            val cookie = prefs.getString(ReminderScheduler.KEY_AUTH_COOKIE, "") ?: ""
            if (cookie.isEmpty()) return Result.success()

            val url = URL("${ReminderScheduler.BASE_URL}/api/notes")
            val conn = (url.openConnection() as HttpURLConnection).apply {
                requestMethod = "GET"
                connectTimeout = 10000
                readTimeout = 10000
                setRequestProperty("Cookie", cookie)
            }
            if (conn.responseCode == 200) {
                val text = conn.inputStream.bufferedReader().use { it.readText() }
                val root = JSONObject(text)
                val notes = root.optJSONArray("notes") ?: JSONArray()
                val active = JSONArray()
                for (i in 0 until notes.length()) {
                    val n = notes.optJSONObject(i) ?: continue
                    if (n.optBoolean("deleted", false)) continue
                    if (n.optBoolean("reminded", false)) continue
                    val remAt = n.optString("reminderAt", "").trim()
                    if (remAt.isEmpty()) continue
                    val item = JSONObject()
                    item.put("id", n.optString("id", ""))
                    item.put("title", n.optString("title", "Nhiệm vụ Study Studio"))
                    item.put("reminderAt", remAt)
                    active.put(item)
                }
                ReminderScheduler.syncAll(applicationContext, active.toString())
            }
            conn.disconnect()

            // Đồng bộ thêm danh sách Báo thức & nhạc SoundCloud báo thức từ Cloud
            try {
                val alUrl = URL("${ReminderScheduler.BASE_URL}/api/alarms")
                val alConn = (alUrl.openConnection() as HttpURLConnection).apply {
                    requestMethod = "GET"
                    connectTimeout = 10000
                    readTimeout = 10000
                    setRequestProperty("Cookie", cookie)
                }
                if (alConn.responseCode == 200) {
                    val alText = alConn.inputStream.bufferedReader().use { it.readText() }
                    AlarmScheduler.syncAlarms(applicationContext, alText)
                }
                alConn.disconnect()
            } catch (_: Exception) {}

            Result.success()
        } catch (_: Exception) {
            Result.retry()
        }
    }

    companion object {
        fun enqueuePeriodic(context: Context) {
            val constraints = Constraints.Builder()
                .setRequiredNetworkType(NetworkType.CONNECTED)
                .build()
            val req = PeriodicWorkRequestBuilder<ReminderSyncWorker>(15, TimeUnit.MINUTES)
                .setConstraints(constraints)
                .build()
            WorkManager.getInstance(context).enqueueUniquePeriodicWork(
                "study_studio_reminder_sync",
                ExistingPeriodicWorkPolicy.KEEP,
                req
            )
        }
    }
}
