import { AdvancedScriptConfig, LauncherOptions, ModLoader, ModRecord } from '../types/launcher';
import { DEFAULT_OFFLINE_UUID } from './scriptGenerator';

export type AndroidFileId =
  | 'main_activity'
  | 'runtime_installer'
  | 'game_activity'
  | 'runtime_bridge'
  | 'manifest'
  | 'gradle'
  | 'cmake'
  | 'runtime_cpp'
  | 'build_runtime_sh';

export type AndroidFileLang = 'java' | 'xml' | 'gradle' | 'cmake' | 'cpp' | 'bash';

export interface AndroidProjectFile {
  id: AndroidFileId;
  name: string;
  path: string;
  lang: AndroidFileLang;
  role: string;
  content: string;
}

export function escapeJavaString(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r/g, '')
    .replace(/\n/g, '\\n');
}

export function generateAndroidMainActivity(
  options: LauncherOptions,
  selectedVersion: string,
  config: AdvancedScriptConfig,
  modLoader: ModLoader = 'fabric',
  mods: ModRecord[] = []
): string {
  const safeUser = escapeJavaString(options.username.trim() || 'Player');
  const safeUuid = escapeJavaString(options.uuid.trim() || DEFAULT_OFFLINE_UUID);
  const safeLauncherName = escapeJavaString(options.launcherName.trim() || 'Skivolt Launcher');
  const safeLauncherVersion = escapeJavaString(options.launcherVersion.trim() || '1.0');
  const safeVersion = escapeJavaString(selectedVersion.trim() || '1.21.4');
  const safeLoader = escapeJavaString(modLoader);
  const ramGb = Math.max(1, Math.min(12, Math.round(config.ramGb || 2)));
  const enabledMods = mods.filter((m) => m.enabled);

  const modsArrayBody =
    enabledMods.length > 0
      ? enabledMods.map((m) => `            "${escapeJavaString(m.filename)}",`).join('\n')
      : '            // Add .jar mod filenames here or import from phone storage';

  return `package com.skivolt.launcher;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.OpenableColumns;
import android.text.InputType;
import android.view.Gravity;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileOutputStream;
import java.io.FileReader;
import java.io.FileWriter;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * ${safeLauncherName} ${safeLauncherVersion} — Standalone Native Android Launcher
 *
 * Uses the exact same native architecture as modern Android Java Minecraft launchers,
 * built 100% inside Skivolt Launcher with zero external launcher apps required:
 *  - Full Mojang version installer (version JSON, client.jar, ALL libraries, asset index)
 *  - Embedded ARM64 Java + GL4ES/LWJGL runtime status & local .zip runtime importer
 *  - Renderer selector (gl4es / angle) passed directly into nativeLaunchJvm()
 *  - Storage Access Framework .jar mod importer into .minecraft/mods/
 *  - Launches GameActivity with real classpath, JVM flags, and mainClass
 */
public class MainActivity extends Activity {

    private static final int REQ_PICK_MOD_JAR = 1001;
    private static final int REQ_PICK_RUNTIME_ZIP = 1002;

    private static final String LAUNCHER_NAME = "${safeLauncherName}";
    private static final String LAUNCHER_VERSION = "${safeLauncherVersion}";
    private static final String DEFAULT_UUID = "${safeUuid}";
    private static final String MOD_LOADER = "${safeLoader}";
    private static final int RAM_GB = ${ramGb};

    private static final String[] CONFIGURED_MODS = new String[] {
${modsArrayBody}
    };

    private String username = "${safeUser}";
    private String selectedVersion = "${safeVersion}";
    private String renderer = "gl4es";
    private final List<String> modList = new ArrayList<>();

    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private final Handler mainHandler = new Handler(Looper.getMainLooper());

    private TextView summaryText;
    private TextView runtimeStatusText;
    private TextView statusText;
    private TextView modsText;
    private EditText usernameInput;
    private EditText versionInput;
    private EditText modInput;
    private Button rendererBtn;
    private ProgressBar downloadProgress;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        modList.addAll(Arrays.asList(CONFIGURED_MODS));
        loadProfile();
        setContentView(buildUi());
        refreshSummary();
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        executor.shutdownNow();
    }

    private ScrollView buildUi() {
        ScrollView scroll = new ScrollView(this);
        scroll.setBackgroundColor(Color.parseColor("#0d1117"));

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        int pad = dp(18);
        root.setPadding(pad, dp(24), pad, dp(32));
        scroll.addView(root);

        TextView title = new TextView(this);
        title.setText(LAUNCHER_NAME);
        title.setTextColor(Color.parseColor("#e6edf3"));
        title.setTextSize(26f);
        title.setTypeface(null, Typeface.BOLD);
        root.addView(title);

        summaryText = new TextView(this);
        summaryText.setTextColor(Color.parseColor("#93a1b3"));
        summaryText.setTextSize(13f);
        summaryText.setPadding(0, dp(4), 0, dp(16));
        root.addView(summaryText);

        // Runtime & Renderer Card
        LinearLayout runtimeCard = card();
        runtimeCard.addView(sectionTitle("ARM64 Game Runtime"));

        runtimeStatusText = new TextView(this);
        runtimeStatusText.setTextColor(Color.parseColor("#cbd5e1"));
        runtimeStatusText.setTextSize(12f);
        runtimeStatusText.setBackground(roundedRect("#0a0e14", "#242f3d", dp(8)));
        runtimeStatusText.setPadding(dp(12), dp(10), dp(12), dp(10));
        runtimeCard.addView(runtimeStatusText, marginParams(0, dp(4), 0, dp(10)));

        LinearLayout runtimeRow = row();
        Button importRuntimeBtn = button("Import Runtime .zip", "#19212c", "#e6edf3", "#324054");
        importRuntimeBtn.setOnClickListener(v -> openRuntimeZipPicker());
        runtimeRow.addView(importRuntimeBtn, weightParams(0, 0, dp(6), 0));

        rendererBtn = button("Renderer: " + renderer.toUpperCase(), "#19212c", "#4ade80", "#324054");
        rendererBtn.setOnClickListener(v -> {
            renderer = "gl4es".equals(renderer) ? "angle" : "gl4es";
            rendererBtn.setText("Renderer: " + renderer.toUpperCase());
            saveProfile();
            refreshSummary();
        });
        runtimeRow.addView(rendererBtn, weightParams(dp(6), 0, 0, 0));
        runtimeCard.addView(runtimeRow);
        root.addView(runtimeCard, marginParams(0, 0, 0, dp(14)));

        // Profile & Full Mojang Installer Card
        LinearLayout profileCard = card();
        profileCard.addView(sectionTitle("Player & Full Version Installer"));
        profileCard.addView(label("Username"));
        usernameInput = input(username, "Enter Minecraft username");
        profileCard.addView(usernameInput);

        profileCard.addView(label("Minecraft Version"));
        versionInput = input(selectedVersion, "e.g. 1.21.4");
        profileCard.addView(versionInput);

        LinearLayout versionRow = row();
        Button saveBtn = button("Save Profile", "#19212c", "#e6edf3", "#324054");
        saveBtn.setOnClickListener(v -> {
            applyInputs();
            saveProfile();
            refreshSummary();
            toast("Saved " + username + " · " + selectedVersion);
        });
        versionRow.addView(saveBtn, weightParams(0, dp(10), dp(6), 0));

        Button pickVerBtn = button("Browse Releases", "#19212c", "#e6edf3", "#324054");
        pickVerBtn.setOnClickListener(v -> fetchAndShowReleasePicker());
        versionRow.addView(pickVerBtn, weightParams(dp(6), dp(10), 0, 0));
        profileCard.addView(versionRow);

        Button downloadBtn = button("Install Version (JAR + Libraries + Assets)", "#19212c", "#e6edf3", "#324054");
        downloadBtn.setOnClickListener(v -> {
            applyInputs();
            saveProfile();
            installFullVersion(selectedVersion);
        });
        profileCard.addView(downloadBtn, marginParams(0, dp(8), 0, dp(6)));

        downloadProgress = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        downloadProgress.setMax(100);
        downloadProgress.setProgress(0);
        profileCard.addView(downloadProgress, marginParams(0, dp(4), 0, dp(4)));

        statusText = new TextView(this);
        statusText.setTextColor(Color.parseColor("#93a1b3"));
        statusText.setTextSize(12f);
        statusText.setGravity(Gravity.START);
        statusText.setPadding(0, dp(6), 0, 0);
        profileCard.addView(statusText);
        root.addView(profileCard, marginParams(0, 0, 0, dp(14)));

        // Mods Card
        LinearLayout modsCard = card();
        modsCard.addView(sectionTitle("Mods (.minecraft/mods)"));
        modsCard.addView(label("Import a real .jar file from your phone or add its filename"));

        Button importJarBtn = button("Import .jar File from Phone Storage", "#19212c", "#e6edf3", "#324054");
        importJarBtn.setOnClickListener(v -> openJarFilePicker());
        modsCard.addView(importJarBtn, marginParams(0, dp(4), 0, dp(8)));

        modInput = input("", "mod_name.jar");
        modsCard.addView(modInput);

        LinearLayout modActions = row();
        Button addModBtn = button("Add Filename", "#19212c", "#e6edf3", "#324054");
        addModBtn.setOnClickListener(v -> addModFilenameFromInput());
        modActions.addView(addModBtn, weightParams(0, dp(8), dp(6), dp(8)));

        Button removeModBtn = button("Remove Listed", "#19212c", "#ff7b72", "#324054");
        removeModBtn.setOnClickListener(v -> removeModByInput());
        modActions.addView(removeModBtn, weightParams(dp(6), dp(8), 0, dp(8)));
        modsCard.addView(modActions);

        modsText = new TextView(this);
        modsText.setTextColor(Color.parseColor("#a5d6ff"));
        modsText.setTypeface(Typeface.MONOSPACE);
        modsText.setTextSize(12f);
        modsText.setBackground(roundedRect("#0a0e14", "#242f3d", dp(8)));
        modsText.setPadding(dp(12), dp(10), dp(12), dp(10));
        modsCard.addView(modsText, marginParams(0, dp(4), 0, 0));
        root.addView(modsCard, marginParams(0, 0, 0, dp(14)));

        // Launch Card
        LinearLayout launchCard = card();
        launchCard.addView(sectionTitle("Play"));

        Button launchBtn = button("Launch Game (Skivolt Native Runtime)", "#16a34a", "#ffffff", "#15803d");
        launchBtn.setTypeface(null, Typeface.BOLD);
        launchBtn.setOnClickListener(v -> launchGameActivity());
        launchCard.addView(launchBtn, marginParams(0, dp(6), 0, dp(8)));

        Button copyArgsBtn = button("Copy Full Classpath Launch Command", "#19212c", "#e6edf3", "#324054");
        copyArgsBtn.setOnClickListener(v -> {
            applyInputs();
            String cmd = buildLaunchCommand(selectedVersion);
            ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
            if (cm != null) {
                cm.setPrimaryClip(ClipData.newPlainText("Skivolt Launch Command", cmd));
                toast("Full launch command copied");
            }
        });
        launchCard.addView(copyArgsBtn, marginParams(0, 0, 0, 0));
        root.addView(launchCard);

        return scroll;
    }

    private void applyInputs() {
        String nextUser = usernameInput.getText().toString().trim();
        String nextVer = versionInput.getText().toString().trim();
        if (!nextUser.isEmpty()) username = nextUser;
        if (!nextVer.isEmpty()) selectedVersion = nextVer;
    }

    private void openJarFilePicker() {
        Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType("*/*");
        startActivityForResult(intent, REQ_PICK_MOD_JAR);
    }

    private void openRuntimeZipPicker() {
        Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType("application/zip");
        startActivityForResult(intent, REQ_PICK_RUNTIME_ZIP);
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (resultCode != RESULT_OK || data == null || data.getData() == null) return;
        Uri uri = data.getData();

        if (requestCode == REQ_PICK_MOD_JAR) {
            String fileName = queryDisplayName(uri);
            if (fileName == null || !fileName.toLowerCase().endsWith(".jar")) {
                toast("Please select a .jar mod file");
                return;
            }
            copyModIntoModsFolder(uri, fileName);
        } else if (requestCode == REQ_PICK_RUNTIME_ZIP) {
            extractRuntimeBundle(uri);
        }
    }

    private void extractRuntimeBundle(Uri uri) {
        postStatus("Extracting ARM64 Java runtime bundle...");
        mainHandler.post(() -> downloadProgress.setProgress(10));
        executor.execute(() -> {
            try (InputStream in = getContentResolver().openInputStream(uri)) {
                if (in == null) throw new Exception("Unable to open selected .zip");
                File targetDir = getRuntimeDir();
                RuntimeInstaller.extractZipSafely(in, targetDir, (pct, msg) ->
                        mainHandler.post(() -> {
                            downloadProgress.setProgress(pct);
                            statusText.setText(msg);
                        }));
                mainHandler.post(() -> {
                    downloadProgress.setProgress(100);
                    statusText.setText("ARM64 runtime extracted to " + targetDir.getName());
                    refreshSummary();
                    toast("Runtime bundle imported");
                });
            } catch (Exception e) {
                mainHandler.post(() -> downloadProgress.setProgress(0));
                postStatus("Runtime import failed: " + e.getMessage());
            }
        });
    }

    private void copyModIntoModsFolder(Uri uri, String fileName) {
        executor.execute(() -> {
            try {
                File dest = new File(ensureModsDir(), new File(fileName).getName());
                try (InputStream in = getContentResolver().openInputStream(uri);
                     FileOutputStream out = new FileOutputStream(dest)) {
                    if (in == null) throw new Exception("Unable to open selected file");
                    byte[] buf = new byte[8192];
                    int n;
                    while ((n = in.read(buf)) != -1) out.write(buf, 0, n);
                }
                mainHandler.post(() -> {
                    if (!modList.contains(fileName)) {
                        modList.add(fileName);
                        saveProfile();
                    }
                    refreshSummary();
                    toast("Imported " + fileName);
                });
            } catch (Exception e) {
                postStatus("Mod import failed: " + e.getMessage());
            }
        });
    }

    private String queryDisplayName(Uri uri) {
        try (Cursor c = getContentResolver().query(uri, null, null, null, null)) {
            if (c != null && c.moveToFirst()) {
                int idx = c.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                if (idx >= 0) return c.getString(idx);
            }
        } catch (Exception ignored) {
            // Fall through
        }
        return uri.getLastPathSegment();
    }

    private void addModFilenameFromInput() {
        String jar = modInput.getText().toString().trim();
        if (!jar.toLowerCase().endsWith(".jar")) {
            toast("Mod filename must end with .jar");
            return;
        }
        if (!modList.contains(jar)) {
            modList.add(jar);
            modInput.setText("");
            saveProfile();
            refreshSummary();
            toast("Added " + jar);
        } else {
            toast(jar + " is already listed");
        }
    }

    private void removeModByInput() {
        String jar = modInput.getText().toString().trim();
        if (jar.isEmpty()) {
            toast("Type a .jar filename to remove");
            return;
        }
        modList.remove(jar);
        File file = new File(ensureModsDir(), new File(jar).getName());
        if (file.exists() && file.getName().toLowerCase().endsWith(".jar")) {
            file.delete();
        }
        modInput.setText("");
        saveProfile();
        refreshSummary();
        toast("Removed " + jar);
    }

    private void fetchAndShowReleasePicker() {
        postStatus("Loading release list from Mojang...");
        executor.execute(() -> {
            try {
                List<String> releases = RuntimeInstaller.fetchReleaseIds(30);
                String[] options = releases.toArray(new String[0]);
                mainHandler.post(() -> new AlertDialog.Builder(this)
                        .setTitle("Select Minecraft Release")
                        .setItems(options, (dialog, which) -> {
                            selectedVersion = options[which];
                            versionInput.setText(selectedVersion);
                            saveProfile();
                            refreshSummary();
                            postStatus("Selected Minecraft " + selectedVersion);
                        })
                        .show());
            } catch (Exception e) {
                postStatus("Could not load versions: " + e.getMessage());
            }
        });
    }

    private void installFullVersion(String versionId) {
        downloadProgress.setProgress(2);
        postStatus("Installing Minecraft " + versionId + " (client + libraries + asset index)...");
        executor.execute(() -> {
            try {
                RuntimeInstaller.installVersionFull(versionId, getGameDir(), (pct, msg) ->
                        mainHandler.post(() -> {
                            downloadProgress.setProgress(pct);
                            statusText.setText(msg);
                        }));
                mainHandler.post(() -> {
                    downloadProgress.setProgress(100);
                    statusText.setText("Installed " + versionId + " (JAR + libraries + asset index ready)");
                    refreshSummary();
                });
            } catch (Exception e) {
                mainHandler.post(() -> downloadProgress.setProgress(0));
                postStatus("Install failed: " + e.getMessage());
            }
        });
    }

    private void launchGameActivity() {
        applyInputs();
        saveProfile();
        File gameDir = getGameDir();
        File clientJar = new File(gameDir, "versions/" + selectedVersion + "/" + selectedVersion + ".jar");
        if (!clientJar.exists()) {
            toast("Install " + selectedVersion + " first");
            postStatus("Missing client .jar — tap Install Version above.");
            return;
        }

        String classpath = RuntimeInstaller.buildClasspath(selectedVersion, gameDir);
        String mainClass = RuntimeInstaller.readMainClass(selectedVersion, gameDir);
        String assetIndex = RuntimeInstaller.readAssetIndexId(selectedVersion, gameDir);
        String nativeDir = getApplicationInfo().nativeLibraryDir;

        String[] jvmArgs = new String[] {
                "-Xmx" + RAM_GB + "G",
                "-Xms512M",
                "-Djava.class.path=" + classpath,
                "-Djava.library.path=" + nativeDir + ":" + getRuntimeDir().getAbsolutePath() + "/lib",
                "-Dorg.lwjgl.librarypath=" + nativeDir,
                "-Dorg.lwjgl.opengl.libname=" + ("angle".equals(renderer) ? "libGLESv2.so" : "libgl4es.so"),
                "-Dminecraft.launcher.brand=" + LAUNCHER_NAME,
                "-Dminecraft.launcher.version=" + LAUNCHER_VERSION,
                "-Dfml.ignoreInvalidMinecraftCertificates=true"
        };

        String[] gameArgs = new String[] {
                "--username", username,
                "--version", selectedVersion,
                "--gameDir", gameDir.getAbsolutePath(),
                "--assetsDir", new File(gameDir, "assets").getAbsolutePath(),
                "--assetIndex", assetIndex,
                "--uuid", DEFAULT_UUID,
                "--accessToken", "0",
                "--userType", "legacy"
        };

        Intent intent = new Intent(this, GameActivity.class);
        intent.putExtra(GameActivity.EXTRA_VERSION, selectedVersion);
        intent.putExtra(GameActivity.EXTRA_GAME_DIR, gameDir.getAbsolutePath());
        intent.putExtra(GameActivity.EXTRA_RUNTIME_DIR, getRuntimeDir().getAbsolutePath());
        intent.putExtra(GameActivity.EXTRA_NATIVE_DIR, nativeDir);
        intent.putExtra(GameActivity.EXTRA_RENDERER, renderer);
        intent.putExtra(GameActivity.EXTRA_MAIN_CLASS, mainClass);
        intent.putExtra(GameActivity.EXTRA_JVM_ARGS, jvmArgs);
        intent.putExtra(GameActivity.EXTRA_GAME_ARGS, gameArgs);
        startActivity(intent);
    }

    private String buildLaunchCommand(String versionId) {
        File gameDir = getGameDir();
        String cp = RuntimeInstaller.buildClasspath(versionId, gameDir);
        String mainClass = RuntimeInstaller.readMainClass(versionId, gameDir);
        return "java -Xmx" + RAM_GB + "G -Xms512M "
                + "-Dorg.lwjgl.opengl.libname=" + ("angle".equals(renderer) ? "libGLESv2.so" : "libgl4es.so") + " "
                + "-cp \\"" + cp + "\\" "
                + mainClass + " "
                + "--username " + username + " "
                + "--version " + versionId + " "
                + "--gameDir \\"" + gameDir.getAbsolutePath() + "\\" "
                + "--uuid " + DEFAULT_UUID + " "
                + "--accessToken 0";
    }

    private File getGameDir() {
        File dir = new File(getExternalFilesDir(null), "skivolt/.minecraft");
        if (!dir.exists()) dir.mkdirs();
        return dir;
    }

    private File getRuntimeDir() {
        File dir = new File(getFilesDir(), "runtimes/arm64");
        if (!dir.exists()) dir.mkdirs();
        return dir;
    }

    private File ensureModsDir() {
        File dir = new File(getGameDir(), "mods");
        if (!dir.exists()) dir.mkdirs();
        return dir;
    }

    private File getProfileFile() {
        return new File(getGameDir(), "skivolt_profile.json");
    }

    private void saveProfile() {
        try {
            JSONObject obj = new JSONObject();
            obj.put("username", username);
            obj.put("selectedVersion", selectedVersion);
            obj.put("modLoader", MOD_LOADER);
            obj.put("ramGb", RAM_GB);
            obj.put("renderer", renderer);
            JSONArray arr = new JSONArray();
            for (String m : modList) arr.put(m);
            obj.put("mods", arr);
            try (FileWriter fw = new FileWriter(getProfileFile())) {
                fw.write(obj.toString(2));
            }
        } catch (Exception ignored) {
            // Keep running if storage write fails
        }
    }

    private void loadProfile() {
        File f = getProfileFile();
        if (!f.exists()) return;
        try (BufferedReader br = new BufferedReader(new FileReader(f))) {
            StringBuilder sb = new StringBuilder();
            String line;
            while ((line = br.readLine()) != null) sb.append(line);
            JSONObject obj = new JSONObject(sb.toString());
            username = obj.optString("username", username);
            selectedVersion = obj.optString("selectedVersion", selectedVersion);
            renderer = obj.optString("renderer", renderer);
            JSONArray arr = obj.optJSONArray("mods");
            if (arr != null) {
                modList.clear();
                for (int i = 0; i < arr.length(); i++) modList.add(arr.getString(i));
            }
        } catch (Exception ignored) {
            // Fall back to defaults
        }
    }

    private void refreshSummary() {
        File gameDir = getGameDir();
        File clientJar = new File(gameDir, "versions/" + selectedVersion + "/" + selectedVersion + ".jar");
        File libsDir = new File(gameDir, "libraries");
        int libCount = RuntimeInstaller.countJarFiles(libsDir);
        String nativeDir = getApplicationInfo().nativeLibraryDir;

        boolean hasJvm = new File(nativeDir, "libjvm.so").exists()
                || new File(getRuntimeDir(), "lib/server/libjvm.so").exists()
                || new File(getRuntimeDir(), "lib/libjvm.so").exists();
        boolean hasGl = new File(nativeDir, "libgl4es.so").exists()
                || new File(getRuntimeDir(), "lib/libgl4es.so").exists();
        boolean hasLwjgl = new File(nativeDir, "liblwjgl.so").exists()
                || new File(getRuntimeDir(), "lib/liblwjgl.so").exists();

        runtimeStatusText.setText(
                "libjvm.so: " + (hasJvm ? "READY" : "missing")
                + "  ·  libgl4es.so: " + (hasGl ? "READY" : "missing")
                + "  ·  liblwjgl.so: " + (hasLwjgl ? "READY" : "missing")
                + "\\nBridge library: " + (SkivoltRuntimeBridge.isLoaded() ? "LOADED" : "not compiled")
                + "  ·  Renderer: " + renderer.toUpperCase()
                + "\\nLibraries downloaded: " + libCount + " .jar files"
        );

        File modsDir = ensureModsDir();
        String[] localJars = modsDir.list((d, name) -> name.toLowerCase().endsWith(".jar"));
        int diskCount = localJars == null ? 0 : localJars.length;

        summaryText.setText(
                username + " · " + selectedVersion + " · " + MOD_LOADER
                + " · -Xmx" + RAM_GB + "G · " + (clientJar.exists() ? "JAR ready" : "Not installed")
        );

        StringBuilder sb = new StringBuilder();
        sb.append("Configured mods (").append(modList.size()).append(") · On disk: ").append(diskCount).append("\\n");
        if (modList.isEmpty()) {
            sb.append(" - none yet (import a .jar or add its filename)");
        } else {
            for (String m : modList) sb.append(" - ").append(m).append("\\n");
        }
        modsText.setText(sb.toString().trim());
    }

    private void postStatus(String msg) {
        mainHandler.post(() -> statusText.setText(msg));
    }

    private LinearLayout card() {
        LinearLayout ll = new LinearLayout(this);
        ll.setOrientation(LinearLayout.VERTICAL);
        ll.setBackground(roundedRect("#131922", "#242f3d", dp(12)));
        int p = dp(16);
        ll.setPadding(p, p, p, p);
        return ll;
    }

    private LinearLayout row() {
        LinearLayout ll = new LinearLayout(this);
        ll.setOrientation(LinearLayout.HORIZONTAL);
        return ll;
    }

    private TextView sectionTitle(String text) {
        TextView tv = new TextView(this);
        tv.setText(text);
        tv.setTextColor(Color.parseColor("#e6edf3"));
        tv.setTextSize(16f);
        tv.setTypeface(null, Typeface.BOLD);
        tv.setPadding(0, 0, 0, dp(8));
        return tv;
    }

    private TextView label(String text) {
        TextView tv = new TextView(this);
        tv.setText(text);
        tv.setTextColor(Color.parseColor("#93a1b3"));
        tv.setTextSize(12f);
        tv.setPadding(0, dp(8), 0, dp(4));
        return tv;
    }

    private EditText input(String value, String hint) {
        EditText et = new EditText(this);
        et.setText(value);
        et.setHint(hint);
        et.setHintTextColor(Color.parseColor("#6e7f96"));
        et.setTextColor(Color.parseColor("#e6edf3"));
        et.setBackground(roundedRect("#0a0e14", "#242f3d", dp(8)));
        et.setInputType(InputType.TYPE_CLASS_TEXT);
        et.setPadding(dp(12), dp(10), dp(12), dp(10));
        return et;
    }

    private Button button(String text, String bgHex, String fgHex, String strokeHex) {
        Button btn = new Button(this);
        btn.setText(text);
        btn.setAllCaps(false);
        btn.setTextColor(Color.parseColor(fgHex));
        btn.setBackground(roundedRect(bgHex, strokeHex, dp(8)));
        btn.setPadding(dp(12), dp(10), dp(12), dp(10));
        return btn;
    }

    private GradientDrawable roundedRect(String fillHex, String strokeHex, int radiusPx) {
        GradientDrawable d = new GradientDrawable();
        d.setColor(Color.parseColor(fillHex));
        d.setCornerRadius(radiusPx);
        d.setStroke(dp(1), Color.parseColor(strokeHex));
        return d;
    }

    private LinearLayout.LayoutParams marginParams(int l, int t, int r, int b) {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT
        );
        p.setMargins(l, t, r, b);
        return p;
    }

    private LinearLayout.LayoutParams weightParams(int l, int t, int r, int b) {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(
                0,
                ViewGroup.LayoutParams.WRAP_CONTENT,
                1f
        );
        p.setMargins(l, t, r, b);
        return p;
    }

    private void toast(String msg) {
        Toast.makeText(this, msg, Toast.LENGTH_SHORT).show();
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }
}`;
}

