/**
 * Configures the generated Capacitor `android/` project for Stash:
 * 1. Generates crisp AMOLED launcher icons (legacy, round, adaptive foreground) & dark splash screens
 * 2. Configures dark AMOLED #050608 theme, status/nav bars, and Android 12+ splash screen (zero white flash)
 * 3. Installs DotaIconCacheWebViewClient in MainActivity so Valve CDN hero/item/ability icons cache permanently on disk
 * 4. Patches app/build.gradle with versionCode, versionName, and env-based release signingConfig
 */
import fs from 'node:fs';
import path from 'node:path';
import { renderIcon, renderSplash } from './generate-icons.mjs';

const ROOT = process.cwd();
const ANDROID_DIR = path.join(ROOT, 'android');
const APP_DIR = path.join(ANDROID_DIR, 'app');
const MAIN_DIR = path.join(APP_DIR, 'src', 'main');
const RES_DIR = path.join(MAIN_DIR, 'res');
const PACKAGE_ID = 'io.github.notpouria.stash';
const JAVA_PKG_DIR = path.join(MAIN_DIR, 'java', ...PACKAGE_ID.split('.'));

function assertAndroidProjectExists() {
  if (!fs.existsSync(APP_DIR)) {
    throw new Error(
      'android/ directory not found. Run `npx cap add android` before `node scripts/setup-android.mjs`.',
    );
  }
}

function writeText(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

function writeBinary(filePath, buffer) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, buffer);
}

function generateAndroidIconsAndSplash() {
  const mipmapDensities = [
    { dir: 'mipmap-mdpi', icon: 48, fg: 108 },
    { dir: 'mipmap-hdpi', icon: 72, fg: 162 },
    { dir: 'mipmap-xhdpi', icon: 96, fg: 216 },
    { dir: 'mipmap-xxhdpi', icon: 144, fg: 324 },
    { dir: 'mipmap-xxxhdpi', icon: 192, fg: 432 },
  ];

  for (const d of mipmapDensities) {
    const outDir = path.join(RES_DIR, d.dir);
    writeBinary(path.join(outDir, 'ic_launcher.png'), renderIcon(d.icon, 'rounded'));
    writeBinary(path.join(outDir, 'ic_launcher_round.png'), renderIcon(d.icon, 'round'));
    writeBinary(path.join(outDir, 'ic_launcher_foreground.png'), renderIcon(d.fg, 'foreground'));
  }

  // Adaptive icon definitions (Android 8+)
  const adaptiveXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
`;
  writeText(path.join(RES_DIR, 'mipmap-anydpi-v26', 'ic_launcher.xml'), adaptiveXml);
  writeText(path.join(RES_DIR, 'mipmap-anydpi-v26', 'ic_launcher_round.xml'), adaptiveXml);

  // Dark AMOLED #050608 splash screens for legacy Android versions
  const splashTargets = [
    { dir: 'drawable', w: 480, h: 800 },
    { dir: 'drawable-port-mdpi', w: 320, h: 480 },
    { dir: 'drawable-port-hdpi', w: 480, h: 800 },
    { dir: 'drawable-port-xhdpi', w: 720, h: 1280 },
    { dir: 'drawable-port-xxhdpi', w: 960, h: 1600 },
    { dir: 'drawable-port-xxxhdpi', w: 1280, h: 1920 },
    { dir: 'drawable-land-mdpi', w: 480, h: 320 },
    { dir: 'drawable-land-hdpi', w: 800, h: 480 },
    { dir: 'drawable-land-xhdpi', w: 1280, h: 720 },
    { dir: 'drawable-land-xxhdpi', w: 1600, h: 960 },
    { dir: 'drawable-land-xxxhdpi', w: 1920, h: 1280 },
  ];

  for (const s of splashTargets) {
    writeBinary(path.join(RES_DIR, s.dir, 'splash.png'), renderSplash(s.w, s.h));
  }

  console.log('Generated Android launcher icons (5 densities) & AMOLED splash screens.');
}

function configureDarkThemeResources() {
  writeText(
    path.join(RES_DIR, 'values', 'ic_launcher_background.xml'),
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#090607</color>
</resources>
`,
  );

  writeText(
    path.join(RES_DIR, 'values', 'colors.xml'),
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="colorPrimary">#090607</color>
    <color name="colorPrimaryDark">#090607</color>
    <color name="colorAccent">#EF4444</color>
</resources>
`,
  );

  writeText(
    path.join(RES_DIR, 'values', 'styles.xml'),
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme" parent="Theme.AppCompat.NoActionBar">
        <item name="colorPrimary">@color/colorPrimary</item>
        <item name="colorPrimaryDark">@color/colorPrimaryDark</item>
        <item name="colorAccent">@color/colorAccent</item>
        <item name="android:windowBackground">#090607</item>
        <item name="android:statusBarColor">#090607</item>
        <item name="android:navigationBarColor">#090607</item>
        <item name="android:windowLightStatusBar">false</item>
    </style>

    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:background">@null</item>
        <item name="android:windowBackground">#090607</item>
        <item name="android:statusBarColor">#090607</item>
        <item name="android:navigationBarColor">#090607</item>
        <item name="android:windowLightStatusBar">false</item>
    </style>

    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="windowSplashScreenBackground">#090607</item>
        <item name="windowSplashScreenAnimatedIcon">@mipmap/ic_launcher_foreground</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>
        <item name="android:windowBackground">#090607</item>
        <item name="android:statusBarColor">#090607</item>
        <item name="android:navigationBarColor">#090607</item>
        <item name="android:windowLightStatusBar">false</item>
    </style>
</resources>
`,
  );

  console.log('Configured Crimson Aegis #090607 theme, splash screen, and system bar resources.');
}

