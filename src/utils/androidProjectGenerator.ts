import JSZip from 'jszip';
import { ApkProjectConfig, GeneratedFile } from '../types/project';
import { patchHtmlWithBridge } from './gasPatcher';
import { generateIconPngBlob } from './iconGenerator';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeKotlinString(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function sanitizePackageId(value: string): string {
  const cleaned = value
    .trim()
    .toLowerCase()
    .split('.')
    .map((seg) => seg.replace(/[^a-z0-9_]/g, '').replace(/^[0-9]+/, ''))
    .filter(Boolean);
  if (cleaned.length < 2) return 'com.sekolah.ramadhanhebat';
  return cleaned.join('.');
}

export function generateAndroidProjectFiles(config: ApkProjectConfig): GeneratedFile[] {
  const pkg = sanitizePackageId(config.packageId || 'com.sekolah.ramadhanhebat');
  const pkgPath = pkg.replace(/\./g, '/');
  const appName = config.appName.trim() || 'Ramadhan Hebat SD';
  const versionName = config.versionName.trim() || '1.0';
  const versionCode = Number.isFinite(config.versionCode) && config.versionCode > 0 ? Math.floor(config.versionCode) : 1;
  const rootName = appName.replace(/[^a-zA-Z0-9]/g, '') || 'RamadhanHebatSD';
  const safeExecUrl = (config.gasExecUrl || 'https://script.google.com/macros/s/ID_DEPLOYMENT_ANDA/exec').trim();

  const files: GeneratedFile[] = [
    {
      path: 'gradle.properties',
      language: 'properties',
      description: 'Konfigurasi memori JVM dan AndroidX untuk compiler Gradle.',
      content: `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
kotlin.code.style=official
`,
    },
    {
      path: 'settings.gradle.kts',
      language: 'kotlin',
      description: 'Definisi repositori Google/Maven Central dan modul :app.',
      content: `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}
rootProject.name = "${escapeKotlinString(rootName)}"
include(":app")
`,
    },
    {
      path: 'build.gradle.kts',
      language: 'kotlin',
      description: 'Deklarasi plugin Android Gradle (AGP 8.7.3) dan Kotlin 1.9.24.',
      content: `plugins {
    id("com.android.application") version "8.7.3" apply false
    id("org.jetbrains.kotlin.android") version "1.9.24" apply false
}
`,
    },
    {
      path: 'app/build.gradle.kts',
      language: 'kotlin',
      description: 'Identitas APK, target SDK, versi rilis, dan library AndroidX.',
      content: `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "${pkg}"
    compileSdk = 35

    defaultConfig {
        applicationId = "${pkg}"
        minSdk = 24
        targetSdk = 34
        versionCode = ${versionCode}
        versionName = "${escapeKotlinString(versionName)}"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.activity:activity-ktx:1.9.3")
}
`,
    },
    {
      path: 'app/src/main/AndroidManifest.xml',
      language: 'xml',
      description: 'Izin internet, nama aplikasi, ikon peluncur, dan Activity utama.',
      content: `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />

    <application
        android:allowBackup="true"
        android:icon="@mipmap/ic_launcher"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:label="${escapeXml(appName)}"
        android:supportsRtl="true"
        android:theme="@style/Theme.AppCompat.Light.NoActionBar">

        <activity
            android:name=".MainActivity"
            android:configChanges="orientation|screenSize|keyboardHidden"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

    </application>
</manifest>
`,
    },
  ];

  if (config.architecture === 'hybrid') {
    files.push({
      path: `app/src/main/java/${pkgPath}/MainActivity.kt`,
      language: 'kotlin',
      description: 'Activity native dengan AndroidBridge untuk cetak PDF serta simpan XLSX & CSV.',
      content: `package ${pkg}

import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.print.PrintAttributes
import android.print.PrintManager
import android.util.Base64
import android.webkit.*
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private var pendingCsvContent: String = ""
    private var pendingXlsxBytes: ByteArray = ByteArray(0)

    private val createCsvLauncher = registerForActivityResult(
        ActivityResultContracts.CreateDocument("text/csv")
    ) { uri: Uri? ->
        if (uri != null) {
            try {
                contentResolver.openOutputStream(uri)?.use { out ->
                    out.write(pendingCsvContent.toByteArray(Charsets.UTF_8))
                }
                Toast.makeText(this, "Laporan CSV berhasil disimpan!", Toast.LENGTH_LONG).show()
            } catch (e: Exception) {
                Toast.makeText(this, "Gagal menyimpan CSV: \${e.message}", Toast.LENGTH_LONG).show()
            }
        }
    }

    private val createXlsxLauncher = registerForActivityResult(
        ActivityResultContracts.CreateDocument("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
    ) { uri: Uri? ->
        if (uri != null) {
            try {
                contentResolver.openOutputStream(uri)?.use { out ->
                    out.write(pendingXlsxBytes)
                }
                Toast.makeText(this, "Laporan Excel (.xlsx) berhasil disimpan!", Toast.LENGTH_LONG).show()
            } catch (e: Exception) {
                Toast.makeText(this, "Gagal menyimpan XLSX: \${e.message}", Toast.LENGTH_LONG).show()
            }
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        webView = WebView(this)
        setContentView(webView)

        val cookieManager = CookieManager.getInstance()
        cookieManager.setAcceptCookie(true)
        cookieManager.setAcceptThirdPartyCookies(webView, true)

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            allowFileAccess = true
            useWideViewPort = true
            loadWithOverviewMode = true
            mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
        }

        webView.addJavascriptInterface(AndroidBridge(), "AndroidBridge")
        webView.webChromeClient = WebChromeClient()
        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                val url = request?.url?.toString() ?: return false
                if (url.startsWith("file:///android_asset/")) {
                    return false
                }
                try {
                    startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
                } catch (_: ActivityNotFoundException) {
                    Toast.makeText(this@MainActivity, "Tidak ada aplikasi untuk membuka tautan.", Toast.LENGTH_SHORT).show()
                }
                return true
            }
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) webView.goBack() else finish()
            }
        })

        webView.loadUrl("file:///android_asset/index.html")
    }

    inner class AndroidBridge {
        @JavascriptInterface
        fun printPage() {
            runOnUiThread {
                val printManager = getSystemService(Context.PRINT_SERVICE) as PrintManager
                val jobName = "${escapeKotlinString(appName.replace(/\s+/g, '_'))}"
                val adapter = webView.createPrintDocumentAdapter(jobName)
                printManager.print(
                    jobName,
                    adapter,
                    PrintAttributes.Builder().build()
                )
            }
        }

        @JavascriptInterface
        fun saveCsv(filename: String, csvContent: String) {
            runOnUiThread {
                pendingCsvContent = csvContent
                val safeName = if (filename.endsWith(".csv", ignoreCase = true)) filename else "$filename.csv"
                createCsvLauncher.launch(safeName)
            }
        }

        @JavascriptInterface
        fun saveXlsx(filename: String, base64Content: String) {
            runOnUiThread {
                try {
                    pendingXlsxBytes = Base64.decode(base64Content, Base64.DEFAULT)
                    val safeName = if (filename.endsWith(".xlsx", ignoreCase = true)) filename else "$filename.xlsx"
                    createXlsxLauncher.launch(safeName)
                } catch (e: Exception) {
                    Toast.makeText(this@MainActivity, "Gagal memproses XLSX: \${e.message}", Toast.LENGTH_LONG).show()
                }
            }
        }
    }
}
`,
    });

    const patchedHtml = patchHtmlWithBridge(
      config.rawHtml,
      safeExecUrl,
      true,
      config.exportFormat
    );
    files.push({
      path: 'app/src/main/assets/index.html',
      language: 'html',
      description: 'Halaman web Anda yang sudah disisipi jembatan fetch() & AndroidBridge.',
      content: patchedHtml,
    });
  } else {
    files.push({
      path: `app/src/main/java/${pkgPath}/MainActivity.kt`,
      language: 'kotlin',
      description: 'Activity WebView pembungkus URL /exec Google Apps Script.',
      content: `package ${pkg}

import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.print.PrintAttributes
import android.print.PrintManager
import android.view.Menu
import android.view.MenuItem
import android.webkit.*
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private val appUrl = "${escapeKotlinString(safeExecUrl)}"

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        webView = WebView(this)
        setContentView(webView)

        val cookieManager = CookieManager.getInstance()
        cookieManager.setAcceptCookie(true)
        cookieManager.setAcceptThirdPartyCookies(webView, true)

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            useWideViewPort = true
            loadWithOverviewMode = true
            setSupportMultipleWindows(false)
            cacheMode = WebSettings.LOAD_DEFAULT
        }

        webView.webChromeClient = WebChromeClient()
        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                val url = request?.url?.toString() ?: return false
                if (url.contains("script.google.com") ||
                    url.contains("googleusercontent.com") ||
                    url.contains("accounts.google.com")) {
                    return false
                }
                try {
                    startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
                } catch (_: ActivityNotFoundException) {
                    Toast.makeText(this@MainActivity, "Tidak ada aplikasi pembuka tautan.", Toast.LENGTH_SHORT).show()
                }
                return true
            }
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) webView.goBack() else finish()
            }
        })

        webView.loadUrl(appUrl)
    }

    override fun onCreateOptionsMenu(menu: Menu?): Boolean {
        menu?.add(0, 1, 0, "Cetak / Simpan PDF")
        menu?.add(0, 2, 1, "Muat Ulang")
        menu?.add(0, 3, 2, "Buka di Browser")
        return true
    }

    override fun onOptionsItemSelected(item: MenuItem): Boolean {
        return when (item.itemId) {
            1 -> {
                val printManager = getSystemService(Context.PRINT_SERVICE) as PrintManager
                val adapter = webView.createPrintDocumentAdapter("${escapeKotlinString(rootName)}")
                printManager.print("${escapeKotlinString(rootName)}", adapter, PrintAttributes.Builder().build())
                true
            }
            2 -> {
                webView.reload()
                true
            }
            3 -> {
                startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(appUrl)))
                true
            }
            else -> super.onOptionsItemSelected(item)
        }
    }
}
`,
    });
  }

  const artifactName = `${rootName}-APK`;
  files.push({
    path: '.github/workflows/build-apk.yml',
    language: 'yaml',
    description: 'Skrip otomatis GitHub Actions untuk compile file app-debug.apk di cloud.',
    content: `name: Build APK ${appName}

on:
  push:
    branches: [ main, master ]
  workflow_dispatch:

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout Kode
        uses: actions/checkout@v4

      - name: Setup Java 17
        uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '17'

      - name: Setup Android SDK
        uses: android-actions/setup-android@v3

      - name: Setup Gradle 8.9
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.9'

      - name: Build Debug APK
        run: gradle assembleDebug --no-daemon

      - name: Upload File APK
        uses: actions/upload-artifact@v4
        with:
          name: ${artifactName}
          path: app/build/outputs/apk/debug/app-debug.apk
          if-no-files-found: error
`,
  });

  files.push({
    path: 'README.md',
    language: 'markdown',
    description: 'Panduan singkat build APK via GitHub Actions langsung dari HP Android.',
    content: `# ${appName} — Proyek APK Android

Dibuat untuk dijalankan langsung di **GitHub Actions** tanpa memerlukan laptop atau Android Studio.

## Langkah Build APK dari HP Android
1. Pastikan seluruh isi folder ini (termasuk folder \`.github/workflows/build-apk.yml\`) sudah berada di repository GitHub Anda (tidak masih berbentuk file \`.zip\`).
2. Buka tab **Actions** di repository GitHub Anda.
3. Tunggu ±2–3 menit sampai build berstatus centang hijau (**Success**).
4. Buka detail build tersebut, gulir ke bagian **Artifacts**, lalu unduh **${artifactName}**.
5. Ekstrak file ZIP hasil unduhan di HP Android Anda dan instal **app-debug.apk**.
`,
  });

  return files;
}

export async function generateAndroidIconAssets(
  config: ApkProjectConfig
): Promise<Array<{ path: string; blob: Blob }>> {
  const densities: Array<{ folder: string; size: number }> = [
    { folder: 'mipmap-mdpi', size: 48 },
    { folder: 'mipmap-hdpi', size: 72 },
    { folder: 'mipmap-xhdpi', size: 96 },
    { folder: 'mipmap-xxhdpi', size: 144 },
    { folder: 'mipmap-xxxhdpi', size: 192 },
  ];

  const assets = await Promise.all(
    densities.flatMap(({ folder, size }) => [
      generateIconPngBlob(config.icon, size, false).then((blob) => ({
        path: `app/src/main/res/${folder}/ic_launcher.png`,
        blob,
      })),
      generateIconPngBlob(config.icon, size, true).then((blob) => ({
        path: `app/src/main/res/${folder}/ic_launcher_round.png`,
        blob,
      })),
    ])
  );

  return assets;
}

export async function createAndroidProjectZip(config: ApkProjectConfig): Promise<Blob> {
  const zip = new JSZip();
  const files = generateAndroidProjectFiles(config);

  for (const file of files) {
    zip.file(file.path, file.content);
  }

  const icons = await generateAndroidIconAssets(config);
  for (const icon of icons) {
    zip.file(icon.path, icon.blob);
  }

  return zip.generateAsync({ type: 'blob' });
}
