#!/usr/bin/env python3
"""安卓沉浸全屏：给 Capacitor 生成的 MainActivity 注入隐藏系统栏代码。"""
import pathlib, re
candidates = list(pathlib.Path("android/app/src/main/java").rglob("MainActivity.java"))
assert candidates, "MainActivity.java not found"
f = candidates[0]
src = f.read_text()
pkg = re.search(r"package\s+[\w.]+;", src).group(0)
f.write_text(f"""{pkg}

import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.webkit.JavascriptInterface;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {{
    @Override
    public void onCreate(Bundle savedInstanceState) {{
        super.onCreate(savedInstanceState);
        // edge-to-edge 铺满刘海屏，消除左白边
        if (android.os.Build.VERSION.SDK_INT >= 30) {{
            getWindow().setDecorFitsSystemWindows(false);
        }}
        if (android.os.Build.VERSION.SDK_INT >= 28) {{
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode =
                WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(lp);
        }}
        hideSystemBars();
        // 应用标记：UA 追加 ModuWorldApp/android，游戏据此在 app 内隐藏下载按键
        try {{
            android.webkit.WebView webView = getBridge().getWebView();
            String ua = webView.getSettings().getUserAgentString();
            if (!ua.contains("ModuWorldApp")) {{
                webView.getSettings().setUserAgentString(ua + " ModuWorldApp/android");
            }}
        }} catch (Exception e) {{ /* 标记失败不挡游戏 */ }}
        // 真退出桥：window.__MODU_EXIT__() 回桌面并退出任务
        try {{
            android.webkit.WebView webView = getBridge().getWebView();
            webView.addJavascriptInterface(new Object() {{
                @JavascriptInterface
                public void exit() {{
                    runOnUiThread(() -> {{
                        moveTaskToBack(true);
                        finishAndRemoveTask();
                    }});
                }}
            }}, "__MODU_EXIT_BRIDGE__");
            // 远程页加载后注入函数（幂等，轮询补注入防页面刷新丢失）
            Handler handler = new Handler(Looper.getMainLooper());
            Runnable inject = new Runnable() {{
                @Override public void run() {{
                    try {{
                        webView.evaluateJavascript(
                            "window.__MODU_EXIT__=function(){{window.__MODU_EXIT_BRIDGE__.exit();}};", null);
                    }} catch (Exception e) {{ /* 注入失败下轮重试 */ }}
                    handler.postDelayed(this, 2000);
                }}
            }};
            handler.postDelayed(inject, 1000);
        }} catch (Exception e) {{ /* 退出桥失败不挡游戏 */ }}
    }}

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {{
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemBars();
    }}

    private void hideSystemBars() {{
        if (android.os.Build.VERSION.SDK_INT >= 30) {{
            WindowInsetsController controller = getWindow().getInsetsController();
            if (controller != null) {{
                controller.hide(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                controller.setSystemBarsBehavior(
                    WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }}
        }} else {{
            getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }}
    }}
}}
""")
print("patched", f)
