package com.skivolt.launcher;

import android.app.Activity;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.SurfaceHolder;
import android.view.SurfaceView;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;

/**
 * Full-screen landscape SurfaceView host with touch controls.
 * Passes real classpath, JVM flags, game args, and renderer directly to
 * SkivoltRuntimeBridge.nativeLaunchJvm() inside libskivolt_runtime.so.
 */
public class GameActivity extends Activity implements SurfaceHolder.Callback {

    public static final String EXTRA_VERSION = "version";
    public static final String EXTRA_GAME_DIR = "game_dir";
    public static final String EXTRA_RUNTIME_DIR = "runtime_dir";
    public static final String EXTRA_NATIVE_DIR = "native_dir";
    public static final String EXTRA_RENDERER = "renderer";
    public static final String EXTRA_MAIN_CLASS = "main_class";
    public static final String EXTRA_JVM_ARGS = "jvm_args";
    public static final String EXTRA_GAME_ARGS = "game_args";

    private TextView overlayStatus;
    private float lastTouchX;
    private float lastTouchY;
    private boolean runtimeStarted = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        hideSystemUi();

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#0d1117"));

        SurfaceView surface = new SurfaceView(this);
        surface.getHolder().addCallback(this);
        surface.setOnTouchListener((v, event) -> handleLookTouch(event));
        root.addView(surface, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
        ));

        overlayStatus = new TextView(this);
        overlayStatus.setTextColor(Color.parseColor("#e6edf3"));
        overlayStatus.setTextSize(13f);
        overlayStatus.setPadding(dp(14), dp(8), dp(14), dp(8));
        overlayStatus.setBackgroundColor(Color.parseColor("#aa0d1117"));
        FrameLayout.LayoutParams statusParams = new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.WRAP_CONTENT,
                FrameLayout.LayoutParams.WRAP_CONTENT,
                Gravity.TOP | Gravity.CENTER_HORIZONTAL
        );
        statusParams.topMargin = dp(12);
        root.addView(overlayStatus, statusParams);

        Button escBtn = controlButton("ESC", KeyEvent.KEYCODE_ESCAPE);
        FrameLayout.LayoutParams escParams = new FrameLayout.LayoutParams(dp(64), dp(42), Gravity.TOP | Gravity.START);
        escParams.setMargins(dp(14), dp(12), 0, 0);
        root.addView(escBtn, escParams);

        // Bottom-left D-pad (W/A/S/D)
        LinearLayout dpad = new LinearLayout(this);
        dpad.setOrientation(LinearLayout.VERTICAL);
        dpad.setGravity(Gravity.CENTER_HORIZONTAL);
        dpad.addView(controlButton("W", KeyEvent.KEYCODE_W), sizeParams(dp(56), dp(50), dp(2)));
        LinearLayout midRow = new LinearLayout(this);
        midRow.setOrientation(LinearLayout.HORIZONTAL);
        midRow.addView(controlButton("A", KeyEvent.KEYCODE_A), sizeParams(dp(56), dp(50), dp(2)));
        midRow.addView(controlButton("S", KeyEvent.KEYCODE_S), sizeParams(dp(56), dp(50), dp(2)));
        midRow.addView(controlButton("D", KeyEvent.KEYCODE_D), sizeParams(dp(56), dp(50), dp(2)));
        dpad.addView(midRow);
        FrameLayout.LayoutParams dpadParams = new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.WRAP_CONTENT,
                FrameLayout.LayoutParams.WRAP_CONTENT,
                Gravity.BOTTOM | Gravity.START
        );
        dpadParams.setMargins(dp(16), 0, 0, dp(16));
        root.addView(dpad, dpadParams);

        // Bottom-right actions (ATK/USE + E/SHF/JMP)
        LinearLayout actions = new LinearLayout(this);
        actions.setOrientation(LinearLayout.VERTICAL);
        actions.setGravity(Gravity.END);
        LinearLayout mouseRow = new LinearLayout(this);
        mouseRow.setOrientation(LinearLayout.HORIZONTAL);
        mouseRow.addView(mouseButton("ATK", 0), sizeParams(dp(64), dp(48), dp(3)));
        mouseRow.addView(mouseButton("USE", 1), sizeParams(dp(64), dp(48), dp(3)));
        actions.addView(mouseRow);
        LinearLayout keyRow = new LinearLayout(this);
        keyRow.setOrientation(LinearLayout.HORIZONTAL);
        keyRow.addView(controlButton("E", KeyEvent.KEYCODE_E), sizeParams(dp(50), dp(48), dp(3)));
        keyRow.addView(controlButton("SHF", KeyEvent.KEYCODE_SHIFT_LEFT), sizeParams(dp(56), dp(48), dp(3)));
        keyRow.addView(controlButton("JMP", KeyEvent.KEYCODE_SPACE), sizeParams(dp(60), dp(48), dp(3)));
        actions.addView(keyRow);
        FrameLayout.LayoutParams actParams = new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.WRAP_CONTENT,
                FrameLayout.LayoutParams.WRAP_CONTENT,
                Gravity.BOTTOM | Gravity.END
        );
        actParams.setMargins(0, 0, dp(16), dp(16));
        root.addView(actions, actParams);

        setContentView(root);
    }

    @Override
    public void surfaceCreated(SurfaceHolder holder) {
        if (!SkivoltRuntimeBridge.isLoaded()) {
            overlayStatus.setText(
                    "Native bridge missing — rebuild with NDK/CMake and bundle libjvm.so, "
                    + "libgl4es.so, and liblwjgl.so in jniLibs/arm64-v8a/."
            );
            return;
        }
        SkivoltRuntimeBridge.nativeSetSurface(holder.getSurface());
        if (!runtimeStarted) {
            runtimeStarted = true;
            String version = getIntent().getStringExtra(EXTRA_VERSION);
            String gameDir = getIntent().getStringExtra(EXTRA_GAME_DIR);
            String runtimeDir = getIntent().getStringExtra(EXTRA_RUNTIME_DIR);
            String nativeDir = getIntent().getStringExtra(EXTRA_NATIVE_DIR);
            String renderer = getIntent().getStringExtra(EXTRA_RENDERER);
            String mainClass = getIntent().getStringExtra(EXTRA_MAIN_CLASS);
            String[] jvmArgs = getIntent().getStringArrayExtra(EXTRA_JVM_ARGS);
            String[] gameArgs = getIntent().getStringArrayExtra(EXTRA_GAME_ARGS);

            overlayStatus.setText("Starting embedded JVM (" + renderer + ") for " + version + "...");
            new Thread(() -> {
                int code = SkivoltRuntimeBridge.nativeLaunchJvm(
                        runtimeDir == null ? "" : runtimeDir,
                        nativeDir == null ? "" : nativeDir,
                        gameDir == null ? "" : gameDir,
                        renderer == null ? "gl4es" : renderer,
                        mainClass == null ? "net.minecraft.client.main.Main" : mainClass,
                        jvmArgs == null ? new String[0] : jvmArgs,
                        gameArgs == null ? new String[0] : gameArgs
                );
                runOnUiThread(() -> overlayStatus.setText(explainExitCode(code)));
            }).start();
        }
    }

    private String explainExitCode(int code) {
        switch (code) {
            case 0: return "Minecraft exited cleanly (code 0)";
            case -1: return "libjvm.so not found — import runtime .zip or place it in jniLibs/arm64-v8a/";
            case -2: return "JNI_CreateJavaVM symbol missing in libjvm.so";
            case -3: return "EGL surface initialization failed on this GPU";
            case -4: return "JNI_CreateJavaVM failed — verify JVM flags & ARM64 runtime version";
            case -5: return "Main class not found — run Install Version to fetch all libraries";
            default: return "Runtime exited (code " + code + ")";
        }
    }

    @Override
    public void surfaceChanged(SurfaceHolder holder, int format, int width, int height) {
        if (SkivoltRuntimeBridge.isLoaded()) {
            SkivoltRuntimeBridge.nativeResizeSurface(width, height);
        }
    }

    @Override
    public void surfaceDestroyed(SurfaceHolder holder) {
        if (SkivoltRuntimeBridge.isLoaded()) {
            SkivoltRuntimeBridge.nativeSetSurface(null);
        }
    }

    private boolean handleLookTouch(MotionEvent event) {
        if (!SkivoltRuntimeBridge.isLoaded()) return true;
        switch (event.getActionMasked()) {
            case MotionEvent.ACTION_DOWN:
                lastTouchX = event.getX();
                lastTouchY = event.getY();
                break;
            case MotionEvent.ACTION_MOVE:
                float dx = event.getX() - lastTouchX;
                float dy = event.getY() - lastTouchY;
                lastTouchX = event.getX();
                lastTouchY = event.getY();
                SkivoltRuntimeBridge.nativeSendCursor(dx, dy);
                break;
        }
        return true;
    }

    private Button controlButton(String label, int keyCode) {
        Button b = styledOverlayButton(label);
        b.setOnTouchListener((v, e) -> {
            if (e.getActionMasked() == MotionEvent.ACTION_DOWN) {
                SkivoltRuntimeBridge.safeSendKey(keyCode, true);
                v.setAlpha(0.95f);
            } else if (e.getActionMasked() == MotionEvent.ACTION_UP
                    || e.getActionMasked() == MotionEvent.ACTION_CANCEL) {
                SkivoltRuntimeBridge.safeSendKey(keyCode, false);
                v.setAlpha(0.75f);
            }
            return true;
        });
        return b;
    }

    private Button mouseButton(String label, int buttonId) {
        Button b = styledOverlayButton(label);
        b.setOnTouchListener((v, e) -> {
            if (e.getActionMasked() == MotionEvent.ACTION_DOWN) {
                SkivoltRuntimeBridge.safeSendMouse(buttonId, true);
                v.setAlpha(0.95f);
            } else if (e.getActionMasked() == MotionEvent.ACTION_UP
                    || e.getActionMasked() == MotionEvent.ACTION_CANCEL) {
                SkivoltRuntimeBridge.safeSendMouse(buttonId, false);
                v.setAlpha(0.75f);
            }
            return true;
        });
        return b;
    }

    private Button styledOverlayButton(String label) {
        Button b = new Button(this);
        b.setText(label);
        b.setAllCaps(false);
        b.setTextSize(12f);
        b.setTextColor(Color.parseColor("#e6edf3"));
        b.setAlpha(0.75f);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.parseColor("#aa131922"));
        bg.setCornerRadius(dp(10));
        bg.setStroke(dp(1), Color.parseColor("#475569"));
        b.setBackground(bg);
        return b;
    }

    private LinearLayout.LayoutParams sizeParams(int w, int h, int margin) {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(w, h);
        p.setMargins(margin, margin, margin, margin);
        return p;
    }

    private void hideSystemUi() {
        View decor = getWindow().getDecorView();
        decor.setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
        );
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }
}