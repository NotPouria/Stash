/**
 * Configures the generated Capacitor `android/` project for Stash:
 * 1. Generates launcher icons for all 5 themes (legacy, round, adaptive) & dark splash screens
 * 2. Patches AndroidManifest.xml with 5 launcher activity-aliases for theme-matching icons
 * 3. Configures dark Crimson Aegis #090607 resources & Android 12+ splash screen
 * 4. Installs DotaIconCacheWebViewClient, StashNativePlugin (Gallery save, PNG share,
 *    dynamic system bars, launcher icon switching), and updated MainActivity
 * 5. Enables R8 shrinking, resource shrinking, language pruning, ProGuard rules,
 *    keep.xml, versionCode/versionName, and env-based release signingConfig
 */
import fs from 'node:fs';
import path from 'node:path';
import { ICON_BG_COLORS, ICON_THEMES, renderIcon, renderSplash } from './generate-icons.mjs';

const ROOT = process.cwd();
const ANDROID_DIR = path.join(ROOT, 'android');
const APP_DIR = path.join(ANDROID_DIR, 'app');
const MAIN_DIR = path.join(APP_DIR, 'src', 'main');
const RES_DIR = path.join(MAIN_DIR, 'res');
const PACKAGE_ID = 'io.github.notpouria.stash';
const JAVA_PKG_DIR = path.join(MAIN_DIR, 'java', ...PACKAGE_ID.split('.'));