function installNativeIconCache() {
  const webViewClientJava = `package ${PACKAGE_ID};

import android.content.Context;
import android.net.Uri;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeWebViewClient;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * Persists Valve CDN hero, item, and ability icons permanently inside app internal
 * storage (files/dota_icons) so every icon renders instantly 100% offline.
 */
public class DotaIconCacheWebViewClient extends BridgeWebViewClient {

    private static final String VALVE_CDN_PREFIX =
        "https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react/";
    private static final int MAX_IMAGE_BYTES = 5 * 1024 * 1024;
    private final File cacheDir;

    public DotaIconCacheWebViewClient(Bridge bridge, Context context) {
        super(bridge);
        this.cacheDir = new File(context.getFilesDir(), "dota_icons");
        if (!this.cacheDir.exists()) {
            //noinspection ResultOfMethodCallIgnored
            this.cacheDir.mkdirs();
        }
    }

    @Override
    public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
        if (request != null && "GET".equalsIgnoreCase(request.getMethod())) {
            Uri uri = request.getUrl();
            String url = uri != null ? uri.toString() : null;
            if (url != null && url.startsWith(VALVE_CDN_PREFIX)) {
                WebResourceResponse cached = fetchOrLoadCachedIcon(url);
                if (cached != null) {
                    return cached;
                }
            }
        }
        return super.shouldInterceptRequest(view, request);
    }

    private WebResourceResponse fetchOrLoadCachedIcon(String urlStr) {
        String mimeType = guessMimeType(urlStr);
        String ext = guessExtension(urlStr);
        String hash = sha256Hex(urlStr);
        if (hash == null) {
            return null;
        }

        File targetFile = new File(cacheDir, hash + ext);

        // 1. Instant hit from internal flash storage (works 100% offline)
        if (targetFile.exists() && targetFile.length() > 0) {
            try {
                return new WebResourceResponse(
                    mimeType,
                    null,
                    200,
                    "OK",
                    buildHeaders(),
                    new FileInputStream(targetFile)
                );
            } catch (Exception ignored) {
                // Fall through to network download
            }
        }

        // 2. Network fetch + atomic save to internal storage
        HttpURLConnection conn = null;
        try {
            URL url = new URL(urlStr);
            conn = (HttpURLConnection) url.openConnection();
            conn.setRequestMethod("GET");
            conn.setConnectTimeout(6000);
            conn.setReadTimeout(8000);
            conn.setInstanceFollowRedirects(true);
            conn.setRequestProperty("User-Agent", "Stash-Android/1.0");

            int status = conn.getResponseCode();
            if (status != HttpURLConnection.HTTP_OK) {
                return null;
            }

            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            try (InputStream is = conn.getInputStream()) {
                byte[] chunk = new byte[8192];
                int read;
                int total = 0;
                while ((read = is.read(chunk)) != -1) {
                    total += read;
                    if (total > MAX_IMAGE_BYTES) {
                        return null;
                    }
                    baos.write(chunk, 0, read);
                }
            }

            byte[] data = baos.toByteArray();
            if (data.length == 0) {
                return null;
            }

            File tmpFile = new File(cacheDir, hash + "." + Thread.currentThread().getId() + ".tmp");
            try (FileOutputStream fos = new FileOutputStream(tmpFile)) {
                fos.write(data);
            }
            if (!tmpFile.renameTo(targetFile)) {
                //noinspection ResultOfMethodCallIgnored
                tmpFile.delete();
            }

            return new WebResourceResponse(
                mimeType,
                null,
                200,
                "OK",
                buildHeaders(),
                new ByteArrayInputStream(data)
            );
        } catch (Exception ignored) {
            return null;
        } finally {
            if (conn != null) {
                conn.disconnect();
            }
        }
    }

    private static Map<String, String> buildHeaders() {
        Map<String, String> headers = new HashMap<>();
        headers.put("Access-Control-Allow-Origin", "*");
        headers.put("Cache-Control", "public, max-age=31536000, immutable");
        return headers;
    }

    private static String guessMimeType(String url) {
        String lower = url.toLowerCase(Locale.US);
        if (lower.contains(".webp")) return "image/webp";
        if (lower.contains(".jpg") || lower.contains(".jpeg")) return "image/jpeg";
        if (lower.contains(".svg")) return "image/svg+xml";
        return "image/png";
    }

    private static String guessExtension(String url) {
        String lower = url.toLowerCase(Locale.US);
        if (lower.contains(".webp")) return ".webp";
        if (lower.contains(".jpg") || lower.contains(".jpeg")) return ".jpg";
        if (lower.contains(".svg")) return ".svg";
        return ".png";
    }

    private static String sha256Hex(String input) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(input.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder(digest.length * 2);
            for (byte b : digest) {
                sb.append(String.format(Locale.US, "%02x", b));
            }
            return sb.toString();
        } catch (Exception e) {
            return null;
        }
    }
}
`;

  const mainActivityJava = `package ${PACKAGE_ID};

import android.os.Bundle;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        SplashScreen.installSplashScreen(this);
        super.onCreate(savedInstanceState);
        if (this.bridge != null) {
            this.bridge.setWebViewClient(
                new DotaIconCacheWebViewClient(this.bridge, getApplicationContext())
            );
        }
    }
}
`;

  writeText(path.join(JAVA_PKG_DIR, 'DotaIconCacheWebViewClient.java'), webViewClientJava);
  writeText(path.join(JAVA_PKG_DIR, 'MainActivity.java'), mainActivityJava);
  console.log('Installed native DotaIconCacheWebViewClient & MainActivity in', JAVA_PKG_DIR);
}