export function generateRuntimeInstaller(): string {
  return `package com.skivolt.launcher;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedInputStream;
import java.io.BufferedReader;
import java.io.File;
import java.io.FileOutputStream;
import java.io.FileReader;
import java.io.FileWriter;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.List;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

/**
 * Full Mojang version installer + safe ARM64 runtime .zip extractor.
 * Downloads version JSON, client.jar, ALL Java library .jars, and the asset index
 * so Skivolt Launcher builds a real launch classpath identical to desktop launchers.
 */
public final class RuntimeInstaller {

    public static final String MOJANG_MANIFEST_URL =
            "https://launchermeta.mojang.com/mc/game/version_manifest_v2.json";

    public interface ProgressListener {
        void onProgress(int percent, String statusMessage);
    }

    private RuntimeInstaller() {}

    public static List<String> fetchReleaseIds(int limit) throws Exception {
        String manifestJson = httpGetString(MOJANG_MANIFEST_URL);
        JSONArray versions = new JSONObject(manifestJson).getJSONArray("versions");
        List<String> releases = new ArrayList<>();
        for (int i = 0; i < versions.length() && releases.size() < limit; i++) {
            JSONObject item = versions.getJSONObject(i);
            if ("release".equals(item.optString("type"))) {
                releases.add(item.getString("id"));
            }
        }
        return releases;
    }

    public static void installVersionFull(String versionId, File gameDir, ProgressListener listener)
            throws Exception {
        listener.onProgress(3, "Fetching Mojang manifest...");
        String manifestJson = httpGetString(MOJANG_MANIFEST_URL);
        JSONArray versions = new JSONObject(manifestJson).getJSONArray("versions");
        String versionUrl = null;
        for (int i = 0; i < versions.length(); i++) {
            JSONObject item = versions.getJSONObject(i);
            if (versionId.equals(item.getString("id"))) {
                versionUrl = item.getString("url");
                break;
            }
        }
        if (versionUrl == null) {
            throw new Exception("Version not found in Mojang manifest: " + versionId);
        }

        listener.onProgress(8, "Downloading " + versionId + ".json...");
        String versionMetaStr = httpGetString(versionUrl);
        JSONObject versionMeta = new JSONObject(versionMetaStr);

        File versionDir = new File(gameDir, "versions/" + versionId);
        if (!versionDir.exists()) versionDir.mkdirs();
        try (FileWriter fw = new FileWriter(new File(versionDir, versionId + ".json"))) {
            fw.write(versionMetaStr);
        }

        // 1. Download client.jar
        JSONObject clientObj = versionMeta.getJSONObject("downloads").getJSONObject("client");
        File clientJar = new File(versionDir, versionId + ".jar");
        if (!clientJar.exists() || clientJar.length() != clientObj.optLong("size", -1)) {
            listener.onProgress(12, "Downloading " + versionId + ".jar...");
            downloadFile(clientObj.getString("url"), clientJar);
        }

        // 2. Download all Java libraries required for classpath
        JSONArray libraries = versionMeta.optJSONArray("libraries");
        if (libraries != null) {
            File libsRoot = new File(gameDir, "libraries");
            int totalLibs = libraries.length();
            for (int i = 0; i < totalLibs; i++) {
                JSONObject lib = libraries.getJSONObject(i);
                if (!isLibraryAllowed(lib)) continue;
                JSONObject downloads = lib.optJSONObject("downloads");
                if (downloads == null) continue;
                JSONObject artifact = downloads.optJSONObject("artifact");
                if (artifact == null) continue;

                String relPath = artifact.optString("path", "");
                String url = artifact.optString("url", "");
                long size = artifact.optLong("size", -1);
                if (relPath.isEmpty() || url.isEmpty()) continue;

                File dest = new File(libsRoot, relPath);
                if (!dest.exists() || (size > 0 && dest.length() != size)) {
                    File parent = dest.getParentFile();
                    if (parent != null && !parent.exists()) parent.mkdirs();
                    downloadFile(url, dest);
                }

                int pct = 15 + Math.round(((i + 1) * 75f) / Math.max(1, totalLibs));
                if (i % 4 == 0 || i == totalLibs - 1) {
                    listener.onProgress(pct, "Libraries: " + (i + 1) + "/" + totalLibs);
                }
            }
        }

        // 3. Download asset index metadata
        JSONObject assetIndex = versionMeta.optJSONObject("assetIndex");
        if (assetIndex != null) {
            String id = assetIndex.optString("id", versionId);
            String url = assetIndex.optString("url", "");
            if (!url.isEmpty()) {
                File indexesDir = new File(gameDir, "assets/indexes");
                if (!indexesDir.exists()) indexesDir.mkdirs();
                listener.onProgress(95, "Downloading asset index " + id + "...");
                downloadFile(url, new File(indexesDir, id + ".json"));
            }
        }

        listener.onProgress(100, "Installed " + versionId + " successfully");
    }

    public static String buildClasspath(String versionId, File gameDir) {
        StringBuilder cp = new StringBuilder();
        File versionJson = new File(gameDir, "versions/" + versionId + "/" + versionId + ".json");
        if (versionJson.exists()) {
            try {
                JSONObject meta = new JSONObject(readFile(versionJson));
                JSONArray libraries = meta.optJSONArray("libraries");
                if (libraries != null) {
                    File libsRoot = new File(gameDir, "libraries");
                    for (int i = 0; i < libraries.length(); i++) {
                        JSONObject lib = libraries.getJSONObject(i);
                        if (!isLibraryAllowed(lib)) continue;
                        JSONObject downloads = lib.optJSONObject("downloads");
                        JSONObject artifact = downloads == null ? null : downloads.optJSONObject("artifact");
                        if (artifact == null) continue;
                        String relPath = artifact.optString("path", "");
                        if (relPath.isEmpty()) continue;
                        File jar = new File(libsRoot, relPath);
                        if (jar.exists()) {
                            if (cp.length() > 0) cp.append(":");
                            cp.append(jar.getAbsolutePath());
                        }
                    }
                }
            } catch (Exception ignored) {
                // Fall back to client.jar only
            }
        }

        File clientJar = new File(gameDir, "versions/" + versionId + "/" + versionId + ".jar");
        if (cp.length() > 0) cp.append(":");
        cp.append(clientJar.getAbsolutePath());
        return cp.toString();
    }

    public static String readMainClass(String versionId, File gameDir) {
        File versionJson = new File(gameDir, "versions/" + versionId + "/" + versionId + ".json");
        if (versionJson.exists()) {
            try {
                JSONObject meta = new JSONObject(readFile(versionJson));
                String mc = meta.optString("mainClass", "");
                if (!mc.isEmpty()) return mc;
            } catch (Exception ignored) {
                // Fall back
            }
        }
        return "net.minecraft.client.main.Main";
    }

    public static String readAssetIndexId(String versionId, File gameDir) {
        File versionJson = new File(gameDir, "versions/" + versionId + "/" + versionId + ".json");
        if (versionJson.exists()) {
            try {
                JSONObject meta = new JSONObject(readFile(versionJson));
                JSONObject idx = meta.optJSONObject("assetIndex");
                if (idx != null) return idx.optString("id", versionId);
            } catch (Exception ignored) {
                // Fall back
            }
        }
        return versionId;
    }

    /**
     * Extracts an ARM64 Java/GL4ES/LWJGL runtime zip with zip-slip protection.
     */
    public static void extractZipSafely(InputStream in, File destDir, ProgressListener listener)
            throws Exception {
        String canonicalDest = destDir.getCanonicalPath() + File.separator;
        int extracted = 0;
        try (ZipInputStream zis = new ZipInputStream(new BufferedInputStream(in))) {
            ZipEntry entry;
            byte[] buf = new byte[16384];
            while ((entry = zis.getNextEntry()) != null) {
                File outFile = new File(destDir, entry.getName());
                if (!outFile.getCanonicalPath().startsWith(canonicalDest)) {
                    throw new SecurityException("Blocked unsafe zip entry: " + entry.getName());
                }
                if (entry.isDirectory()) {
                    if (!outFile.exists()) outFile.mkdirs();
                } else {
                    File parent = outFile.getParentFile();
                    if (parent != null && !parent.exists()) parent.mkdirs();
                    try (FileOutputStream fos = new FileOutputStream(outFile)) {
                        int n;
                        while ((n = zis.read(buf)) != -1) fos.write(buf, 0, n);
                    }
                    if (entry.getName().endsWith(".so") || entry.getName().contains("/bin/")) {
                        outFile.setExecutable(true, false);
                    }
                    extracted++;
                    if (extracted % 10 == 0) {
                        int pct = Math.min(95, 10 + (extracted / 4));
                        listener.onProgress(pct, "Extracted " + extracted + " runtime files...");
                    }
                }
                zis.closeEntry();
            }
        }
    }

    public static int countJarFiles(File dir) {
        if (!dir.exists() || !dir.isDirectory()) return 0;
        int count = 0;
        File[] children = dir.listFiles();
        if (children == null) return 0;
        for (File f : children) {
            if (f.isDirectory()) count += countJarFiles(f);
            else if (f.getName().toLowerCase().endsWith(".jar")) count++;
        }
        return count;
    }

    private static boolean isLibraryAllowed(JSONObject lib) {
        JSONArray rules = lib.optJSONArray("rules");
        if (rules == null || rules.length() == 0) return true;
        boolean allowed = false;
        for (int i = 0; i < rules.length(); i++) {
            JSONObject rule = rules.optJSONObject(i);
            if (rule == null) continue;
            String action = rule.optString("action", "allow");
            JSONObject os = rule.optJSONObject("os");
            if (os == null) {
                allowed = "allow".equals(action);
            } else {
                String name = os.optString("name", "");
                if ("linux".equals(name)) {
                    allowed = "allow".equals(action);
                }
            }
        }
        return allowed;
    }

    private static String httpGetString(String urlStr) throws Exception {
        HttpURLConnection conn = (HttpURLConnection) new URL(urlStr).openConnection();
        conn.setConnectTimeout(15000);
        conn.setReadTimeout(20000);
        try (BufferedReader br = new BufferedReader(new InputStreamReader(conn.getInputStream()))) {
            StringBuilder sb = new StringBuilder();
            String line;
            while ((line = br.readLine()) != null) sb.append(line);
            return sb.toString();
        } finally {
            conn.disconnect();
        }
    }

    private static void downloadFile(String urlStr, File dest) throws Exception {
        HttpURLConnection conn = (HttpURLConnection) new URL(urlStr).openConnection();
        conn.setConnectTimeout(15000);
        conn.setReadTimeout(30000);
        try (InputStream in = conn.getInputStream();
             FileOutputStream out = new FileOutputStream(dest)) {
            byte[] buf = new byte[16384];
            int n;
            while ((n = in.read(buf)) != -1) out.write(buf, 0, n);
        } finally {
            conn.disconnect();
        }
    }

    private static String readFile(File f) throws Exception {
        StringBuilder sb = new StringBuilder();
        try (BufferedReader br = new BufferedReader(new FileReader(f))) {
            String line;
            while ((line = br.readLine()) != null) sb.append(line);
        }
        return sb.toString();
    }
}`;
}

