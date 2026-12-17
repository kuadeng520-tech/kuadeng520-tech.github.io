#!/usr/bin/env python3
"""安卓沉浸全屏 + 全量包本地资源拦截：给 Capacitor 生成的 MainActivity 注入代码。

全量包：构建时把资产 bundle 放进 www/bundle（cap sync 后在 assets/public/bundle），
游戏资产请求按带内容哈希的 basename 拦截、本地直供，首次启动不下大包；
新版换内容的文件名变化、不在清单内，走网络只下变化部分。
拦截方式：包装 Capacitor 原 WebViewClient（全部方法委托原 client，
只在 shouldInterceptRequest 原 client 返回 null 时查 bundle），不破坏桥。
getWebViewClient 需 API 26+，更低版本自动跳过拦截、全部走网络（旧行为）。
"""
import pathlib, re
candidates = list(pathlib.Path("android/app/src/main/java").rglob("MainActivity.java"))
assert candidates, "MainActivity.java not found"
f = candidates[0]
src = f.read_text()
pkg = re.search(r"package\s+[\w.]+;", src).group(0)

JAVA = r'''__PKG__

import android.graphics.Bitmap;
import android.net.http.SslError;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.ClientCertRequest;
import android.webkit.HttpAuthHandler;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.SafeBrowsingResponse;
import android.webkit.SslErrorHandler;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import com.getcapacitor.BridgeActivity;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Iterator;
import java.util.Map;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {
    // bundle 清单：basename -> assets/public/bundle/assets 下相对路径
    private final Map<String, String> bundleFiles = new HashMap<>();

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // edge-to-edge 铺满刘海屏，消除左白边
        if (android.os.Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
        }
        if (android.os.Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode =
                WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(lp);
        }
        hideSystemBars();
        loadBundleManifest();
        // 应用标记：UA 追加 ModuWorldApp/android，游戏据此在 app 内隐藏下载按键
        try {
            android.webkit.WebView webView = getBridge().getWebView();
            String ua = webView.getSettings().getUserAgentString();
            if (!ua.contains("ModuWorldApp")) {
                webView.getSettings().setUserAgentString(ua + " ModuWorldApp/android");
            }
            installBundleIntercept(webView);
        } catch (Exception e) { /* 标记/拦截失败不挡游戏，资产走网络 */ }
        // 真退出桥：window.__MODU_EXIT__() 回桌面并退出任务
        try {
            android.webkit.WebView webView = getBridge().getWebView();
            webView.addJavascriptInterface(new Object() {
                @JavascriptInterface
                public void exit() {
                    runOnUiThread(() -> {
                        moveTaskToBack(true);
                        finishAndRemoveTask();
                    });
                }
            }, "__MODU_EXIT_BRIDGE__");
            // 远程页加载后注入函数（幂等，轮询补注入防页面刷新丢失）
            Handler handler = new Handler(Looper.getMainLooper());
            Runnable inject = new Runnable() {
                @Override public void run() {
                    try {
                        webView.evaluateJavascript(
                            "window.__MODU_EXIT__=function(){window.__MODU_EXIT_BRIDGE__.exit();};", null);
                    } catch (Exception e) { /* 注入失败下轮重试 */ }
                    handler.postDelayed(this, 2000);
                }
            };
            handler.postDelayed(inject, 1000);
        } catch (Exception e) { /* 退出桥失败不挡游戏 */ }
    }

    private void loadBundleManifest() {
        try (InputStream in = getAssets().open("public/bundle/bundle-manifest.json")) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            JSONObject files = new JSONObject(out.toString("UTF-8")).optJSONObject("files");
            if (files == null) return;
            Iterator<String> keys = files.keys();
            while (keys.hasNext()) {
                String k = keys.next();
                bundleFiles.put(k, files.getString(k));
            }
        } catch (Exception e) { bundleFiles.clear(); }
    }

    private String mimeFor(String name) {
        String n = name.toLowerCase();
        if (n.endsWith(".glb")) return "model/gltf-binary";
        if (n.endsWith(".gltf")) return "model/gltf+json";
        if (n.endsWith(".ktx2")) return "image/ktx2";
        if (n.endsWith(".png")) return "image/png";
        if (n.endsWith(".jpg") || n.endsWith(".jpeg")) return "image/jpeg";
        if (n.endsWith(".webp")) return "image/webp";
        if (n.endsWith(".svg")) return "image/svg+xml";
        if (n.endsWith(".mp3")) return "audio/mpeg";
        if (n.endsWith(".ogg")) return "audio/ogg";
        if (n.endsWith(".wav")) return "audio/wav";
        if (n.endsWith(".m4a")) return "audio/mp4";
        if (n.endsWith(".mp4")) return "video/mp4";
        if (n.endsWith(".webm")) return "video/webm";
        if (n.endsWith(".json")) return "application/json";
        if (n.endsWith(".wasm")) return "application/wasm";
        if (n.endsWith(".js") || n.endsWith(".mjs")) return "text/javascript";
        if (n.endsWith(".css")) return "text/css";
        return "application/octet-stream";
    }

    private void installBundleIntercept(WebView webView) {
        if (android.os.Build.VERSION.SDK_INT < 26 || bundleFiles.isEmpty()) return;
        final WebViewClient orig = webView.getWebViewClient();
        if (orig == null) return;
        webView.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req) {
                WebResourceResponse r = orig.shouldInterceptRequest(v, req);
                if (r != null) return r; // Capacitor 本地服务等原逻辑优先
                try {
                    if (!"GET".equals(req.getMethod())) return null;
                    String base = req.getUrl().getLastPathSegment();
                    String rel = base == null ? null : bundleFiles.get(base);
                    if (rel == null) return null; // 不在包内：走网络，只下变化
                    InputStream in = getAssets().open("public/bundle/assets/" + rel);
                    Map<String, String> headers = new HashMap<>();
                    headers.put("Access-Control-Allow-Origin", "*");
                    headers.put("Cache-Control", "public, max-age=31536000, immutable");
                    return new WebResourceResponse(mimeFor(base), null, 200, "OK", headers, in);
                } catch (Exception e) { return null; }
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) { return orig.shouldOverrideUrlLoading(v, req); }
            @SuppressWarnings("deprecation")
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) { return orig.shouldOverrideUrlLoading(v, url); }
            @Override public void onPageStarted(WebView v, String url, Bitmap favicon) { orig.onPageStarted(v, url, favicon); }
            @Override public void onPageFinished(WebView v, String url) { orig.onPageFinished(v, url); }
            @Override public void onPageCommitVisible(WebView v, String url) { orig.onPageCommitVisible(v, url); }
            @Override public void onLoadResource(WebView v, String url) { orig.onLoadResource(v, url); }
            @Override public void doUpdateVisitedHistory(WebView v, String url, boolean isReload) { orig.doUpdateVisitedHistory(v, url, isReload); }
            @Override public void onReceivedError(WebView v, WebResourceRequest req, WebResourceError err) { orig.onReceivedError(v, req, err); }
            @SuppressWarnings("deprecation")
            @Override public void onReceivedError(WebView v, int code, String desc, String url) { orig.onReceivedError(v, code, desc, url); }
            @Override public void onReceivedHttpError(WebView v, WebResourceRequest req, WebResourceResponse resp) { orig.onReceivedHttpError(v, req, resp); }
            @Override public void onReceivedSslError(WebView v, SslErrorHandler h, SslError err) { orig.onReceivedSslError(v, h, err); }
            @Override public void onReceivedClientCertRequest(WebView v, ClientCertRequest req) { orig.onReceivedClientCertRequest(v, req); }
            @Override public void onReceivedHttpAuthRequest(WebView v, HttpAuthHandler h, String host, String realm) { orig.onReceivedHttpAuthRequest(v, h, host, realm); }
            @Override public void onReceivedLoginRequest(WebView v, String realm, String account, String args) { orig.onReceivedLoginRequest(v, realm, account, args); }
            @Override public void onFormResubmission(WebView v, android.os.Message dontResend, android.os.Message resend) { orig.onFormResubmission(v, dontResend, resend); }
            @Override public void onScaleChanged(WebView v, float oldScale, float newScale) { orig.onScaleChanged(v, oldScale, newScale); }
            @Override public boolean shouldOverrideKeyEvent(WebView v, KeyEvent event) { return orig.shouldOverrideKeyEvent(v, event); }
            @Override public void onUnhandledKeyEvent(WebView v, KeyEvent event) { orig.onUnhandledKeyEvent(v, event); }
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail detail) { return orig.onRenderProcessGone(v, detail); }
            @Override public void onSafeBrowsingHit(WebView v, WebResourceRequest req, int threatType, SafeBrowsingResponse callback) { orig.onSafeBrowsingHit(v, req, threatType, callback); }
        });
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemBars();
    }

    private void hideSystemBars() {
        if (android.os.Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController controller = getWindow().getInsetsController();
            if (controller != null) {
                controller.hide(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                controller.setSystemBarsBehavior(
                    WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }
}
'''
f.write_text(JAVA.replace("__PKG__", pkg))
print("patched", f)
