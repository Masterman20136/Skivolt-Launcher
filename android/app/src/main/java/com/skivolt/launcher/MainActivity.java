package com.skivolt.launcher;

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
 * Skivolt Launcher 1.0 — Standalone Native Android Launcher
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

    private static final String LAUNCHER_NAME = "Skivolt Launcher";
    private static final String LAUNCHER_VERSION = "1.0";
    private static final String DEFAULT_UUID = "00000000-0000-0000-0000-000000000000";
    private static final String MOD_LOADER = "fabric";
    private static final int RAM_GB = 4;

    private static final String[] CONFIGURED_MODS = new String[] {
            // Add .jar mod filenames here or import from phone storage
    };

    private String username = "Player";
    private String selectedVersion = "1.21.4";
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
                + "-cp \"" + cp + "\" "
                + mainClass + " "
                + "--username " + username + " "
                + "--version " + versionId + " "
                + "--gameDir \"" + gameDir.getAbsolutePath() + "\" "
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
                + "\nBridge library: " + (SkivoltRuntimeBridge.isLoaded() ? "LOADED" : "not compiled")
                + "  ·  Renderer: " + renderer.toUpperCase()
                + "\nLibraries downloaded: " + libCount + " .jar files"
        );

        File modsDir = ensureModsDir();
        String[] localJars = modsDir.list((d, name) -> name.toLowerCase().endsWith(".jar"));
        int diskCount = localJars == null ? 0 : localJars.length;

        summaryText.setText(
                username + " · " + selectedVersion + " · " + MOD_LOADER
                + " · -Xmx" + RAM_GB + "G · " + (clientJar.exists() ? "JAR ready" : "Not installed")
        );

        StringBuilder sb = new StringBuilder();
        sb.append("Configured mods (").append(modList.size()).append(") · On disk: ").append(diskCount).append("\n");
        if (modList.isEmpty()) {
            sb.append(" - none yet (import a .jar or add its filename)");
        } else {
            for (String m : modList) sb.append(" - ").append(m).append("\n");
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
}