export function generateAndroidGameActivity(): string {
  return `package com.skivolt.launcher;

import android.app.Activity;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.SurfaceHolder;
import android.view.SurfaceView;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;

/**
 * Full-screen landscape SurfaceView host with touch controls.
 * Passes real classpath, JVM flags, game args, and renderer directly to
 * SkivoltRuntimeBridge.nativeLaunchJvm() inside libskivolt_runtime.so.
 */
public class GameActivity extends Activity implements SurfaceHolder.Callback {

    public static final String EXTRA_VERSION = "version";
    public static final String EXTRA_GAME_DIR = "game_dir";
    public static final String EXTRA_RUNTIME_DIR = "runtime_dir";
    public static final String EXTRA_NATIVE_DIR = "native_dir";
    public static final String EXTRA_RENDERER = "renderer";
    public static final String EXTRA_MAIN_CLASS = "main_class";
    public static final String EXTRA_JVM_ARGS = "jvm_args";
    public static final String EXTRA_GAME_ARGS = "game_args";

    private TextView overlayStatus;
    private float lastTouchX;
    private float lastTouchY;
    private boolean runtimeStarted = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        hideSystemUi();

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#0d1117"));

        SurfaceView surface = new SurfaceView(this);
        surface.getHolder().addCallback(this);
        surface.setOnTouchListener((v, event) -> handleLookTouch(event));
        root.addView(surface, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
        ));

        overlayStatus = new TextView(this);
        overlayStatus.setTextColor(Color.parseColor("#e6edf3"));
        overlayStatus.setTextSize(13f);
        overlayStatus.setPadding(dp(14), dp(8), dp(14), dp(8));
        overlayStatus.setBackgroundColor(Color.parseColor("#aa0d1117"));
        FrameLayout.LayoutParams statusParams = new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.WRAP_CONTENT,
                FrameLayout.LayoutParams.WRAP_CONTENT,
                Gravity.TOP | Gravity.CENTER_HORIZONTAL
        );
        statusParams.topMargin = dp(12);
        root.addView(overlayStatus, statusParams);

        Button escBtn = controlButton("ESC", KeyEvent.KEYCODE_ESCAPE);
        FrameLayout.LayoutParams escParams = new FrameLayout.LayoutParams(dp(64), dp(42), Gravity.TOP | Gravity.START);
        escParams.setMargins(dp(14), dp(12), 0, 0);
        root.addView(escBtn, escParams);

        // Bottom-left D-pad (W/A/S/D)
        LinearLayout dpad = new LinearLayout(this);
        dpad.setOrientation(LinearLayout.VERTICAL);
        dpad.setGravity(Gravity.CENTER_HORIZONTAL);
        dpad.addView(controlButton("W", KeyEvent.KEYCODE_W), sizeParams(dp(56), dp(50), dp(2)));
        LinearLayout midRow = new LinearLayout(this);
        midRow.setOrientation(LinearLayout.HORIZONTAL);
        midRow.addView(controlButton("A", KeyEvent.KEYCODE_A), sizeParams(dp(56), dp(50), dp(2)));
        midRow.addView(controlButton("S", KeyEvent.KEYCODE_S), sizeParams(dp(56), dp(50), dp(2)));
        midRow.addView(controlButton("D", KeyEvent.KEYCODE_D), sizeParams(dp(56), dp(50), dp(2)));
        dpad.addView(midRow);
        FrameLayout.LayoutParams dpadParams = new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.WRAP_CONTENT,
                FrameLayout.LayoutParams.WRAP_CONTENT,
                Gravity.BOTTOM | Gravity.START
        );
        dpadParams.setMargins(dp(16), 0, 0, dp(16));
        root.addView(dpad, dpadParams);

        // Bottom-right actions (ATK/USE + E/SHF/JMP)
        LinearLayout actions = new LinearLayout(this);
        actions.setOrientation(LinearLayout.VERTICAL);
        actions.setGravity(Gravity.END);
        LinearLayout mouseRow = new LinearLayout(this);
        mouseRow.setOrientation(LinearLayout.HORIZONTAL);
        mouseRow.addView(mouseButton("ATK", 0), sizeParams(dp(64), dp(48), dp(3)));
        mouseRow.addView(mouseButton("USE", 1), sizeParams(dp(64), dp(48), dp(3)));
        actions.addView(mouseRow);
        LinearLayout keyRow = new LinearLayout(this);
        keyRow.setOrientation(LinearLayout.HORIZONTAL);
        keyRow.addView(controlButton("E", KeyEvent.KEYCODE_E), sizeParams(dp(50), dp(48), dp(3)));
        keyRow.addView(controlButton("SHF", KeyEvent.KEYCODE_SHIFT_LEFT), sizeParams(dp(56), dp(48), dp(3)));
        keyRow.addView(controlButton("JMP", KeyEvent.KEYCODE_SPACE), sizeParams(dp(60), dp(48), dp(3)));
        actions.addView(keyRow);
        FrameLayout.LayoutParams actParams = new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.WRAP_CONTENT,
                FrameLayout.LayoutParams.WRAP_CONTENT,
                Gravity.BOTTOM | Gravity.END
        );
        actParams.setMargins(0, 0, dp(16), dp(16));
        root.addView(actions, actParams);

        setContentView(root);
    }

    @Override
    public void surfaceCreated(SurfaceHolder holder) {
        if (!SkivoltRuntimeBridge.isLoaded()) {
            overlayStatus.setText(
                    "Native bridge missing — rebuild with NDK/CMake and bundle libjvm.so, "
                    + "libgl4es.so, and liblwjgl.so in jniLibs/arm64-v8a/."
            );
            return;
        }
        SkivoltRuntimeBridge.nativeSetSurface(holder.getSurface());
        if (!runtimeStarted) {
            runtimeStarted = true;
            String version = getIntent().getStringExtra(EXTRA_VERSION);
            String gameDir = getIntent().getStringExtra(EXTRA_GAME_DIR);
            String runtimeDir = getIntent().getStringExtra(EXTRA_RUNTIME_DIR);
            String nativeDir = getIntent().getStringExtra(EXTRA_NATIVE_DIR);
            String renderer = getIntent().getStringExtra(EXTRA_RENDERER);
            String mainClass = getIntent().getStringExtra(EXTRA_MAIN_CLASS);
            String[] jvmArgs = getIntent().getStringArrayExtra(EXTRA_JVM_ARGS);
            String[] gameArgs = getIntent().getStringArrayExtra(EXTRA_GAME_ARGS);

            overlayStatus.setText("Starting embedded JVM (" + renderer + ") for " + version + "...");
            new Thread(() -> {
                int code = SkivoltRuntimeBridge.nativeLaunchJvm(
                        runtimeDir == null ? "" : runtimeDir,
                        nativeDir == null ? "" : nativeDir,
                        gameDir == null ? "" : gameDir,
                        renderer == null ? "gl4es" : renderer,
                        mainClass == null ? "net.minecraft.client.main.Main" : mainClass,
                        jvmArgs == null ? new String[0] : jvmArgs,
                        gameArgs == null ? new String[0] : gameArgs
                );
                runOnUiThread(() -> overlayStatus.setText(explainExitCode(code)));
            }).start();
        }
    }

    private String explainExitCode(int code) {
        switch (code) {
            case 0: return "Minecraft exited cleanly (code 0)";
            case -1: return "libjvm.so not found — import runtime .zip or place it in jniLibs/arm64-v8a/";
            case -2: return "JNI_CreateJavaVM symbol missing in libjvm.so";
            case -3: return "EGL surface initialization failed on this GPU";
            case -4: return "JNI_CreateJavaVM failed — verify JVM flags & ARM64 runtime version";
            case -5: return "Main class not found — run Install Version to fetch all libraries";
            default: return "Runtime exited (code " + code + ")";
        }
    }

    @Override
    public void surfaceChanged(SurfaceHolder holder, int format, int width, int height) {
        if (SkivoltRuntimeBridge.isLoaded()) {
            SkivoltRuntimeBridge.nativeResizeSurface(width, height);
        }
    }

    @Override
    public void surfaceDestroyed(SurfaceHolder holder) {
        if (SkivoltRuntimeBridge.isLoaded()) {
            SkivoltRuntimeBridge.nativeSetSurface(null);
        }
    }

    private boolean handleLookTouch(MotionEvent event) {
        if (!SkivoltRuntimeBridge.isLoaded()) return true;
        switch (event.getActionMasked()) {
            case MotionEvent.ACTION_DOWN:
                lastTouchX = event.getX();
                lastTouchY = event.getY();
                break;
            case MotionEvent.ACTION_MOVE:
                float dx = event.getX() - lastTouchX;
                float dy = event.getY() - lastTouchY;
                lastTouchX = event.getX();
                lastTouchY = event.getY();
                SkivoltRuntimeBridge.nativeSendCursor(dx, dy);
                break;
        }
        return true;
    }

    private Button controlButton(String label, int keyCode) {
        Button b = styledOverlayButton(label);
        b.setOnTouchListener((v, e) -> {
            if (e.getActionMasked() == MotionEvent.ACTION_DOWN) {
                SkivoltRuntimeBridge.safeSendKey(keyCode, true);
                v.setAlpha(0.95f);
            } else if (e.getActionMasked() == MotionEvent.ACTION_UP
                    || e.getActionMasked() == MotionEvent.ACTION_CANCEL) {
                SkivoltRuntimeBridge.safeSendKey(keyCode, false);
                v.setAlpha(0.75f);
            }
            return true;
        });
        return b;
    }

    private Button mouseButton(String label, int buttonId) {
        Button b = styledOverlayButton(label);
        b.setOnTouchListener((v, e) -> {
            if (e.getActionMasked() == MotionEvent.ACTION_DOWN) {
                SkivoltRuntimeBridge.safeSendMouse(buttonId, true);
                v.setAlpha(0.95f);
            } else if (e.getActionMasked() == MotionEvent.ACTION_UP
                    || e.getActionMasked() == MotionEvent.ACTION_CANCEL) {
                SkivoltRuntimeBridge.safeSendMouse(buttonId, false);
                v.setAlpha(0.75f);
            }
            return true;
        });
        return b;
    }

    private Button styledOverlayButton(String label) {
        Button b = new Button(this);
        b.setText(label);
        b.setAllCaps(false);
        b.setTextSize(12f);
        b.setTextColor(Color.parseColor("#e6edf3"));
        b.setAlpha(0.75f);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.parseColor("#aa131922"));
        bg.setCornerRadius(dp(10));
        bg.setStroke(dp(1), Color.parseColor("#475569"));
        b.setBackground(bg);
        return b;
    }

    private LinearLayout.LayoutParams sizeParams(int w, int h, int margin) {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(w, h);
        p.setMargins(margin, margin, margin, margin);
        return p;
    }

    private void hideSystemUi() {
        View decor = getWindow().getDecorView();
        decor.setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
        );
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }
}`;
}

