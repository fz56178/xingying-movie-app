package com.xingying.movie;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebResourceRequest;
import android.content.Intent;
import android.net.Uri;
import android.view.KeyEvent;
import android.webkit.ValueCallback;
import android.webkit.JavascriptInterface;
import android.media.AudioManager;
import android.view.WindowManager;
import android.content.pm.ActivityInfo;

public class MainActivity extends Activity {
    private WebView webView;
    private AudioManager audio;
    private float savedBrightness = -1f;

    public class PlayerBridge {
        @JavascriptInterface public void setBrightness(float value) {
            runOnUiThread(() -> {
                WindowManager.LayoutParams lp = getWindow().getAttributes();
                lp.screenBrightness = Math.max(0.03f, Math.min(1f, value));
                getWindow().setAttributes(lp);
            });
        }
        @JavascriptInterface public float getBrightness() {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            if (lp.screenBrightness >= 0f) return lp.screenBrightness;
            return 0.5f;
        }
        @JavascriptInterface public void setVolume(float value) {
            if (audio == null) return;
            int max = audio.getStreamMaxVolume(AudioManager.STREAM_MUSIC);
            int level = Math.round(Math.max(0f, Math.min(1f, value)) * max);
            audio.setStreamVolume(AudioManager.STREAM_MUSIC, level, 0);
        }
        @JavascriptInterface public float getVolume() {
            if (audio == null) return 0.5f;
            int max = audio.getStreamMaxVolume(AudioManager.STREAM_MUSIC);
            return max == 0 ? 0.5f : (float) audio.getStreamVolume(AudioManager.STREAM_MUSIC) / max;
        }
        @JavascriptInterface public void setLandscape(boolean landscape) {
            runOnUiThread(() -> setRequestedOrientation(landscape
                ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
                : ActivityInfo.SCREEN_ORIENTATION_SENSOR_PORTRAIT));
        }
    }

    @Override public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        audio = (AudioManager) getSystemService(AUDIO_SERVICE);
        webView = new WebView(this);
        setContentView(webView);
        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        webView.addJavascriptInterface(new PlayerBridge(), "XingYingBridge");
        webView.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if ("file".equals(uri.getScheme())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); } catch (Exception ignored) { }
                return true;
            }
        });
        webView.setWebChromeClient(new WebChromeClient());
        webView.loadUrl("file:///android_asset/index.html");
    }
    @Override public void onBackPressed() {
        if (webView != null) {
            webView.evaluateJavascript("(function(){var p=document.getElementById('playerLayer'),d=document.getElementById('detailLayer'),s=document.getElementById('settingsLayer');if(p&&!p.hidden){document.getElementById('closePlayer').click();return 'closed';}if(d&&!d.hidden){document.getElementById('detailBack').click();return 'closed';}if(s&&!s.hidden){document.getElementById('settingsBack').click();return 'closed';}return 'none';})()", new ValueCallback<String>() {
                @Override public void onReceiveValue(String value) { if ("\"none\"".equals(value)) finish(); }
            });
        } else super.onBackPressed();
    }
    @Override protected void onDestroy() {
        if (webView != null) { webView.destroy(); webView = null; }
        super.onDestroy();
    }
}