package com.hieusy.studystudio

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.print.PrintAttributes
import android.print.PrintManager
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private var filePathCallback: ValueCallback<Array<Uri>>? = null

    private val filePickerLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val cb = filePathCallback
        filePathCallback = null
        if (cb == null) return@registerForActivityResult
        if (result.resultCode == Activity.RESULT_OK && result.data != null) {
            val data = result.data!!
            val uris = mutableListOf<Uri>()
            data.clipData?.let { clip ->
                for (i in 0 until clip.itemCount) {
                    clip.getItemAt(i).uri?.let { uris.add(it) }
                }
            } ?: data.data?.let { uris.add(it) }
            cb.onReceiveValue(if (uris.isNotEmpty()) uris.toTypedArray() else null)
        } else {
            cb.onReceiveValue(null)
        }
    }

    inner class AndroidBridge {
        @JavascriptInterface
        fun syncReminders(jsonStr: String) {
            persistAuthCookie()
            ReminderScheduler.syncAll(applicationContext, jsonStr)
        }

        @JavascriptInterface
        fun syncAlarms(jsonStr: String) {
            persistAuthCookie()
            AlarmScheduler.syncAlarms(applicationContext, jsonStr)
        }

        @JavascriptInterface
        fun onEdwardChat() {
            StudyNudgeManager.resetTwoHours(applicationContext)
        }

        @JavascriptInterface
        fun setStudyNudgeEnabled(enabled: Boolean) {
            StudyNudgeManager.setEnabled(applicationContext, enabled)
        }

        @JavascriptInterface
        fun printPage(jobName: String) {
            runOnUiThread {
                val pm = getSystemService(Context.PRINT_SERVICE) as PrintManager
                val adapter = webView.createPrintDocumentAdapter(jobName.ifBlank { "StudyStudio_DeThi" })
                pm.print(jobName.ifBlank { "StudyStudio_DeThi" }, adapter, PrintAttributes.Builder().build())
            }
        }

        @JavascriptInterface
        fun isNativeApp(): Boolean = true
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        ReminderScheduler.ensureChannel(this)
        AlarmScheduler.ensureAlarmChannel(this)
        ReminderSyncWorker.enqueuePeriodic(this)
        StudyNudgeManager.ensureScheduled(this)
        requestNotificationPermissionIfNeeded()

        webView = WebView(this)
        setContentView(webView)

        val cm = CookieManager.getInstance()
        cm.setAcceptCookie(true)
        cm.setAcceptThirdPartyCookies(webView, true)

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            allowFileAccess = true
            allowContentAccess = true
            mediaPlaybackRequiresUserGesture = false
            mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
            loadWithOverviewMode = true
            useWideViewPort = true
            setSupportMultipleWindows(false)
            cacheMode = WebSettings.LOAD_DEFAULT
            userAgentString = "$userAgentString StudyStudioAndroid/1.0"
        }

        webView.addJavascriptInterface(AndroidBridge(), "StudyStudioAndroid")

        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                val url = request?.url?.toString() ?: return false
                if (url.startsWith(ReminderScheduler.BASE_URL) ||
                    url.contains("soundcloud.com") ||
                    url.contains("w.soundcloud.com")
                ) {
                    return false
                }
                try {
                    startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
                } catch (_: Exception) {}
                return true
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                persistAuthCookie()
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                webView: WebView?,
                filePathCallback: ValueCallback<Array<Uri>>?,
                fileChooserParams: FileChooserParams?
            ): Boolean {
                this@MainActivity.filePathCallback?.onReceiveValue(null)
                this@MainActivity.filePathCallback = filePathCallback
                return try {
                    val intent = fileChooserParams?.createIntent() ?: Intent(Intent.ACTION_GET_CONTENT).apply {
                        type = "*/*"
                        addCategory(Intent.CATEGORY_OPENABLE)
                    }
                    filePickerLauncher.launch(intent)
                    true
                } catch (_: Exception) {
                    this@MainActivity.filePathCallback = null
                    false
                }
            }
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                webView.evaluateJavascript("window.__ssHandleBack ? window.__ssHandleBack() : false") { res ->
                    if (res != "true") {
                        runOnUiThread { finish() }
                    }
                }
            }
        })

        webView.loadUrl(ReminderScheduler.BASE_URL)
    }

    override fun onPause() {
        super.onPause()
        persistAuthCookie()
    }

    private fun persistAuthCookie() {
        try {
            val cookie = CookieManager.getInstance().getCookie(ReminderScheduler.BASE_URL) ?: ""
            if (cookie.isNotEmpty()) {
                CookieManager.getInstance().flush()
                getSharedPreferences(ReminderScheduler.PREFS_NAME, Context.MODE_PRIVATE)
                    .edit()
                    .putString(ReminderScheduler.KEY_AUTH_COOKIE, cookie)
                    .apply()
            }
        } catch (_: Exception) {}
    }

    private fun requestNotificationPermissionIfNeeded() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED
            ) {
                ActivityCompat.requestPermissions(
                    this,
                    arrayOf(Manifest.permission.POST_NOTIFICATIONS),
                    1001
                )
            }
        }
    }
}