export function generateSkivoltRuntimeBridge(): string {
  return `package com.skivolt.launcher;

import android.view.Surface;

/**
 * Safe JNI wrapper for libskivolt_runtime.so (our own native JVM + EGL bootstrap).
 */
public final class SkivoltRuntimeBridge {

    private static final boolean LOADED;

    static {
        boolean ok = false;
        try {
            System.loadLibrary("skivolt_runtime");
            ok = true;
        } catch (UnsatisfiedLinkError ignored) {
            ok = false;
        }
        LOADED = ok;
    }

    private SkivoltRuntimeBridge() {}

    public static boolean isLoaded() {
        return LOADED;
    }

    public static void safeSendKey(int keyCode, boolean pressed) {
        if (LOADED) nativeSendKey(keyCode, pressed);
    }

    public static void safeSendMouse(int buttonId, boolean pressed) {
        if (LOADED) nativeSendMouse(buttonId, pressed);
    }

    public static native void nativeSetSurface(Surface surface);
    public static native void nativeResizeSurface(int width, int height);
    public static native int nativeLaunchJvm(
            String runtimeDir,
            String nativeDir,
            String gameDir,
            String renderer,
            String mainClass,
            String[] jvmArgs,
            String[] gameArgs
    );
    public static native void nativeSendKey(int keyCode, boolean pressed);
    public static native void nativeSendMouse(int buttonId, boolean pressed);
    public static native void nativeSendCursor(float dx, float dy);
}`;
}