const LAUNCHER_ALIASES = [
  { id: 'crimson', alias: '.LauncherCrimson', icon: 'ic_launcher', roundIcon: 'ic_launcher_round', enabled: true },
  { id: 'void', alias: '.LauncherVoid', icon: 'ic_launcher_void', roundIcon: 'ic_launcher_void_round', enabled: false },
  { id: 'stealth', alias: '.LauncherStealth', icon: 'ic_launcher_stealth', roundIcon: 'ic_launcher_stealth_round', enabled: false },
  { id: 'frost', alias: '.LauncherFrost', icon: 'ic_launcher_frost', roundIcon: 'ic_launcher_frost_round', enabled: false },
  { id: 'arcane', alias: '.LauncherArcane', icon: 'ic_launcher_arcane', roundIcon: 'ic_launcher_arcane_round', enabled: false },
];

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

  for (const themeId of ICON_THEMES) {
    const baseName = themeId === 'crimson' ? 'ic_launcher' : `ic_launcher_${themeId}`;
    const bgRef = themeId === 'crimson' ? '@color/ic_launcher_background' : `@color/ic_launcher_bg_${themeId}`;

    for (const d of mipmapDensities) {
      const outDir = path.join(RES_DIR, d.dir);
      writeBinary(path.join(outDir, `${baseName}.png`), renderIcon(d.icon, 'rounded', themeId));
      writeBinary(path.join(outDir, `${baseName}_round.png`), renderIcon(d.icon, 'round', themeId));
      writeBinary(path.join(outDir, `${baseName}_foreground.png`), renderIcon(d.fg, 'foreground', themeId));
    }

    const adaptiveXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="${bgRef}"/>
    <foreground android:drawable="@mipmap/${baseName}_foreground"/>
</adaptive-icon>
`;
    writeText(path.join(RES_DIR, 'mipmap-anydpi-v26', `${baseName}.xml`), adaptiveXml);
    writeText(path.join(RES_DIR, 'mipmap-anydpi-v26', `${baseName}_round.xml`), adaptiveXml);
  }

  // Dark Crimson Aegis splash screens for legacy Android versions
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

  console.log('Generated Android launcher icons (5 themes x 5 densities) & splash screens.');
}

function configureDarkThemeResources() {
  const bgLines = ICON_THEMES.map(
    (id) => `    <color name="ic_launcher_bg_${id}">${ICON_BG_COLORS[id]}</color>`,
  ).join('\n');

  writeText(
    path.join(RES_DIR, 'values', 'ic_launcher_background.xml'),
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">${ICON_BG_COLORS.crimson}</color>
${bgLines}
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

  console.log('Configured theme color resources, splash screen, and system bar defaults.');
}

function patchAndroidManifest() {
  const manifestPath = path.join(MAIN_DIR, 'AndroidManifest.xml');
  let manifest = fs.readFileSync(manifestPath, 'utf8');

  if (manifest.includes('.LauncherCrimson')) {
    console.log('AndroidManifest.xml already patched with themed launcher aliases.');
    return;
  }

  const activityRegex = /(<activity[\s\S]*?android:name="\.MainActivity"[\s\S]*?>)([\s\S]*?)(<\/activity>)/;
  const match = manifest.match(activityRegex);
  if (!match) {
    throw new Error('Could not locate .MainActivity block in AndroidManifest.xml');
  }

  const cleanedInner = match[2].replace(
    /\s*<intent-filter>[\s\S]*?android\.intent\.action\.MAIN[\s\S]*?<\/intent-filter>\s*/g,
    '\n        ',
  );

  const aliasesXml = LAUNCHER_ALIASES.map(
    (entry) => `
        <activity-alias
            android:name="${entry.alias}"
            android:enabled="${entry.enabled ? 'true' : 'false'}"
            android:exported="true"
            android:icon="@mipmap/${entry.icon}"
            android:roundIcon="@mipmap/${entry.roundIcon}"
            android:label="@string/app_name"
            android:targetActivity=".MainActivity">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity-alias>`,
  ).join('\n');

  const replacement = `${match[1]}${cleanedInner}${match[3]}\n${aliasesXml}\n`;
  manifest = manifest.replace(activityRegex, replacement);
  fs.writeFileSync(manifestPath, manifest, 'utf8');
  console.log('Patched AndroidManifest.xml with 5 theme-matching launcher activity-aliases.');
}

function installNativePluginsAndActivity() {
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

  const stashNativePluginJava = `package ${PACKAGE_ID};

import android.app.Activity;
import android.content.ClipData;
import android.content.ComponentName;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.Window;
import androidx.core.content.FileProvider;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.Bridge;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.util.Arrays;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.Map;

@CapacitorPlugin(name = "StashNative")
public class StashNativePlugin extends Plugin {

    public static final String PREFS_NAME = "stash_native_prefs";
    public static final String PREF_BAR_COLOR = "bar_color";
    public static final String PREF_BAR_LIGHT = "bar_light";
    public static final String PREF_APP_ICON = "app_icon";

    private static final int MAX_CACHED_POSTERS = 6;
    private static final Map<String, String> ICON_ALIASES = new LinkedHashMap<>();

    static {
        ICON_ALIASES.put("crimson", ".LauncherCrimson");
        ICON_ALIASES.put("void", ".LauncherVoid");
        ICON_ALIASES.put("stealth", ".LauncherStealth");
        ICON_ALIASES.put("frost", ".LauncherFrost");
        ICON_ALIASES.put("arcane", ".LauncherArcane");
    }

    @PluginMethod
    public void saveImageToGallery(PluginCall call) {
        String rawBase64 = call.getString("base64", "");
        String rawFilename = call.getString("filename", "stash-poster.png");
        if (rawBase64 == null || rawBase64.isEmpty()) {
            call.reject("Missing base64 image payload");
            return;
        }
        String safeName = sanitizePngFilename(rawFilename);
        byte[] bytes;
        try {
            bytes = decodeDataUrl(rawBase64);
        } catch (Exception ex) {
            call.reject("Invalid base64 image payload: " + ex.getMessage());
            return;
        }

        final Context ctx = getContext().getApplicationContext();
        new Thread(() -> {
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    ContentResolver resolver = ctx.getContentResolver();
                    ContentValues values = new ContentValues();
                    values.put(MediaStore.Images.Media.DISPLAY_NAME, safeName);
                    values.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
                    values.put(
                        MediaStore.Images.Media.RELATIVE_PATH,
                        Environment.DIRECTORY_PICTURES + "/Stash"
                    );
                    values.put(MediaStore.Images.Media.IS_PENDING, 1);

                    Uri uri = resolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values);
                    if (uri == null) {
                        call.reject("Could not create MediaStore entry");
                        return;
                    }
                    try (OutputStream os = resolver.openOutputStream(uri)) {
                        if (os == null) {
                            throw new IllegalStateException("Could not open MediaStore stream");
                        }
                        os.write(bytes);
                        os.flush();
                    } catch (Exception writeErr) {
                        resolver.delete(uri, null, null);
                        throw writeErr;
                    }

                    ContentValues done = new ContentValues();
                    done.put(MediaStore.Images.Media.IS_PENDING, 0);
                    resolver.update(uri, done, null, null);

                    JSObject result = new JSObject();
                    result.put("saved", true);
                    result.put("location", "Pictures/Stash");
                    call.resolve(result);
                } else {
                    File baseDir = ctx.getExternalFilesDir(Environment.DIRECTORY_PICTURES);
                    if (baseDir == null) {
                        baseDir = ctx.getCacheDir();
                    }
                    File outDir = new File(baseDir, "Stash");
                    if (!outDir.exists()) {
                        //noinspection ResultOfMethodCallIgnored
                        outDir.mkdirs();
                    }
                    File outFile = new File(outDir, safeName);
                    try (FileOutputStream fos = new FileOutputStream(outFile)) {
                        fos.write(bytes);
                        fos.flush();
                    }
                    MediaScannerConnection.scanFile(
                        ctx,
                        new String[] { outFile.getAbsolutePath() },
                        new String[] { "image/png" },
                        null
                    );

                    JSObject result = new JSObject();
                    result.put("saved", true);
                    result.put("location", "Pictures");
                    call.resolve(result);
                }
            } catch (Exception ex) {
                call.reject("Failed to save image: " + ex.getMessage());
            }
        }).start();
    }

    @PluginMethod
    public void shareImage(PluginCall call) {
        String rawBase64 = call.getString("base64", "");
        String rawFilename = call.getString("filename", "stash-poster.png");
        String title = call.getString("title", "Stash Match Poster");
        String text = call.getString("text", "");

        if (rawBase64 == null || rawBase64.isEmpty()) {
            call.reject("Missing base64 image payload");
            return;
        }
        String safeName = sanitizePngFilename(rawFilename);
        byte[] bytes;
        try {
            bytes = decodeDataUrl(rawBase64);
        } catch (Exception ex) {
            call.reject("Invalid base64 image payload: " + ex.getMessage());
            return;
        }

        final Context ctx = getContext().getApplicationContext();
        new Thread(() -> {
            try {
                File posterDir = new File(ctx.getCacheDir(), "posters");
                if (!posterDir.exists()) {
                    //noinspection ResultOfMethodCallIgnored
                    posterDir.mkdirs();
                }
                File outFile = new File(posterDir, safeName);
                try (FileOutputStream fos = new FileOutputStream(outFile)) {
                    fos.write(bytes);
                    fos.flush();
                }
                pruneOldPosters(posterDir, outFile);

                Uri contentUri = FileProvider.getUriForFile(
                    ctx,
                    ctx.getPackageName() + ".fileprovider",
                    outFile
                );

                getBridge().executeOnMainThread(() -> {
                    try {
                        Activity activity = getActivity();
                        if (activity == null) {
                            call.reject("Activity unavailable");
                            return;
                        }
                        Intent intent = new Intent(Intent.ACTION_SEND);
                        intent.setType("image/png");
                        intent.putExtra(Intent.EXTRA_STREAM, contentUri);
                        if (title != null && !title.isEmpty()) {
                            intent.putExtra(Intent.EXTRA_SUBJECT, title);
                        }
                        if (text != null && !text.isEmpty()) {
                            intent.putExtra(Intent.EXTRA_TEXT, text);
                        }
                        intent.setClipData(ClipData.newRawUri("", contentUri));
                        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

                        Intent chooser = Intent.createChooser(intent, title);
                        chooser.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        activity.startActivity(chooser);

                        JSObject result = new JSObject();
                        result.put("shared", true);
                        call.resolve(result);
                    } catch (Exception launchErr) {
                        call.reject("Could not open share sheet: " + launchErr.getMessage());
                    }
                });
            } catch (Exception ex) {
                call.reject("Failed to share image: " + ex.getMessage());
            }
        }).start();
    }

    @PluginMethod
    public void setSystemBars(PluginCall call) {
        String colorHex = call.getString("color", "#090607");
        boolean isLight = Boolean.TRUE.equals(call.getBoolean("isLight", false));

        SharedPreferences prefs = getContext()
            .getApplicationContext()
            .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit()
            .putString(PREF_BAR_COLOR, colorHex)
            .putBoolean(PREF_BAR_LIGHT, isLight)
            .apply();

        getBridge().executeOnMainThread(() -> {
            applySystemBars(getActivity(), getBridge(), colorHex, isLight);
            call.resolve();
        });
    }

    @PluginMethod
    public void setAppIcon(PluginCall call) {
        String icon = call.getString("icon", "crimson");
        if (icon == null || !ICON_ALIASES.containsKey(icon)) {
            call.reject("Unsupported app icon id: " + icon);
            return;
        }

        try {
            Context ctx = getContext().getApplicationContext();
            PackageManager pm = ctx.getPackageManager();
            String pkg = ctx.getPackageName();
            String targetAlias = pkg + ICON_ALIASES.get(icon);

            // Enable target alias FIRST so launcher always sees at least one active entry
            pm.setComponentEnabledSetting(
                new ComponentName(pkg, targetAlias),
                PackageManager.COMPONENT_ENABLED_STATE_ENABLED,
                PackageManager.DONT_KILL_APP
            );

            for (Map.Entry<String, String> entry : ICON_ALIASES.entrySet()) {
                if (entry.getKey().equals(icon)) {
                    continue;
                }
                pm.setComponentEnabledSetting(
                    new ComponentName(pkg, pkg + entry.getValue()),
                    PackageManager.COMPONENT_ENABLED_STATE_DISABLED,
                    PackageManager.DONT_KILL_APP
                );
            }

            SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            prefs.edit().putString(PREF_APP_ICON, icon).apply();

            JSObject result = new JSObject();
            result.put("icon", icon);
            result.put("applied", true);
            call.resolve(result);
        } catch (Exception ex) {
            call.reject("Failed to switch app icon: " + ex.getMessage());
        }
    }

    @PluginMethod
    public void getAppIcon(PluginCall call) {
        SharedPreferences prefs = getContext()
            .getApplicationContext()
            .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String icon = prefs.getString(PREF_APP_ICON, "crimson");
        if (icon == null || !ICON_ALIASES.containsKey(icon)) {
            icon = "crimson";
        }
        JSObject result = new JSObject();
        result.put("icon", icon);
        call.resolve(result);
    }

    @SuppressWarnings("deprecation")
    public static void applySystemBars(Activity activity, Bridge bridge, String colorHex, boolean isLight) {
        if (activity == null) {
            return;
        }
        int parsedColor;
        try {
            parsedColor = Color.parseColor(colorHex != null ? colorHex : "#090607");
        } catch (Exception ignored) {
            parsedColor = Color.parseColor("#090607");
        }

        Window window = activity.getWindow();
        if (window != null) {
            window.setStatusBarColor(parsedColor);
            window.setNavigationBarColor(parsedColor);
            if (window.getDecorView() != null) {
                window.getDecorView().setBackgroundColor(parsedColor);
                WindowInsetsControllerCompat controller =
                    WindowCompat.getInsetsController(window, window.getDecorView());
                controller.setAppearanceLightStatusBars(isLight);
                controller.setAppearanceLightNavigationBars(isLight);
            }
        }
        if (bridge != null && bridge.getWebView() != null) {
            bridge.getWebView().setBackgroundColor(parsedColor);
        }
    }

    private static byte[] decodeDataUrl(String raw) {
        int commaIdx = raw.indexOf(',');
        String base64Part = (raw.startsWith("data:") && commaIdx >= 0) ? raw.substring(commaIdx + 1) : raw;
        return Base64.decode(base64Part, Base64.DEFAULT);
    }

    private static String sanitizePngFilename(String name) {
        String base = (name == null || name.isEmpty()) ? "stash-poster.png" : name;
        base = base.replaceAll("[^a-zA-Z0-9._-]", "_");
        if (!base.toLowerCase(java.util.Locale.US).endsWith(".png")) {
            base = base + ".png";
        }
        return base;
    }

    private static void pruneOldPosters(File dir, File keepFile) {
        File[] files = dir.listFiles();
        if (files == null || files.length <= MAX_CACHED_POSTERS) {
            return;
        }
        Arrays.sort(files, Comparator.comparingLong(File::lastModified));
        int toDelete = files.length - MAX_CACHED_POSTERS;
        for (int i = 0; i < files.length && toDelete > 0; i += 1) {
            if (files[i].equals(keepFile)) {
                continue;
            }
            if (files[i].delete()) {
                toDelete -= 1;
            }
        }
    }
}
`;

  const mainActivityJava = `package ${PACKAGE_ID};

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Bundle;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        SplashScreen.installSplashScreen(this);
        registerPlugin(StashNativePlugin.class);
        super.onCreate(savedInstanceState);
        if (this.bridge != null) {
            this.bridge.setWebViewClient(
                new DotaIconCacheWebViewClient(this.bridge, getApplicationContext())
            );
        }
        SharedPreferences prefs = getSharedPreferences(
            StashNativePlugin.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        final String savedColor = prefs.getString(StashNativePlugin.PREF_BAR_COLOR, "#090607");
        final boolean savedLight = prefs.getBoolean(StashNativePlugin.PREF_BAR_LIGHT, false);
        getWindow().getDecorView().post(() ->
            StashNativePlugin.applySystemBars(MainActivity.this, this.bridge, savedColor, savedLight)
        );
    }
}
`;

  writeText(path.join(JAVA_PKG_DIR, 'DotaIconCacheWebViewClient.java'), webViewClientJava);
  writeText(path.join(JAVA_PKG_DIR, 'StashNativePlugin.java'), stashNativePluginJava);
  writeText(path.join(JAVA_PKG_DIR, 'MainActivity.java'), mainActivityJava);
  console.log('Installed DotaIconCacheWebViewClient, StashNativePlugin & MainActivity in', JAVA_PKG_DIR);
}

function writeProguardAndKeepRules() {
  writeText(
    path.join(APP_DIR, 'proguard-rules.pro'),
    `# Stash Android R8 / ProGuard rules
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod,SourceFile,LineNumberTable

