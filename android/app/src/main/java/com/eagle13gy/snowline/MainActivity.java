package com.eagle13gy.snowline;

import android.os.Bundle;
import androidx.activity.OnBackPressedCallback;
import androidx.appcompat.app.AlertDialog;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private boolean checkingBack;
    private AlertDialog exitDialog;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (getBridge() == null) return;

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (checkingBack || (exitDialog != null && exitDialog.isShowing())) return;
                checkingBack = true;
                // Only a ready dashboard at its root can explicitly request exit.
                getBridge().getWebView().evaluateJavascript("window.snowlineBack?.()", result -> {
                    checkingBack = false;
                    if ("false".equals(result) && !isFinishing() && !isDestroyed()) {
                        confirmExit();
                    }
                });
            }
        });
    }

    private void confirmExit() {
        exitDialog = new AlertDialog.Builder(this)
            .setTitle(R.string.confirm_exit)
            .setNegativeButton(android.R.string.cancel, null)
            .setPositiveButton(R.string.exit_app, (dialog, which) -> finish())
            .show();
    }
}