export function generateAndroidManifestXml(): string {
  return `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <!-- Fetch Mojang manifests, libraries, and client .jars directly inside Skivolt Launcher -->
    <uses-permission android:name="android.permission.INTERNET" />

    <application
        android:allowBackup="true"
        android:extractNativeLibs="true"
        android:label="Skivolt Launcher"
        android:supportsRtl="true"
        android:theme="@android:style/Theme.Material.NoActionBar">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:screenOrientation="portrait">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <activity
            android:name=".GameActivity"
            android:exported="false"
            android:screenOrientation="sensorLandscape"
            android:configChanges="orientation|screenSize|keyboardHidden" />

    </application>

</manifest>`;
}

export function generateBuildGradleKts(): string {
  return `plugins {
    id("com.android.application")
}

android {
    namespace = "com.skivolt.launcher"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.skivolt.launcher"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0"

        ndk {
            abiFilters += listOf("arm64-v8a")
        }

        externalNativeBuild {
            cmake {
                cppFlags += "-std=c++17"
            }
        }
    }

    packaging {
        jniLibs {
            // Ensures .so files extract to nativeLibraryDir so dlopen() finds them
            useLegacyPackaging = true
        }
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

    externalNativeBuild {
        cmake {
            path = file("src/main/cpp/CMakeLists.txt")
            version = "3.22.1"
        }
    }
}`;
}