function patchBuildGradle() {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const versionCode = Number.parseInt(process.env.ANDROID_VERSION_CODE || '1', 10) || 1;
  const versionName = (process.env.ANDROID_VERSION_NAME || pkg.version || '1.0.0').trim();

  const buildGradlePath = path.join(APP_DIR, 'build.gradle');
  let gradle = fs.readFileSync(buildGradlePath, 'utf8');

  gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${versionCode}`);
  gradle = gradle.replace(/versionName\s+"[^"]*"/, `versionName "${versionName}"`);

  if (!gradle.includes('signingConfigs')) {
    const buildTypesPattern = /    buildTypes \{\r?\n        release \{/;
    if (!buildTypesPattern.test(gradle)) {
      throw new Error('Could not locate buildTypes.release block in android/app/build.gradle');
    }
    gradle = gradle.replace(
      buildTypesPattern,
      `    signingConfigs {
        release {
            def ksPath = System.getenv("ANDROID_KEYSTORE_PATH")
            if (ksPath) {
                storeFile file(ksPath)
                storePassword System.getenv("ANDROID_KEYSTORE_PASSWORD")
                keyAlias System.getenv("ANDROID_KEY_ALIAS")
                keyPassword System.getenv("ANDROID_KEY_PASSWORD")
            }
        }
    }
    buildTypes {
        release {
            if (System.getenv("ANDROID_KEYSTORE_PATH")) {
                signingConfig signingConfigs.release
            }`,
    );
  }

  fs.writeFileSync(buildGradlePath, gradle, 'utf8');
  console.log(`Patched android/app/build.gradle (versionCode=${versionCode}, versionName=${versionName}).`);
}

function main() {
  assertAndroidProjectExists();
  generateAndroidIconsAndSplash();
  configureDarkThemeResources();
  installNativeIconCache();
  patchBuildGradle();
  console.log('Stash Android project setup complete.');
}

main();