# Keep Capacitor core & plugin bridge classes
-keep public class com.getcapacitor.** { *; }
-keep public class com.capacitorjs.** { *; }

# Keep Stash native classes & custom Capacitor plugin
-keep public class ${PACKAGE_ID}.MainActivity { *; }
-keep public class ${PACKAGE_ID}.DotaIconCacheWebViewClient { *; }
-keep public class ${PACKAGE_ID}.StashNativePlugin { *; }
-keepclassmembers class ${PACKAGE_ID}.StashNativePlugin {
    @com.getcapacitor.PluginMethod public <methods>;
}

# Keep WebView JavascriptInterface bridges
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# Keep Capacitor plugin annotations intact under R8 full mode
-keep @com.getcapacitor.annotation.CapacitorPlugin public class * {
    @com.getcapacitor.annotation.PermissionCallback <methods>;
    @com.getcapacitor.annotation.ActivityCallback <methods>;
    @com.getcapacitor.annotation.Permission <methods>;
    @com.getcapacitor.PluginMethod public <methods>;
}
-keep @interface com.getcapacitor.annotation.** { *; }
-keep @interface com.getcapacitor.PluginMethod { *; }
`,
  );

  writeText(
    path.join(RES_DIR, 'raw', 'keep.xml'),
    `<?xml version="1.0" encoding="utf-8"?>