export function generateCMakeLists(): string {
  return `cmake_minimum_required(VERSION 3.22.1)
project("skivolt_runtime")

add_library(
    skivolt_runtime
    SHARED
    skivolt_runtime.cpp
)

find_library(log-lib log)
find_library(android-lib android)
find_library(egl-lib EGL)
find_library(gles3-lib GLESv3)

target_link_libraries(
    skivolt_runtime
    \${log-lib}
    \${android-lib}
    \${egl-lib}
    \${gles3-lib}
    dl
)`;
}

export function generateRuntimeCpp(): string {
  return `#include <jni.h>
#include <android/log.h>
#include <android/native_window_jni.h>
#include <EGL/egl.h>
#include <GLES3/gl3.h>
#include <dlfcn.h>
#include <cstdlib>
#include <mutex>
#include <string>
#include <vector>

#define LOG_TAG "SkivoltRuntime"
#define LOGI(...) __android_log_print(ANDROID_LOG_INFO, LOG_TAG, __VA_ARGS__)
#define LOGE(...) __android_log_print(ANDROID_LOG_ERROR, LOG_TAG, __VA_ARGS__)

struct SkivoltOption {
    char* optionString;
    void* extraInfo;
};

struct SkivoltInitArgs {
    jint version;
    jint nOptions;
    SkivoltOption* options;
    jboolean ignoreUnrecognized;
};

using CreateJavaVMFn = jint(*)(JavaVM**, void**, void*);

static std::mutex g_windowMutex;
static ANativeWindow* g_window = nullptr;
static EGLDisplay g_eglDisplay = EGL_NO_DISPLAY;
static EGLSurface g_eglSurface = EGL_NO_SURFACE;
static EGLContext g_eglContext = EGL_NO_CONTEXT;
static JavaVM* g_gameVm = nullptr;

static std::string toStdString(JNIEnv* env, jstring jstr) {
    if (!jstr) return "";
    const char* chars = env->GetStringUTFChars(jstr, nullptr);
    std::string out(chars ? chars : "");
    if (chars) env->ReleaseStringUTFChars(jstr, chars);
    return out;
}

static std::vector<std::string> toStringVector(JNIEnv* env, jobjectArray arr) {
    std::vector<std::string> out;
    if (!arr) return out;
    jsize len = env->GetArrayLength(arr);
    out.reserve(len);
    for (jsize i = 0; i < len; i++) {
        auto item = static_cast<jstring>(env->GetObjectArrayElement(arr, i));
        out.push_back(toStdString(env, item));
        if (item) env->DeleteLocalRef(item);
    }
    return out;
}

static bool initEglSurface() {
    std::lock_guard<std::mutex> lock(g_windowMutex);
    if (!g_window) return false;
    g_eglDisplay = eglGetDisplay(EGL_DEFAULT_DISPLAY);
    if (g_eglDisplay == EGL_NO_DISPLAY) return false;
    if (!eglInitialize(g_eglDisplay, nullptr, nullptr)) return false;

    const EGLint configAttribs[] = {
        EGL_RENDERABLE_TYPE, EGL_OPENGL_ES3_BIT,
        EGL_SURFACE_TYPE, EGL_WINDOW_BIT,
        EGL_RED_SIZE, 8, EGL_GREEN_SIZE, 8, EGL_BLUE_SIZE, 8, EGL_ALPHA_SIZE, 8,
        EGL_DEPTH_SIZE, 24,
        EGL_NONE
    };
    EGLConfig config = nullptr;
    EGLint numConfigs = 0;
    if (!eglChooseConfig(g_eglDisplay, configAttribs, &config, 1, &numConfigs) || numConfigs == 0) {
        return false;
    }

    g_eglSurface = eglCreateWindowSurface(g_eglDisplay, config, g_window, nullptr);
    const EGLint ctxAttribs[] = { EGL_CONTEXT_CLIENT_VERSION, 3, EGL_NONE };
    g_eglContext = eglCreateContext(g_eglDisplay, config, EGL_NO_CONTEXT, ctxAttribs);
    if (g_eglSurface == EGL_NO_SURFACE || g_eglContext == EGL_NO_CONTEXT) {
        return false;
    }
    return eglMakeCurrent(g_eglDisplay, g_eglSurface, g_eglSurface, g_eglContext) == EGL_TRUE;
}

static void* openJvmLibrary(const std::string& runtimeDir, const std::string& nativeDir) {
    const std::string candidates[] = {
        nativeDir + "/libjvm.so",
        runtimeDir + "/lib/server/libjvm.so",
        runtimeDir + "/lib/libjvm.so",
        "libjvm.so"
    };
    for (const auto& path : candidates) {
        void* handle = dlopen(path.c_str(), RTLD_NOW | RTLD_GLOBAL);
        if (handle) {
            LOGI("Loaded JVM from %s", path.c_str());
            return handle;
        }
    }
    LOGE("Could not dlopen libjvm.so: %s", dlerror());
    return nullptr;
}

extern "C" JNIEXPORT void JNICALL
Java_com_skivolt_launcher_SkivoltRuntimeBridge_nativeSetSurface(
        JNIEnv* env, jclass, jobject surface) {
    std::lock_guard<std::mutex> lock(g_windowMutex);
    if (g_window) {
        ANativeWindow_release(g_window);
        g_window = nullptr;
    }
    if (surface) {
        g_window = ANativeWindow_fromSurface(env, surface);
        LOGI("Attached ANativeWindow: %p", g_window);
    }
}

extern "C" JNIEXPORT void JNICALL
Java_com_skivolt_launcher_SkivoltRuntimeBridge_nativeResizeSurface(
        JNIEnv*, jclass, jint width, jint height) {
    LOGI("Surface resized: %dx%d", width, height);
    if (g_eglContext != EGL_NO_CONTEXT) {
        glViewport(0, 0, width, height);
    }
}

extern "C" JNIEXPORT jint JNICALL
Java_com_skivolt_launcher_SkivoltRuntimeBridge_nativeLaunchJvm(
        JNIEnv* env, jclass,
        jstring jRuntimeDir,
        jstring jNativeDir,
        jstring jGameDir,
        jstring jRenderer,
        jstring jMainClass,
        jobjectArray jJvmArgs,
        jobjectArray jGameArgs) {

    std::string runtimeDir = toStdString(env, jRuntimeDir);
    std::string nativeDir = toStdString(env, jNativeDir);
    std::string gameDir = toStdString(env, jGameDir);
    std::string renderer = toStdString(env, jRenderer);
    std::string mainClass = toStdString(env, jMainClass);
    std::vector<std::string> jvmArgs = toStringVector(env, jJvmArgs);
    std::vector<std::string> gameArgs = toStringVector(env, jGameArgs);

    // Configure environment variables required by embedded OpenJDK + GL4ES/ANGLE
    std::string ldPath = nativeDir + ":" + runtimeDir + "/lib:" + runtimeDir + "/lib/server";
    setenv("HOME", gameDir.c_str(), 1);
    setenv("TMPDIR", gameDir.c_str(), 1);
    setenv("LD_LIBRARY_PATH", ldPath.c_str(), 1);
    setenv("LIBGL_ES", "2", 1);
    setenv("LIBGL_MIPMAP", "3", 1);
    setenv("LIBGL_FB", "4", 1);
    LOGI("Starting Skivolt Runtime renderer=%s mainClass=%s", renderer.c_str(), mainClass.c_str());

    void* jvmLib = openJvmLibrary(runtimeDir, nativeDir);
    if (!jvmLib) return -1;

    auto createJvm = reinterpret_cast<CreateJavaVMFn>(dlsym(jvmLib, "JNI_CreateJavaVM"));
    if (!createJvm) {
        LOGE("JNI_CreateJavaVM symbol not found in libjvm.so");
        return -2;
    }

    if (!initEglSurface()) {
        LOGE("EGL surface initialization failed");
        return -3;
    }

    // Build real JavaVMOption array from configured classpath + RAM + LWJGL flags
    std::vector<SkivoltOption> options;
    options.reserve(jvmArgs.size());
    for (auto& arg : jvmArgs) {
        options.push_back(SkivoltOption{ const_cast<char*>(arg.c_str()), nullptr });
    }

    SkivoltInitArgs vmArgs{};
    vmArgs.version = JNI_VERSION_1_6;
    vmArgs.nOptions = static_cast<jint>(options.size());
    vmArgs.options = options.data();
    vmArgs.ignoreUnrecognized = JNI_TRUE;

    JNIEnv* gameEnv = nullptr;
    if (createJvm(&g_gameVm, reinterpret_cast<void**>(&gameEnv), &vmArgs) != JNI_OK || !gameEnv) {
        LOGE("JNI_CreateJavaVM returned non-zero");
        return -4;
    }

    // Convert dot notation to JNI slash notation (net/minecraft/client/main/Main)
    for (char& c : mainClass) {
        if (c == '.') c = '/';
    }

    jclass cls = gameEnv->FindClass(mainClass.c_str());
    if (!cls) {
        LOGE("Main class not found: %s", mainClass.c_str());
        gameEnv->ExceptionDescribe();
        return -5;
    }

    jmethodID mainMethod = gameEnv->GetStaticMethodID(cls, "main", "([Ljava/lang/String;)V");
    if (!mainMethod) {
        LOGE("main(String[]) not found on %s", mainClass.c_str());
        return -5;
    }

    jclass strCls = gameEnv->FindClass("java/lang/String");
    jobjectArray jArgs = gameEnv->NewObjectArray(static_cast<jsize>(gameArgs.size()), strCls, nullptr);
    for (jsize i = 0; i < static_cast<jsize>(gameArgs.size()); i++) {
        gameEnv->SetObjectArrayElement(jArgs, i, gameEnv->NewStringUTF(gameArgs[i].c_str()));
    }

    gameEnv->CallStaticVoidMethod(cls, mainMethod, jArgs);
    if (gameEnv->ExceptionCheck()) {
        gameEnv->ExceptionDescribe();
        return -6;
    }

    return 0;
}

extern "C" JNIEXPORT void JNICALL
Java_com_skivolt_launcher_SkivoltRuntimeBridge_nativeSendKey(
        JNIEnv*, jclass, jint keyCode, jboolean pressed) {
    // Route to your LWJGL/GLFW Android input queue once liblwjgl.so is bundled
    LOGI("Key %d pressed=%d", keyCode, pressed ? 1 : 0);
}

extern "C" JNIEXPORT void JNICALL
Java_com_skivolt_launcher_SkivoltRuntimeBridge_nativeSendMouse(
        JNIEnv*, jclass, jint buttonId, jboolean pressed) {
    LOGI("Mouse %d pressed=%d", buttonId, pressed ? 1 : 0);
}

extern "C" JNIEXPORT void JNICALL
Java_com_skivolt_launcher_SkivoltRuntimeBridge_nativeSendCursor(
        JNIEnv*, jclass, jfloat dx, jfloat dy) {
    (void)dx;
    (void)dy;
}`;
}

