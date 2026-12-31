package io.github.alainegho.fission;

import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeActivity;

/**
 * Back presses are offered to the WebView first ({@code window.__robomindBack}).
 * Returning true keeps the player in the game (pause, menus, exit confirm).
 * Returning false finishes the activity. Exit from the confirm dialog calls {@link NativeBridge#exitApp()}.
 */
public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        Bridge bridge = getBridge();
        WebView webView = bridge != null ? bridge.getWebView() : null;
        if (webView != null) {
            webView.addJavascriptInterface(new NativeBridge(), "RoboMindNative");
        }

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                Bridge b = getBridge();
                WebView wv = b != null ? b.getWebView() : null;
                if (wv == null) {
                    setEnabled(false);
                    getOnBackPressedDispatcher().onBackPressed();
                    setEnabled(true);
                    return;
                }
                wv.evaluateJavascript(
                    "(function(){try{var r=window.__robomindBack&&window.__robomindBack();return r?true:false;}catch(e){return false;}})()",
                    value -> {
                        boolean handled = value != null && (
                            "true".equals(value) || "\"true\"".equals(value)
                        );
                        if (!handled) {
                            runOnUiThread(() -> {
                                setEnabled(false);
                                getOnBackPressedDispatcher().onBackPressed();
                                setEnabled(true);
                            });
                        }
                    }
                );
            }
        });
    }

    private class NativeBridge {
        @JavascriptInterface
        public void exitApp() {
            runOnUiThread(() -> finishAffinity());
        }
    }
}
