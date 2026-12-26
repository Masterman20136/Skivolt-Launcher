export interface PythonLauncherConfig {
  versionId: string;
  ramGb: number;
  resolution: '1280x720' | '1920x1080' | '2560x1440' | 'fullscreen';
  gameDir: string;
}

function pyString(value: string): string {
  // JSON.stringify safely escapes backslashes, quotes, and control chars for Python double-quoted literals
  return JSON.stringify(value);
}

export function sanitizeVersionId(raw: string): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9._-]/g, '');
  return cleaned || '1.21.4';
}

export function parseResolution(resolution: PythonLauncherConfig['resolution']): {
  width: number;
  height: number;
  fullscreen: boolean;
} {
  if (resolution === 'fullscreen') {
    return { width: 1280, height: 720, fullscreen: true };
  }
  const [w, h] = resolution.split('x').map((n) => Number(n));
  if (Number.isFinite(w) && Number.isFinite(h) && w >= 640 && h >= 480) {
    return { width: w, height: h, fullscreen: false };
  }
  return { width: 1280, height: 720, fullscreen: false };
}

/**
 * Generates a legitimate desktop Python launcher script using minecraft-launcher-lib
 * with official Microsoft OAuth authentication (no cracked/pirated offline bypass).
 */
export function generatePythonLauncherScript(config: PythonLauncherConfig): string {
  const versionId = sanitizeVersionId(config.versionId);
  const ramGb = Math.max(2, Math.min(16, Math.round(config.ramGb || 4)));
  const res = parseResolution(config.resolution);
  const customDir = config.gameDir.trim();

  const dirLine = customDir
    ? `minecraft_directory = ${pyString(customDir)}`
    : 'minecraft_directory = minecraft_launcher_lib.utils.get_minecraft_directory()';

  return `"""
Skivolt Desktop Launcher (Python)
Built with minecraft-launcher-lib (https://pypi.org/project/minecraft-launcher-lib/)

Setup:
  1) Install Python 3.10+ and Java 21 (for Minecraft 1.20.5+)
  2) pip install minecraft-launcher-lib
  3) Set your Azure app credentials as environment variables:
       MC_CLIENT_ID="your-azure-app-client-id"
       MC_REDIRECT_URI="https://localhost/callback"
  4) Run: python skivolt_launcher.py
"""

import os
import subprocess
import sys
import webbrowser
import minecraft_launcher_lib

TARGET_VERSION = ${pyString(versionId)}
RAM_GB = ${ramGb}
FULLSCREEN = ${res.fullscreen ? 'True' : 'False'}
RESOLUTION_WIDTH = "${res.width}"
RESOLUTION_HEIGHT = "${res.height}"

CLIENT_ID = os.environ.get("MC_CLIENT_ID", "").strip()
REDIRECT_URI = os.environ.get("MC_REDIRECT_URI", "https://localhost/callback").strip()


def sign_in_microsoft() -> dict:
    if not CLIENT_ID:
        print("Missing MC_CLIENT_ID environment variable.")
        print("Register a Microsoft/Azure app for official Minecraft login and set MC_CLIENT_ID.")
        sys.exit(1)

    login_url, state, code_verifier = minecraft_launcher_lib.microsoft_account.get_secure_login_data(
        CLIENT_ID, REDIRECT_URI
    )
    print("\\nOpen this URL to sign in with your licensed Microsoft account:\\n")
    print(login_url)
    webbrowser.open(login_url)

    redirect_response = input("\\nPaste the full redirected URL here: ").strip()
    auth_code = minecraft_launcher_lib.microsoft_account.parse_auth_code_url(redirect_response, state)
    if not auth_code:
        print("Could not read authorization code or state mismatch.")
        sys.exit(1)

    return minecraft_launcher_lib.microsoft_account.complete_login(
        CLIENT_ID, None, REDIRECT_URI, auth_code, code_verifier
    )


def on_status(status: str) -> None:
    print(f"[Skivolt] {status}")


def on_progress(current: int, max_value: int) -> None:
    if max_value > 0:
        pct = int((current / max_value) * 100)
        print(f"[Skivolt] Progress: {pct}%", end="\\r", flush=True)


def main() -> None:
    ${dirLine}
    print(f"Skivolt Desktop Launcher -> Minecraft {TARGET_VERSION}")
    print(f"Game directory: {minecraft_directory}")

    login_data = sign_in_microsoft()

    print(f"\\nChecking / installing Minecraft {TARGET_VERSION}...")
    minecraft_launcher_lib.install.install_minecraft_version(
        version=TARGET_VERSION,
        minecraft_directory=minecraft_directory,
        callback={"setStatus": on_status, "setProgress": on_progress},
    )

    options = {
        "username": login_data["name"],
        "uuid": login_data["id"],
        "token": login_data["access_token"],
        "jvmArguments": [f"-Xmx{RAM_GB}G", f"-Xms{max(1, RAM_GB // 2)}G"],
        "customResolution": not FULLSCREEN,
        "resolutionWidth": RESOLUTION_WIDTH,
        "resolutionHeight": RESOLUTION_HEIGHT,
    }

    command = minecraft_launcher_lib.command.get_minecraft_command(
        version=TARGET_VERSION,
        minecraft_directory=minecraft_directory,
        options=options,
    )
    if FULLSCREEN:
        command.append("--fullscreen")

    print("\\nLaunching Minecraft...")
    subprocess.run(command, check=False)


if __name__ == "__main__":
    main()
`;
}