export function generateBuildRuntimeSh(): string {
  return `#!/usr/bin/env bash
set -euo pipefail

# Builds Skivolt Launcher's standalone ARM64 OpenGL-to-GLES bridge (libgl4es.so)
# and prints the exact layout for your jniLibs/arm64-v8a/ runtime bundle.
# Run on Linux, macOS, WSL2, or a GitHub Actions runner with Android NDK installed.

: "\${ANDROID_NDK_HOME:?Set ANDROID_NDK_HOME to your Android NDK path first}"

OUT_DIR="$(pwd)/app/src/main/jniLibs/arm64-v8a"
WORK_DIR="$(pwd)/.skivolt-native-build"
API_LEVEL=26

mkdir -p "$OUT_DIR" "$WORK_DIR"

echo "1) Building GL4ES (libgl4es.so) for arm64-v8a..."
if [ ! -d "$WORK_DIR/gl4es" ]; then
  git clone --depth 1 https://github.com/ptitSeb/gl4es.git "$WORK_DIR/gl4es"
fi

cmake -S "$WORK_DIR/gl4es" -B "$WORK_DIR/gl4es-build" \\
  -DCMAKE_TOOLCHAIN_FILE="$ANDROID_NDK_HOME/build/cmake/android.toolchain.cmake" \\
  -DANDROID_ABI=arm64-v8a \\
  -DANDROID_PLATFORM="android-$API_LEVEL" \\
  -DNOX11=ON -DGLX_STUBS=ON -DEGL_WRAPPER=ON -DNOEGL=OFF \\
  -DCMAKE_BUILD_TYPE=Release

cmake --build "$WORK_DIR/gl4es-build" -j"$(nproc)"
cp "$WORK_DIR/gl4es-build/lib/libGL.so" "$OUT_DIR/libgl4es.so"

echo "2) Add your ARM64 OpenJDK & LWJGL3 native binaries:"
echo "   - OpenJDK 21/17 Android ARM64 -> $OUT_DIR/libjvm.so (+ runtime .zip for Import Runtime .zip)"
echo "   - LWJGL3 Android ARM64        -> $OUT_DIR/liblwjgl.so"
echo ""
echo "Done! libgl4es.so copied to: $OUT_DIR/libgl4es.so"
ls -lh "$OUT_DIR"`;
}

