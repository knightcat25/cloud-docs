package com.kgbb.clouddocs;

import android.app.DownloadManager;
import android.content.Context;
import android.net.Uri;
import android.os.Environment;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import java.io.File;
import java.io.FileOutputStream;

public class SaveBridge {
    private Context ctx;
    private WebView wv;
    public SaveBridge(Context c, WebView w) { this.ctx = c; this.wv = w; }
    
    @JavascriptInterface
    public void saveFile(String base64data, String fileName) {
        try {
            byte[] bytes = Base64.decode(base64data, Base64.DEFAULT);
            File dir = ctx.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
            File file = new File(dir, fileName);
            FileOutputStream fos = new FileOutputStream(file);
            fos.write(bytes);
            fos.close();
            
            DownloadManager dm = (DownloadManager) ctx.getSystemService(Context.DOWNLOAD_SERVICE);
            dm.addCompletedDownload(fileName, fileName, true, "text/plain", file.getAbsolutePath(), file.length(), true);
            
            wv.post(() -> wv.loadUrl("javascript:alert('已保存到下载目录: " + fileName + "')"));
        } catch (Exception e) {
            wv.post(() -> wv.loadUrl("javascript:alert('保存失败: " + e.getMessage() + "')"));
        }
    }
}
