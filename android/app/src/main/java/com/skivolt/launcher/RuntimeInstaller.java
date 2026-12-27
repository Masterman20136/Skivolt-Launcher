package com.skivolt.launcher;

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
}