export function buildAndroidProjectFiles(
  options: LauncherOptions,
  selectedVersion: string,
  config: AdvancedScriptConfig,
  modLoader: ModLoader,
  mods: ModRecord[]
): AndroidProjectFile[] {
  return [
    {
      id: 'main_activity',
      name: 'MainActivity.java',
      path: 'app/src/main/java/com/skivolt/launcher/MainActivity.java',
      lang: 'java',
      role: 'Full launcher UI, runtime status, renderer picker, .zip runtime & .jar mod importers',
      content: generateAndroidMainActivity(options, selectedVersion, config, modLoader, mods),
    },
    {
      id: 'runtime_installer',
      name: 'RuntimeInstaller.java',
      path: 'app/src/main/java/com/skivolt/launcher/RuntimeInstaller.java',
      lang: 'java',
      role: 'Downloads client.jar, all Mojang libraries & asset index + safe runtime .zip extractor',
      content: generateRuntimeInstaller(),
    },
    {
      id: 'game_activity',
      name: 'GameActivity.java',
      path: 'app/src/main/java/com/skivolt/launcher/GameActivity.java',
      lang: 'java',
      role: 'Landscape SurfaceView with touch controls, JVM launch args & clear exit code diagnostics',
      content: generateAndroidGameActivity(),
    },
    {
      id: 'runtime_bridge',
      name: 'SkivoltRuntimeBridge.java',
      path: 'app/src/main/java/com/skivolt/launcher/SkivoltRuntimeBridge.java',
      lang: 'java',
      role: 'Safe JNI bridge passing runtimeDir, classpath, JVM flags & renderer to C++',
      content: generateSkivoltRuntimeBridge(),
    },
    {
      id: 'manifest',
      name: 'AndroidManifest.xml',
      path: 'app/src/main/AndroidManifest.xml',
      lang: 'xml',
      role: 'INTERNET permission, extractNativeLibs=true, portrait MainActivity & landscape GameActivity',
      content: generateAndroidManifestXml(),
    },
    {
      id: 'gradle',
      name: 'build.gradle.kts',
      path: 'app/build.gradle.kts',
      lang: 'gradle',
      role: 'SDK 35, Java 17, arm64-v8a ABI, legacy jniLibs packaging & CMake NDK build hook',
      content: generateBuildGradleKts(),
    },
    {
      id: 'cmake',
      name: 'CMakeLists.txt',
      path: 'app/src/main/cpp/CMakeLists.txt',
      lang: 'cmake',
      role: 'Compiles libskivolt_runtime.so linked with EGL, GLESv3, dl & Android log',
      content: generateCMakeLists(),
    },
    {
      id: 'runtime_cpp',
      name: 'skivolt_runtime.cpp',
      path: 'app/src/main/cpp/skivolt_runtime.cpp',
      lang: 'cpp',
      role: 'Real EGL surface init + dlopen(libjvm.so) + JNI_CreateJavaVM + main(String[]) bootstrap',
      content: generateRuntimeCpp(),
    },
    {
      id: 'build_runtime_sh',
      name: 'build_runtime_arm64.sh',
      path: 'build_runtime_arm64.sh',
      lang: 'bash',
      role: 'NDK build script to compile libgl4es.so from source into jniLibs/arm64-v8a/',
      content: generateBuildRuntimeSh(),
    },
  ];
}

export type CodeTokenType = 'keyword' | 'builtin' | 'string' | 'comment' | 'number' | 'func' | 'plain';

export interface CodeToken {
  type: CodeTokenType;
  text: string;
}

const CODE_KEYWORDS = new Set([
  'package', 'import', 'public', 'private', 'protected', 'class', 'extends', 'implements',
  'static', 'final', 'void', 'int', 'long', 'float', 'boolean', 'new', 'return', 'if',
  'else', 'for', 'while', 'switch', 'case', 'break', 'continue', 'try', 'catch', 'finally',
  'true', 'false', 'null', 'super', 'this', 'throws', 'throw', 'native', 'byte', 'const',
  'auto', 'using', 'extern', 'struct', 'bool', 'plugins', 'android', 'defaultConfig',
  'packaging', 'jniLibs', 'buildTypes', 'release', 'compileOptions', 'ndk',
  'externalNativeBuild', 'cmake', 'id', 'project', 'add_library', 'find_library',
  'target_link_libraries', 'cmake_minimum_required', 'SHARED', 'REQUIRED', 'VERSION',
  'set', 'then', 'fi', 'echo', 'mkdir', 'git', 'cp', 'ls',
]);

const CODE_TYPES = new Set([
  'String', 'Activity', 'AlertDialog', 'Bundle', 'ScrollView', 'LinearLayout', 'FrameLayout',
  'TextView', 'EditText', 'Button', 'ProgressBar', 'SurfaceView', 'SurfaceHolder', 'Surface',
  'View', 'WindowManager', 'MotionEvent', 'KeyEvent', 'Intent', 'Uri', 'Cursor', 'File',
  'List', 'ArrayList', 'Arrays', 'Color', 'Typeface', 'GradientDrawable', 'Gravity',
  'ViewGroup', 'InputType', 'ClipboardManager', 'ClipData', 'Context', 'Toast', 'Override',
  'Exception', 'SecurityException', 'UnsatisfiedLinkError', 'StringBuilder', 'Math', 'Handler',
  'Looper', 'ExecutorService', 'Executors', 'JSONObject', 'JSONArray', 'BufferedReader',
  'BufferedInputStream', 'FileReader', 'FileWriter', 'FileOutputStream', 'InputStream',
  'InputStreamReader', 'HttpURLConnection', 'URL', 'System', 'OpenableColumns', 'Thread',
  'ZipInputStream', 'ZipEntry', 'RuntimeInstaller', 'SkivoltRuntimeBridge', 'GameActivity',
  'JNIEnv', 'ANativeWindow', 'JavaVM', 'jclass', 'jobject', 'jobjectArray', 'jstring', 'jint',
  'jfloat', 'jboolean', 'jsize', 'jmethodID', 'JNIEXPORT', 'JNICALL', 'JavaVersion', 'VERSION_17',
  'EGLDisplay', 'EGLSurface', 'EGLContext', 'EGLConfig', 'EGLint',
]);

export function tokenizeAndroidLine(line: string, lang: AndroidFileLang): CodeToken[] {
  const tokens: CodeToken[] = [];
  let i = 0;

  while (i < line.length) {
    const ch = line[i];

    // Comments
    if ((lang === 'cmake' || lang === 'bash') && ch === '#') {
      tokens.push({ type: 'comment', text: line.slice(i) });
      break;
    }
    if (lang === 'cpp' && ch === '#') {
      tokens.push({ type: 'func', text: line.slice(i) });
      break;
    }
    if (lang !== 'xml' && lang !== 'bash' && ch === '/' && line[i + 1] === '/') {
      tokens.push({ type: 'comment', text: line.slice(i) });
      break;
    }
    if (
      lang !== 'xml' &&
      lang !== 'bash' &&
      ((ch === '/' && line[i + 1] === '*') || line.trimStart().startsWith('*'))
    ) {
      tokens.push({ type: 'comment', text: line.slice(i) });
      break;
    }
    if (lang === 'xml' && ch === '<' && line.slice(i, i + 4) === '<!--') {
      tokens.push({ type: 'comment', text: line.slice(i) });
      break;
    }

    // String literal
    if (ch === '"') {
      let j = i + 1;
      while (j < line.length) {
        if (line[j] === '\\' && j + 1 < line.length) {
          j += 2;
          continue;
        }
        if (line[j] === '"') {
          j += 1;
          break;
        }
        j += 1;
      }
      tokens.push({ type: 'string', text: line.slice(i, j) });
      i = j;
      continue;
    }

    // XML tags
    if (lang === 'xml' && ch === '<') {
      let j = i + 1;
      while (j < line.length && !/[\s>]/.test(line[j])) j += 1;
      tokens.push({ type: 'keyword', text: line.slice(i, j) });
      i = j;
      continue;
    }

    // Number
    if (/[0-9]/.test(ch)) {
      let j = i + 1;
      while (j < line.length && /[0-9._fL]/.test(line[j])) j += 1;
      tokens.push({ type: 'number', text: line.slice(i, j) });
      i = j;
      continue;
    }

    // Identifier / keyword
    if (/[A-Za-z_@]/.test(ch)) {
      let j = i + 1;
      while (j < line.length && /[A-Za-z0-9_:]/.test(line[j])) j += 1;
      const word = line.slice(i, j);
      if (word.startsWith('@')) {
        tokens.push({ type: 'func', text: word });
      } else if (CODE_KEYWORDS.has(word)) {
        tokens.push({ type: 'keyword', text: word });
      } else if (CODE_TYPES.has(word)) {
        tokens.push({ type: 'builtin', text: word });
      } else {
        tokens.push({ type: 'plain', text: word });
      }
      i = j;
      continue;
    }

    let j = i + 1;
    while (j < line.length && !/[A-Za-z0-9_"/@#<]/.test(line[j])) j += 1;
    tokens.push({ type: 'plain', text: line.slice(i, j) });
    i = j;
  }

  return tokens;
}
