package com.bropay.wallet;

import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.BufferedInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;

@CapacitorPlugin(name = "ApkUpdater")
public class ApkUpdaterPlugin extends Plugin {

    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private final AtomicBoolean downloadingNow = new AtomicBoolean(false);
    private volatile File pendingInstallFile = null;
    private volatile boolean waitingUnknownSourcesPermission = false;

    @PluginMethod
    public void canInstallPackages(PluginCall call) {
        boolean canInstall = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            canInstall = getContext().getPackageManager().canRequestPackageInstalls();
        }
        JSObject ret = new JSObject();
        ret.put("canInstall", canInstall);
        call.resolve(ret);
    }

    @PluginMethod
    public void hasPendingApk(PluginCall call) {
        File cached = resolveCachedValidApk();
        boolean canInstall = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            canInstall = getContext().getPackageManager().canRequestPackageInstalls();
        }
        JSObject ret = new JSObject();
        ret.put("ready", cached != null);
        ret.put("canInstall", canInstall);
        ret.put("fileSize", cached != null ? cached.length() : 0);
        call.resolve(ret);
    }

    @PluginMethod
    public void openUnknownSourcesSettings(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && getActivity() != null) {
            waitingUnknownSourcesPermission = true;
            Intent intent = new Intent(
                Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                Uri.parse("package:" + getContext().getPackageName())
            );
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getActivity().startActivity(intent);
        }
        call.resolve();
    }

    @PluginMethod
    public void openExternalDownloadUrl(PluginCall call) {
        String downloadUrl = call.getString("url", "");
        if (downloadUrl == null || downloadUrl.trim().isEmpty()) {
            call.reject("Missing APK URL");
            return;
        }
        if (getActivity() == null) {
            call.reject("Activity unavailable");
            return;
        }
        final String cleanUrl = downloadUrl.trim();
        getActivity().runOnUiThread(() -> {
            try {
                Intent browserIntent = new Intent(Intent.ACTION_VIEW, Uri.parse(cleanUrl));
                browserIntent.addCategory(Intent.CATEGORY_BROWSABLE);
                browserIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getActivity().startActivity(browserIntent);
                JSObject ret = new JSObject();
                ret.put("opened", true);
                call.resolve(ret);
            } catch (Exception e) {
                call.reject(e.getMessage() != null ? e.getMessage() : "Unable to open browser");
            }
        });
    }

    @PluginMethod
    public void consumePendingPermissionInstall(PluginCall call) {
        if (!waitingUnknownSourcesPermission) {
            JSObject ret = new JSObject();
            ret.put("started", false);
            ret.put("pending", false);
            call.resolve(ret);
            return;
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
            && !getContext().getPackageManager().canRequestPackageInstalls()) {
            JSObject ret = new JSObject();
            ret.put("started", false);
            ret.put("pending", true);
            ret.put("needsPermission", true);
            call.resolve(ret);
            return;
        }
        waitingUnknownSourcesPermission = false;
        installDownloadedApk(call);
    }

    @PluginMethod
    public void installDownloadedApk(PluginCall call) {
        File readyApk = resolveCachedValidApk();
        if (readyApk == null) {
            call.reject("Downloaded APK file not found or incomplete.");
            return;
        }
        pendingInstallFile = readyApk;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
            && !getContext().getPackageManager().canRequestPackageInstalls()) {
            waitingUnknownSourcesPermission = true;
            if (getActivity() != null) {
                Intent permIntent = new Intent(
                    Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.parse("package:" + getContext().getPackageName())
                );
                permIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getActivity().startActivity(permIntent);
            }
            JSObject res = new JSObject();
            res.put("started", false);
            res.put("needsPermission", true);
            res.put("filePath", readyApk.getAbsolutePath());
            call.resolve(res);
            return;
        }
        launchPackageInstaller(readyApk, call);
    }

    @PluginMethod
    public void downloadAndInstall(PluginCall call) {
        String downloadUrl = call.getString("url", "");
        long expectedSizeBytes = call.getLong("expectedSizeBytes", -1L);
        if (downloadUrl == null || downloadUrl.trim().isEmpty()) {
            call.reject("Missing APK download URL.");
            return;
        }

        if (!downloadingNow.compareAndSet(false, true)) {
            call.reject("An update download is already in progress.");
            return;
        }

        waitingUnknownSourcesPermission = false;
        emitProgress(0, 0, expectedSizeBytes, "starting");

        executor.execute(() -> {
            HttpURLConnection conn = null;
            File tempFile = null;
            try {
                File downloadDir = getContext().getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                if (downloadDir == null) {
                    downloadDir = getContext().getCacheDir();
                }
                if (!downloadDir.exists()) {
                    //noinspection ResultOfMethodCallIgnored
                    downloadDir.mkdirs();
                }
                tempFile = new File(downloadDir, "BroPay-Android.apk.tmp");
                File targetFile = new File(downloadDir, "BroPay-Android.apk");
                if (tempFile.exists()) {
                    //noinspection ResultOfMethodCallIgnored
                    tempFile.delete();
                }

                String currentUrl = downloadUrl.trim();
                for (int redirect = 0; redirect < 8; redirect++) {
                    URL url = new URL(currentUrl);
                    conn = (HttpURLConnection) url.openConnection();
                    conn.setInstanceFollowRedirects(false);
                    conn.setUseCaches(false);
                    conn.setConnectTimeout(15000);
                    conn.setReadTimeout(35000);
                    conn.setRequestProperty("User-Agent", "BroPay-Android-Updater");
                    conn.setRequestProperty("Accept-Encoding", "identity");
                    conn.setRequestProperty(
                        "Accept",
                        "application/vnd.android.package-archive, application/octet-stream, */*"
                    );
                    int code = conn.getResponseCode();
                    if (code == HttpURLConnection.HTTP_MOVED_PERM
                        || code == HttpURLConnection.HTTP_MOVED_TEMP
                        || code == HttpURLConnection.HTTP_SEE_OTHER
                        || code == 307
                        || code == 308) {
                        String nextLocation = conn.getHeaderField("Location");
                        conn.disconnect();
                        if (nextLocation == null || nextLocation.isEmpty()) {
                            throw new IllegalStateException("Redirect location missing");
                        }
                        currentUrl = new URL(url, nextLocation).toString();
                        continue;
                    }
                    break;
                }

                if (conn == null) {
                    throw new IllegalStateException("Could not establish download connection");
                }
                int responseCode = conn.getResponseCode();
                if (responseCode < 200 || responseCode >= 300) {
                    throw new IllegalStateException("Server returned HTTP " + responseCode);
                }

                long headerLength = conn.getContentLengthLong();
                if (headerLength <= 0) {
                    String contentLenHdr = conn.getHeaderField("Content-Length");
                    if (contentLenHdr != null && !contentLenHdr.trim().isEmpty()) {
                        try {
                            headerLength = Long.parseLong(contentLenHdr.trim());
                        } catch (NumberFormatException ignored) {
                            headerLength = -1;
                        }
                    }
                }
                long totalBytes = headerLength > 0 ? headerLength : expectedSizeBytes;
                long downloaded = 0;
                int lastPercent = -1;
                long lastEmitTime = 0L;

                try (InputStream in = new BufferedInputStream(conn.getInputStream());
                     FileOutputStream out = new FileOutputStream(tempFile)) {
                    byte[] buffer = new byte[32768];
                    int read;
                    while ((read = in.read(buffer)) != -1) {
                        out.write(buffer, 0, read);
                        downloaded += read;
                        long now = System.currentTimeMillis();
                        int pct;
                        if (totalBytes > 0) {
                            pct = (int) Math.min(99, Math.max(1, (downloaded * 100L) / totalBytes));
                        } else {
                            // Smooth fallback estimate (~20 MB APK) if CDN omits Content-Length
                            pct = (int) Math.min(95, Math.max(1, (downloaded * 100L) / (20L * 1024L * 1024L)));
                        }
                        if (lastPercent < 0 || pct - lastPercent >= 2 || now - lastEmitTime >= 600L) {
                            lastPercent = pct;
                            lastEmitTime = now;
                            emitProgress(pct, downloaded, totalBytes, "downloading");
                        }
                    }
                    out.flush();
                    out.getFD().sync();
                }

                if (!isValidApkZipArchive(tempFile)) {
                    //noinspection ResultOfMethodCallIgnored
                    tempFile.delete();
                    throw new IllegalStateException(
                        "Downloaded update package is incomplete or invalid. Please retry."
                    );
                }

                if (targetFile.exists()) {
                    //noinspection ResultOfMethodCallIgnored
                    targetFile.delete();
                }
                if (!tempFile.renameTo(targetFile)) {
                    copyFileFallback(tempFile, targetFile);
                    //noinspection ResultOfMethodCallIgnored
                    tempFile.delete();
                }

                pendingInstallFile = targetFile;
                emitProgress(100, downloaded, totalBytes > 0 ? totalBytes : downloaded, "ready");

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                    && !getContext().getPackageManager().canRequestPackageInstalls()) {
                    waitingUnknownSourcesPermission = true;
                    if (getActivity() != null) {
                        Intent permIntent = new Intent(
                            Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                            Uri.parse("package:" + getContext().getPackageName())
                        );
                        permIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        getActivity().startActivity(permIntent);
                    }
                    JSObject res = new JSObject();
                    res.put("started", false);
                    res.put("needsPermission", true);
                    res.put("filePath", targetFile.getAbsolutePath());
                    call.resolve(res);
                    return;
                }

                launchPackageInstaller(targetFile, call);
            } catch (Exception e) {
                if (tempFile != null && tempFile.exists()) {
                    //noinspection ResultOfMethodCallIgnored
                    tempFile.delete();
                }
                emitProgress(0, 0, -1, "error");
                call.reject(e.getMessage() != null ? e.getMessage() : "APK download failed");
            } finally {
                downloadingNow.set(false);
                if (conn != null) {
                    conn.disconnect();
                }
            }
        });
    }

    private File resolveCachedValidApk() {
        if (pendingInstallFile != null && isValidApkZipArchive(pendingInstallFile)) {
            return pendingInstallFile;
        }
        File dir = getContext().getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
        if (dir != null) {
            File candidate = new File(dir, "BroPay-Android.apk");
            if (isValidApkZipArchive(candidate)) {
                return candidate;
            }
        }
        File cacheCandidate = new File(getContext().getCacheDir(), "BroPay-Android.apk");
        if (isValidApkZipArchive(cacheCandidate)) {
            return cacheCandidate;
        }
        return null;
    }

    private boolean isValidApkZipArchive(File file) {
        if (file == null || !file.exists() || file.length() < 1_000_000L) {
            return false;
        }
        try (FileInputStream fis = new FileInputStream(file)) {
            int b0 = fis.read();
            int b1 = fis.read();
            // Valid APK is a ZIP archive beginning with 'PK' (0x50, 0x4B)
            return b0 == 0x50 && b1 == 0x4B;
        } catch (Exception e) {
            return false;
        }
    }

    private void copyFileFallback(File src, File dst) throws Exception {
        try (InputStream in = new BufferedInputStream(new FileInputStream(src));
             FileOutputStream out = new FileOutputStream(dst)) {
            byte[] buf = new byte[32768];
            int len;
            while ((len = in.read(buf)) != -1) {
                out.write(buf, 0, len);
            }
            out.flush();
            out.getFD().sync();
        }
    }

    private void launchPackageInstaller(File apkFile, PluginCall call) {
        if (getActivity() == null) {
            call.reject("Activity unavailable for APK installer");
            return;
        }
        getActivity().runOnUiThread(() -> {
            try {
                String authority = getContext().getPackageName() + ".fileprovider";
                Uri contentUri = FileProvider.getUriForFile(getContext(), authority, apkFile);
                Intent installIntent = new Intent(Intent.ACTION_INSTALL_PACKAGE);
                installIntent.setDataAndType(contentUri, "application/vnd.android.package-archive");
                installIntent.setClipData(ClipData.newRawUri("BroPay APK", contentUri));
                installIntent.putExtra(Intent.EXTRA_NOT_UNKNOWN_SOURCE, true);
                installIntent.addFlags(
                    Intent.FLAG_GRANT_READ_URI_PERMISSION
                        | Intent.FLAG_ACTIVITY_NEW_TASK
                        | Intent.FLAG_ACTIVITY_CLEAR_TOP
                );
                try {
                    getContext().startActivity(installIntent);
                } catch (ActivityNotFoundException fallbackEx) {
                    Intent viewIntent = new Intent(Intent.ACTION_VIEW);
                    viewIntent.setDataAndType(contentUri, "application/vnd.android.package-archive");
                    viewIntent.setClipData(ClipData.newRawUri("BroPay APK", contentUri));
                    viewIntent.addFlags(
                        Intent.FLAG_GRANT_READ_URI_PERMISSION
                            | Intent.FLAG_ACTIVITY_NEW_TASK
                            | Intent.FLAG_ACTIVITY_CLEAR_TOP
                    );
                    getContext().startActivity(viewIntent);
                }

                JSObject res = new JSObject();
                res.put("started", true);
                res.put("needsPermission", false);
                res.put("filePath", apkFile.getAbsolutePath());
                call.resolve(res);
            } catch (Exception e) {
                call.reject(e.getMessage() != null ? e.getMessage() : "Unable to open APK installer");
            }
        });
    }

    private void emitProgress(int percent, long downloadedBytes, long totalBytes, String state) {
        JSObject data = new JSObject();
        data.put("percent", percent);
        data.put("downloadedBytes", downloadedBytes);
        data.put("totalBytes", totalBytes);
        data.put("state", state);
        notifyListeners("apkDownloadProgress", data);
    }
}
