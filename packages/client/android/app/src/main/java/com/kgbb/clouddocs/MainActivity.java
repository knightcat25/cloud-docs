package com.kgbb.clouddocs;

import android.os.Bundle;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getBridge().getWebView().post(() -> {
            WebView wv = getBridge().getWebView();
            wv.addJavascriptInterface(new SaveBridge(this, wv), "NativeSave");
            wv.setDownloadListener(new DownloadHandler(this));
        });
    }
}