<resources xmlns:tools="http://schemas.android.com/tools"
    tools:keep="@mipmap/ic_launcher*,@drawable/splash,@color/ic_launcher_bg_*" />
`,
  );

  console.log('Wrote proguard-rules.pro and res/raw/keep.xml for R8 shrinking.');
}

function patchBuildGradle() {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const versionCode = Number.parseInt(process.env.ANDROID_VERSION_CODE || '1', 10) || 1;
  const versionName = (process.env.ANDROID_VERSION_NAME || pkg.version || '1.0.0').trim();

  const buildGradlePath = path.join(APP_DIR, 'build.gradle');
  let gradle = fs.readFileSync(buildGradlePath, 'utf8');

  gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${versionCode}`);
  gradle = gradle.replace(/versionName\s+"[^"]*"/, `versionName "${versionName}"`);

  if (!gradle.includes('resourceConfigurations')) {
    gradle = gradle.replace(
      /(versionName\s+"[^"]*")/,
      `$1\n        resourceConfigurations += ["en", "fa", "ru"]`,
    );
  }

  // Enable R8 shrinking & resource shrinking for smaller, faster-installing APKs
  gradle = gradle.replace(
    /minifyEnabled\s+false/,
    'minifyEnabled true\n            shrinkResources true',
  );
  gradle = gradle.replace(
    /proguard-android\.txt/,
    'proguard-android-optimize.txt',
  );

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
  console.log(`Patched android/app/build.gradle (versionCode=${versionCode}, versionName=${versionName}, R8+shrinkResources enabled).`);
}

function main() {
  assertAndroidProjectExists();
  generateAndroidIconsAndSplash();
  configureDarkThemeResources();
  patchAndroidManifest();
  installNativePluginsAndActivity();
  writeProguardAndKeepRules();
  patchBuildGradle();
  console.log('Stash Android project setup complete.');
}

main();
