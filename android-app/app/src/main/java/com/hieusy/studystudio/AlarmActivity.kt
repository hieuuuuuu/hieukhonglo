package com.hieusy.studystudio

import android.annotation.SuppressLint
import android.app.KeyguardManager
import android.app.NotificationManager
import android.content.Context
import android.graphics.Color
import android.graphics.Typeface
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.os.Build
import android.os.Bundle
import android.os.VibrationEffect
import android.os.Vibrator
import android.view.Gravity
import android.view.WindowManager
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import java.net.URLEncoder
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class AlarmActivity : AppCompatActivity() {

    private var player: MediaPlayer? = null
    private var vibrator: Vibrator? = null
    private var scWebView: WebView? = null

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true)
            setTurnScreenOn(true)
            val km = getSystemService(Context.KEYGUARD_SERVICE) as KeyguardManager
            km.requestDismissKeyguard(this, null)
        } else {
            @Suppress("DEPRECATION")
            window.addFlags(
                WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
                    WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON or
                    WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
            )
        }
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)

        val alarmId = intent.getStringExtra("alarm_id") ?: "al"
        val time = intent.getStringExtra("time").orEmpty().ifBlank {
            SimpleDateFormat("HH:mm", Locale.getDefault()).format(Date())
        }
        val label = intent.getStringExtra("label").orEmpty().ifBlank { "Báo thức Study Studio" }
        val trackTitle = intent.getStringExtra("track_title").orEmpty()
        val trackUrl = intent.getStringExtra("track_url").orEmpty()

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setBackgroundColor(Color.parseColor("#991B1B"))
            setPadding(56, 80, 56, 80)
        }

        val kicker = TextView(this).apply {
            text = "⏰ BÁO THỨC · STUDY STUDIO"
            setTextColor(Color.parseColor("#FECACA"))
            textSize = 13f
            typeface = Typeface.DEFAULT_BOLD
            gravity = Gravity.CENTER
        }

        val clockTv = TextView(this).apply {
            text = time
            setTextColor(Color.WHITE)
            textSize = 68f
            typeface = Typeface.DEFAULT_BOLD
            gravity = Gravity.CENTER
            setPadding(0, 18, 0, 8)
        }

        val labelTv = TextView(this).apply {
            text = label
            setTextColor(Color.WHITE)
            textSize = 22f
            typeface = Typeface.DEFAULT_BOLD
            gravity = Gravity.CENTER
            setPadding(0, 0, 0, 20)
        }

        root.addView(kicker)
        root.addView(clockTv)
        root.addView(labelTv)

        val hasNet = isOnline()
        if (trackUrl.isNotEmpty() && hasNet) {
            val songTv = TextView(this).apply {
                text = "🎵 Đang phát nhạc SoundCloud: $trackTitle"
                setTextColor(Color.parseColor("#FDE68A"))
                textSize = 14f
                gravity = Gravity.CENTER
                setPadding(0, 0, 0, 18)
            }
            root.addView(songTv)

            scWebView = WebView(this).apply {
                layoutParams = LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT,
                    280
                ).apply { bottomMargin = 32 }
                settings.javaScriptEnabled = true
                settings.domStorageEnabled = true
                settings.mediaPlaybackRequiresUserGesture = false
                settings.mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
                webViewClient = WebViewClient()
                val encoded = URLEncoder.encode(trackUrl, "UTF-8")
                loadUrl("https://w.soundcloud.com/player/?url=$encoded&color=%23dc2626&auto_play=true&visual=true&show_comments=false")
            }
            root.addView(scWebView)
        } else {
            startFallbackRingtone()
        }

        startVibration()

        val stopBtn = Button(this).apply {
            text = "✓ TẮT BÁO THỨC (DẬY RỒI!)"
            setTextColor(Color.parseColor("#991B1B"))
            setBackgroundColor(Color.WHITE)
            textSize = 16f
            typeface = Typeface.DEFAULT_BOLD
            setPadding(36, 36, 36, 36)
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { bottomMargin = 20 }
            setOnClickListener {
                dismissAlarm(alarmId)
                finish()
            }
        }

        val snoozeBtn = Button(this).apply {
            text = "⏰ NGỦ THÊM 5 PHÚT"
            setTextColor(Color.WHITE)
            setBackgroundColor(Color.parseColor("#7F1D1D"))
            textSize = 15f
            typeface = Typeface.DEFAULT_BOLD
            setPadding(32, 30, 32, 30)
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            )
            setOnClickListener {
                dismissAlarm(alarmId)
                val nextMs = System.currentTimeMillis() + 5 * 60 * 1000L
                AlarmScheduler.scheduleAlarm(applicationContext, alarmId + "_snz", time, "$label (Báo lại)", "once", nextMs)
                finish()
            }
        }

        root.addView(stopBtn)
        root.addView(snoozeBtn)
        setContentView(root)
    }

    private fun isOnline(): Boolean {
        return try {
            val cm = getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
            val net = cm.activeNetwork ?: return false
            val caps = cm.getNetworkCapabilities(net) ?: return false
            caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
        } catch (_: Exception) {
            false
        }
    }

    private fun startFallbackRingtone() {
        try {
            val uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
                ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE)
            player = MediaPlayer().apply {
                setAudioAttributes(
                    AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_ALARM)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                        .build()
                )
                setDataSource(this@AlarmActivity, uri)
                isLooping = true
                prepare()
                start()
            }
        } catch (_: Exception) {}
    }

    private fun startVibration() {
        try {
            @Suppress("DEPRECATION")
            vibrator = getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
            val pattern = longArrayOf(0, 500, 400, 500, 400)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                vibrator?.vibrate(VibrationEffect.createWaveform(pattern, 0))
            } else {
                @Suppress("DEPRECATION")
                vibrator?.vibrate(pattern, 0)
            }
        } catch (_: Exception) {}
    }

    private fun dismissAlarm(alarmId: String) {
        try { player?.stop(); player?.release(); player = null } catch (_: Exception) {}
        try { vibrator?.cancel() } catch (_: Exception) {}
        try { scWebView?.destroy(); scWebView = null } catch (_: Exception) {}
        try {
            val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            nm.cancel(("al_n_" + alarmId).hashCode())
        } catch (_: Exception) {}
    }

    override fun onDestroy() {
        try { player?.stop(); player?.release(); player = null } catch (_: Exception) {}
        try { vibrator?.cancel() } catch (_: Exception) {}
        try { scWebView?.destroy(); scWebView = null } catch (_: Exception) {}
        super.onDestroy()
    }
}
