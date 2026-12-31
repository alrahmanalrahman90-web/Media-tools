package com.rhmdev.mediatools;

import android.Manifest;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.io.File;
import java.io.FileOutputStream;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

/* Simpan file ke penyimpanan HP lewat MediaStore, supaya muncul di Galeri / Musik / Download. */
@CapacitorPlugin(
    name = "MediaSaver",
    permissions = { @Permission(strings = { Manifest.permission.WRITE_EXTERNAL_STORAGE }, alias = "storage") }
)
public class MediaSaverPlugin extends Plugin {
    private static final String FOLDER = "MediaTools";

    private static class Sess {
        OutputStream os;
        Uri uri;      // Android 10+
        File file;    // Android 9 ke bawah
        String where;
        String mime;
    }

    private final Map<String, Sess> sessions = new HashMap<>();

    @PluginMethod
    public void open(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q
                && getPermissionState("storage") != com.getcapacitor.PermissionState.GRANTED) {
            requestPermissionForAlias("storage", call, "permDone");
            return;
        }
        doOpen(call);
    }

    @PermissionCallback
    private void permDone(PluginCall call) {
        if (getPermissionState("storage") == com.getcapacitor.PermissionState.GRANTED) doOpen(call);
        else call.reject("Izin penyimpanan ditolak");
    }

    private void doOpen(PluginCall call) {
        try {
            Sess s = makeSess(call.getString("name", "file"), call.getString("mime", "application/octet-stream"));
            String id = UUID.randomUUID().toString();
            sessions.put(id, s);
            JSObject o = new JSObject();
            o.put("id", id);
            call.resolve(o);
        } catch (Exception e) {
            call.reject(e.getMessage() == null ? "Gagal membuat file" : e.getMessage());
        }
    }

    @PluginMethod
    public void write(PluginCall call) {
        Sess s = sessions.get(call.getString("id", ""));
        if (s == null) { call.reject("Sesi simpan tidak ditemukan"); return; }
        try {
            byte[] b = Base64.decode(call.getString("data", ""), Base64.DEFAULT);
            s.os.write(b);
            call.resolve();
        } catch (Exception e) {
            call.reject(e.getMessage() == null ? "Gagal menulis file" : e.getMessage());
        }
    }

    @PluginMethod
    public void close(PluginCall call) {
        String id = call.getString("id", "");
        Sess s = sessions.remove(id);
        if (s == null) { call.reject("Sesi simpan tidak ditemukan"); return; }
        try {
            s.os.flush();
            s.os.close();
            if (s.uri != null) {
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.IS_PENDING, 0);
                getContext().getContentResolver().update(s.uri, v, null, null);
            } else if (s.file != null) {
                MediaScannerConnection.scanFile(getContext(), new String[]{ s.file.getAbsolutePath() }, new String[]{ s.mime }, null);
            }
            JSObject o = new JSObject();
            o.put("where", s.where);
            call.resolve(o);
        } catch (Exception e) {
            call.reject(e.getMessage() == null ? "Gagal menyelesaikan file" : e.getMessage());
        }
    }

    @PluginMethod
    public void abort(PluginCall call) {
        Sess s = sessions.remove(call.getString("id", ""));
        if (s != null) {
            try { s.os.close(); } catch (Exception ignored) {}
            try {
                if (s.uri != null) getContext().getContentResolver().delete(s.uri, null, null);
                else if (s.file != null) s.file.delete();
            } catch (Exception ignored) {}
        }
        call.resolve();
    }

    /* Buat file tujuan (MediaStore / folder publik) dan buka stream tulis. */
    private Sess makeSess(String rawName, String mime) throws Exception {
        String name = safe(rawName);
        if (mime == null) mime = "application/octet-stream";
        String m = mime.toLowerCase(Locale.ROOT);
        String sub, folderType;
        if (m.startsWith("image/")) { sub = Environment.DIRECTORY_PICTURES; folderType = "Galeri"; }
        else if (m.startsWith("video/")) { sub = Environment.DIRECTORY_MOVIES; folderType = "Galeri"; }
        else if (m.startsWith("audio/")) { sub = Environment.DIRECTORY_MUSIC; folderType = "Musik"; }
        else { sub = Environment.DIRECTORY_DOWNLOADS; folderType = "Download"; }

        Sess s = new Sess();
        s.mime = mime;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            Uri collection;
            if (m.startsWith("image/")) collection = MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
            else if (m.startsWith("video/")) collection = MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
            else if (m.startsWith("audio/")) collection = MediaStore.Audio.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
            else collection = MediaStore.Downloads.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
            ContentValues v = new ContentValues();
            v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
            v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
            v.put(MediaStore.MediaColumns.RELATIVE_PATH, sub + "/" + FOLDER);
            v.put(MediaStore.MediaColumns.IS_PENDING, 1);
            ContentResolver r = getContext().getContentResolver();
            s.uri = r.insert(collection, v);
            if (s.uri == null) throw new Exception("MediaStore menolak membuat file");
            s.os = r.openOutputStream(s.uri);
        } else {
            File dir = new File(Environment.getExternalStoragePublicDirectory(sub), FOLDER);
            if (!dir.exists() && !dir.mkdirs()) throw new Exception("Folder tidak bisa dibuat");
            File f = new File(dir, name);
            int i = 1;
            while (f.exists()) {
                int dot = name.lastIndexOf('.');
                String base = dot > 0 ? name.substring(0, dot) : name;
                String ext = dot > 0 ? name.substring(dot) : "";
                f = new File(dir, base + " (" + (i++) + ")" + ext);
            }
            s.file = f;
            s.os = new FileOutputStream(f);
        }
        if (s.os == null) throw new Exception("Tidak bisa membuka file tujuan");
        s.where = folderType + " › " + FOLDER;
        return s;
    }

    private void finish(Sess s) throws Exception {
        s.os.flush();
        s.os.close();
        if (s.uri != null) {
            ContentValues v = new ContentValues();
            v.put(MediaStore.MediaColumns.IS_PENDING, 0);
            getContext().getContentResolver().update(s.uri, v, null, null);
        } else if (s.file != null) {
            MediaScannerConnection.scanFile(getContext(), new String[]{ s.file.getAbsolutePath() }, new String[]{ s.mime }, null);
        }
    }

    private void discard(Sess s) {
        try { s.os.close(); } catch (Exception ignored) {}
        try {
            if (s.uri != null) getContext().getContentResolver().delete(s.uri, null, null);
            else if (s.file != null) s.file.delete();
        } catch (Exception ignored) {}
    }

    /* Unduh langsung dari URL ke penyimpanan HP (streaming, tanpa batas RAM, tanpa CORS). */
    @PluginMethod
    public void download(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q
                && getPermissionState("storage") != com.getcapacitor.PermissionState.GRANTED) {
            requestPermissionForAlias("storage", call, "dlPermDone");
            return;
        }
        startDownload(call);
    }

    @PermissionCallback
    private void dlPermDone(PluginCall call) {
        if (getPermissionState("storage") == com.getcapacitor.PermissionState.GRANTED) startDownload(call);
        else call.reject("Izin penyimpanan ditolak");
    }

    private void startDownload(final PluginCall call) {
        final String url = call.getString("url", "");
        final String name = call.getString("name", "file");
        final String mime = call.getString("mime", "application/octet-stream");
        final String rid = call.getString("rid", "");
        if (url == null || !url.startsWith("http")) { call.reject("URL tidak valid"); return; }
        new Thread(new Runnable() {
            @Override public void run() { doDownload(call, url, name, mime, rid); }
        }).start();
    }

    private void doDownload(PluginCall call, String url, String name, String mime, String rid) {
        HttpURLConnection c = null;
        Sess s = null;
        try {
            c = (HttpURLConnection) new URL(url).openConnection();
            c.setInstanceFollowRedirects(true);
            c.setConnectTimeout(20000);
            c.setReadTimeout(60000);
            c.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36");
            c.setRequestProperty("Accept", "*/*");
            String host = new URL(url).getHost().toLowerCase(Locale.ROOT);
            if (host.contains("tiktok") || host.contains("byte")) c.setRequestProperty("Referer", "https://www.tiktok.com/");
            else if (host.contains("instagram") || host.contains("fbcdn")) c.setRequestProperty("Referer", "https://www.instagram.com/");
            int code = c.getResponseCode();
            String ct = c.getContentType() == null ? "" : c.getContentType().toLowerCase(Locale.ROOT);
            long clen = c.getContentLengthLong();
            if (code >= 400 || ((ct.startsWith("text/") || ct.contains("json")) && (clen < 0 || clen < 4096))) {
                String msg = "";
                try {
                    InputStream es = code >= 400 ? c.getErrorStream() : c.getInputStream();
                    if (es != null) {
                        ByteArrayOutputStream bo = new ByteArrayOutputStream();
                        byte[] t = new byte[1024];
                        int n = es.read(t);
                        if (n > 0) bo.write(t, 0, n);
                        msg = bo.toString("UTF-8");
                        es.close();
                    }
                } catch (Exception ignored) {}
                String low = msg.toLowerCase(Locale.ROOT);
                if (low.contains("exceeds") || low.contains("signed limit") || low.contains("too large")) call.reject("LIMIT: " + msg);
                else call.reject("Server menolak (HTTP " + code + ") " + msg);
                return;
            }
            final long total = c.getContentLengthLong();
            s = makeSess(name, mime);
            InputStream in = c.getInputStream();
            byte[] buf = new byte[64 * 1024];
            long done = 0, last = 0;
            int n;
            while ((n = in.read(buf)) > 0) {
                s.os.write(buf, 0, n);
                done += n;
                long now = System.currentTimeMillis();
                if (now - last > 300) {
                    last = now;
                    JSObject p = new JSObject();
                    p.put("rid", rid);
                    p.put("done", done);
                    p.put("total", total);
                    notifyListeners("progress", p);
                }
            }
            in.close();
            if (done < 1024) { discard(s); s = null; call.reject("File kosong atau ditolak server"); return; }
            finish(s);
            JSObject o = new JSObject();
            o.put("where", s.where);
            call.resolve(o);
        } catch (Exception e) {
            if (s != null) discard(s);
            call.reject(e.getMessage() == null ? "Gagal mengunduh" : e.getMessage());
        } finally {
            if (c != null) c.disconnect();
        }
    }

    private static String safe(String n) {
        n = n == null ? "file" : n.replaceAll("[\\\\/:*?\"<>|]", "_").trim();
        return n.isEmpty() ? "file" : n;
    }
}
