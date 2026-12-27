import { AdvancedScriptConfig, LauncherOptions, ModLoader, ModRecord } from '../types/launcher';

export const DEFAULT_OFFLINE_UUID = '00000000-0000-0000-0000-000000000000';

export const ORIGINAL_SKIVOLT_SCRIPT = `import os
import subprocess
import minecraft_launcher_lib

# Automatically get the default .minecraft directory
minecraft_directory = minecraft_launcher_lib.utils.get_minecraft_directory()

# Helper function to display only the IDs of installed versions
def get_installed_versions():
    installed = minecraft_launcher_lib.utils.get_installed_versions(minecraft_directory)
    for version in installed:
        print(version["id"])

def main():
    # Set the terminal window title on Windows
    if os.name == "nt":
        os.system("title Skivolt Launcher")

    # Basic options dictionary with Skivolt Launcher metadata
    options = {
        "username": "Player",
        "uuid": "00000000-0000-0000-0000-000000000000",
        "token": "",
        "launcherName": "Skivolt Launcher",
        "launcherVersion": "1.0"
    }

    # Fetch the latest release version ID by default
    selected_version = minecraft_launcher_lib.utils.get_latest_version()["release"]

    while True:
        # Clear the console screen
        os.system("cls" if os.name == "nt" else "clear")
        
        print("========================================")
        print("            SKIVOLT LAUNCHER            ")
        print("========================================")
        print(f"Current Username : {options['username']}")
        print(f"Selected Version : {selected_version}")
        print("----------------------------------------")
        print("0 - Select Name")
        print("1 - Select Installed Version")
        print("2 - Install a Version")
        print("3 - Launch Game")
        print("4 - Exit")

        choice = input("\\nChoose an option: ")

        # Switch cases for the menu interface
        match choice:
            case "0":
                options["username"] = input("Enter your username: ")

            case "1":
                print("\\nInstalled versions:")
                get_installed_versions()
                selected_version = input("\\nEnter version ID to select: ")

            case "2":
                all_versions = minecraft_launcher_lib.utils.get_version_list()
                print("\\nAvailable Release Versions:")
                for v in all_versions:
                    if v["type"] == "release":
                        print(v["id"])
                
                version_to_install = input("\\nCopy and paste the version name to install: ")
                print(f"Installing {version_to_install}... Please wait.")
                minecraft_launcher_lib.install.install_minecraft_version(version_to_install, minecraft_directory)
                selected_version = version_to_install

            case "3":
                print(f"Checking files and launching Minecraft via Skivolt Launcher...")
                minecraft_launcher_lib.install.install_minecraft_version(selected_version, minecraft_directory)
                minecraft_command = minecraft_launcher_lib.command.get_minecraft_command(
                    selected_version, minecraft_directory, options
                )
                subprocess.run(minecraft_command)
                break

            case "4":
                break

if __name__ == "__main__":
    main()`;

export function escapePythonString(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r/g, '')
    .replace(/\n/g, '\\n');
}

export function validateUsername(username: string): string | null {
  const trimmed = username.trim();
  if (!trimmed) {
    return 'Username is required.';
  }
  if (trimmed.length < 3 || trimmed.length > 16) {
    return 'Username must be between 3 and 16 characters.';
  }
  if (!/^[A-Za-z0-9_]+$/.test(trimmed)) {
    return 'Use only letters, numbers, and underscores.';
  }
  return null;
}

export function validateUuid(uuid: string): string | null {
  const trimmed = uuid.trim();
  if (!trimmed) {
    return 'UUID is required.';
  }
  if (!/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(trimmed)) {
    return 'Enter a valid UUID (8-4-4-4-12 hex format).';
  }
  return null;
}

export function generateUuidV4(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function generateSyncedScript(
  options: LauncherOptions,
  selectedVersion: string,
  config: AdvancedScriptConfig,
  modLoader: ModLoader = 'vanilla',
  mods: ModRecord[] = []
): string {
  const safeUser = escapePythonString(options.username.trim() || 'Player');
  const safeUuid = escapePythonString(options.uuid.trim() || DEFAULT_OFFLINE_UUID);
  const safeToken = escapePythonString(options.token);
  const safeLauncherName = escapePythonString(options.launcherName.trim() || 'Skivolt Launcher');
  const safeLauncherVersion = escapePythonString(options.launcherVersion.trim() || '1.0');
  const safeVersion = escapePythonString(selectedVersion.trim() || '1.21.4');
  const safeDir = escapePythonString(config.customDirectory.trim() || '.minecraft');

  const includeMods = Boolean(config.includeModsInScript);
  const enabledMods = mods.filter((m) => m.enabled);

  const importShutil = includeMods ? 'import shutil\n' : '';

  const dirLine = config.useCustomDirectory
    ? `minecraft_directory = os.path.expanduser("${safeDir}")`
    : `minecraft_directory = minecraft_launcher_lib.utils.get_minecraft_directory()`;

  const dirComment = config.useCustomDirectory
    ? `# Use configured custom Minecraft directory`
    : `# Automatically get the default .minecraft directory`;

  const modsSetupBlock = includeMods
    ? `\n# Mods directory and configured loadout
mods_directory = os.path.join(minecraft_directory, "mods")
MOD_LOADER = "${escapePythonString(modLoader)}"
CONFIGURED_MODS = [
${enabledMods.length > 0 ? enabledMods.map((m) => `    "${escapePythonString(m.filename)}",`).join('\n') : '    # Add .jar filenames here or copy them in via option 5'}
]

def ensure_mods_directory():
    os.makedirs(mods_directory, exist_ok=True)
    return mods_directory

def list_mods():
    ensure_mods_directory()
    jars = sorted(f for f in os.listdir(mods_directory) if f.lower().endswith(".jar"))
    if not jars:
        print("No .jar mods found in", mods_directory)
    else:
        for jar in jars:
            print(" -", jar)
    return jars

def add_mod_from_path(source_path):
    ensure_mods_directory()
    cleaned = source_path.strip().strip('"').strip("'")
    if not os.path.isfile(cleaned):
        print(f"File not found: {cleaned}")
        return
    if not cleaned.lower().endswith(".jar"):
        print("Only .jar mod files can be added to Minecraft.")
        return
    dest = os.path.join(mods_directory, os.path.basename(cleaned))
    shutil.copy2(cleaned, dest)
    print(f"Added {os.path.basename(cleaned)} to {mods_directory}")

def remove_mod(filename):
    ensure_mods_directory()
    target = os.path.join(mods_directory, os.path.basename(filename.strip()))
    if os.path.isfile(target) and target.lower().endswith(".jar"):
        os.remove(target)
        print(f"Removed {os.path.basename(target)}")
    else:
        print(f"Mod not found: {filename}")
`
    : '';

  const jvmLine = config.includeRamFlag
    ? `,\n        "jvmArguments": ["-Xmx${Math.max(1, Math.min(32, Math.round(config.ramGb)))}G", "-Xms1G"]`
    : '';

  const loaderInstallBlock = includeMods
    ? modLoader === 'fabric'
      ? `                print(f"Ensuring Fabric loader for {selected_version}...")\n                minecraft_launcher_lib.fabric.install_fabric(selected_version, minecraft_directory)\n`
      : modLoader === 'forge'
      ? `                forge_ver = minecraft_launcher_lib.forge.find_forge_version(selected_version)\n                if forge_ver:\n                    print(f"Installing Forge {forge_ver}...")\n                    minecraft_launcher_lib.forge.install_forge_version(forge_ver, minecraft_directory)\n`
      : modLoader === 'quilt'
      ? `                print(f"Ensuring Quilt loader for {selected_version}...")\n                minecraft_launcher_lib.quilt.install_quilt(selected_version, minecraft_directory)\n`
      : modLoader === 'neoforge'
      ? `                print(f"Note: Ensure NeoForge profile for {selected_version} is installed in {minecraft_directory}.")\n`
      : ''
    : '';

  const fallbackSnippet = config.autoFallbackInstalled
    ? `                installed_ids = [v["id"] for v in minecraft_launcher_lib.utils.get_installed_versions(minecraft_directory)]
                if selected_version not in installed_ids:
                    print(f"Version {selected_version} not installed yet; installing now...")\n`
    : '';

  const modsMenuHeaderLine = includeMods
    ? `\n        print(f"Mod Loader       : {MOD_LOADER} ({len(CONFIGURED_MODS)} configured)")`
    : '';

  const modsMenuOptionLine = includeMods
    ? `\n        print("5 - Manage Mods (add / list / remove .jar)")`
    : '';

  const modsMenuCaseBlock = includeMods
    ? `\n            case "5":
                print("\\nInstalled .jar mods in:", ensure_mods_directory())
                list_mods()
                if CONFIGURED_MODS:
                    print("\\nSkivolt configured mod list:")
                    for mod_file in CONFIGURED_MODS:
                        print(" -", mod_file)
                print("\\na - Add a local .jar mod")
                print("r - Remove a mod")
                print("Enter - Back to menu")
                mod_action = input("\\nChoose action: ").strip().lower()
                if mod_action == "a":
                    jar_path = input("Paste the full path to your .jar file: ")
                    if jar_path.strip():
                        add_mod_from_path(jar_path)
                elif mod_action == "r":
                    mod_name = input("Enter the .jar filename to remove: ")
                    if mod_name.strip():
                        remove_mod(mod_name)
                input("\\nPress Enter to return to menu...")\n`
    : '';

  const titleSafe = escapePythonString(options.launcherName.trim() || 'Skivolt Launcher');

  return `import os
${importShutil}import subprocess
import minecraft_launcher_lib

${dirComment}
${dirLine}

# Helper function to display only the IDs of installed versions
def get_installed_versions():
    installed = minecraft_launcher_lib.utils.get_installed_versions(minecraft_directory)
    for version in installed:
        print(version["id"])
${modsSetupBlock}
def main():
    # Set the terminal window title on Windows
    if os.name == "nt":
        os.system("title ${titleSafe}")

    # Basic options dictionary with Skivolt Launcher metadata
    options = {
        "username": "${safeUser}",
        "uuid": "${safeUuid}",
        "token": "${safeToken}",
        "launcherName": "${safeLauncherName}",
        "launcherVersion": "${safeLauncherVersion}"${jvmLine}
    }

    # Pre-selected version configured in Skivolt Launcher
    selected_version = "${safeVersion}"

    while True:
        # Clear the console screen
        os.system("cls" if os.name == "nt" else "clear")
        
        print("========================================")
        print("            SKIVOLT LAUNCHER            ")
        print("========================================")
        print(f"Current Username : {options['username']}")
        print(f"Selected Version : {selected_version}")${modsMenuHeaderLine}
        print("----------------------------------------")
        print("0 - Select Name")
        print("1 - Select Installed Version")
        print("2 - Install a Version")
        print("3 - Launch Game")
        print("4 - Exit")${modsMenuOptionLine}

        choice = input("\\nChoose an option: ")

        # Switch cases for the menu interface
        match choice:
            case "0":
                options["username"] = input("Enter your username: ")

            case "1":
                print("\\nInstalled versions:")
                get_installed_versions()
                selected_version = input("\\nEnter version ID to select: ")

            case "2":
                all_versions = minecraft_launcher_lib.utils.get_version_list()
                print("\\nAvailable Release Versions:")
                for v in all_versions:
                    if v["type"] == "release":
                        print(v["id"])
                
                version_to_install = input("\\nCopy and paste the version name to install: ")
                print(f"Installing {version_to_install}... Please wait.")
                minecraft_launcher_lib.install.install_minecraft_version(version_to_install, minecraft_directory)
                selected_version = version_to_install

            case "3":
                print(f"Checking files and launching Minecraft via ${titleSafe}...")
${fallbackSnippet}${loaderInstallBlock}                minecraft_launcher_lib.install.install_minecraft_version(selected_version, minecraft_directory)
                minecraft_command = minecraft_launcher_lib.command.get_minecraft_command(
                    selected_version, minecraft_directory, options
                )
                subprocess.run(minecraft_command)
                break

            case "4":
                break${modsMenuCaseBlock}

if __name__ == "__main__":
    main()`;
}

export function generateLaunchCommand(
  selectedVersion: string,
  options: LauncherOptions,
  config: AdvancedScriptConfig,
  modLoader: ModLoader = 'vanilla',
  enabledModsCount = 0
): string {
  const dir = config.useCustomDirectory && config.customDirectory.trim()
    ? config.customDirectory.trim()
    : '~/.minecraft';
  const ramPart = config.includeRamFlag ? ` -Xmx${Math.max(1, Math.min(32, Math.round(config.ramGb)))}G -Xms1G` : '';
  const user = options.username.trim() || 'Player';
  const uuid = options.uuid.trim() || DEFAULT_OFFLINE_UUID;
  const launcherName = options.launcherName.trim() || 'Skivolt Launcher';
  const launcherVer = options.launcherVersion.trim() || '1.0';
  const loaderSuffix =
    modLoader !== 'vanilla'
      ? ` --modLoader ${modLoader} --modsDir ${dir}/mods (${enabledModsCount} enabled)`
      : '';
  return `java${ramPart} -Dminecraft.launcher.brand="${launcherName}" -Dminecraft.launcher.version=${launcherVer} -jar ${dir}/versions/${selectedVersion}/${selectedVersion}.jar --username ${user} --version ${selectedVersion} --gameDir ${dir} --uuid ${uuid} --accessToken ${options.token ? '<redacted>' : '""'}${loaderSuffix}`;
}

export type PythonTokenType = 'keyword' | 'builtin' | 'string' | 'comment' | 'number' | 'func' | 'plain';

export interface PythonToken {
  type: PythonTokenType;
  text: string;
}

const PYTHON_KEYWORDS = new Set([
  'import', 'from', 'def', 'return', 'if', 'else', 'elif', 'while', 'for', 'in',
  'match', 'case', 'break', 'continue', 'True', 'False', 'None', 'not', 'and', 'or',
]);

const PYTHON_BUILTINS = new Set(['print', 'input', 'os', 'shutil', 'subprocess', 'minecraft_launcher_lib', 'len', 'sorted']);

export function tokenizePythonLine(line: string): PythonToken[] {
  const tokens: PythonToken[] = [];
  let i = 0;

  while (i < line.length) {
    const ch = line[i];

    // Comment
    if (ch === '#') {
      tokens.push({ type: 'comment', text: line.slice(i) });
      break;
    }

    // f-string prefix
    if ((ch === 'f' || ch === 'F') && (line[i + 1] === '"' || line[i + 1] === "'")) {
      const quote = line[i + 1];
      let j = i + 2;
      while (j < line.length) {
        if (line[j] === '\\' && j + 1 < line.length) {
          j += 2;
          continue;
        }
        if (line[j] === quote) {
          j += 1;
          break;
        }
        j += 1;
      }
      tokens.push({ type: 'string', text: line.slice(i, j) });
      i = j;
      continue;
    }

    // String literal
    if (ch === '"' || ch === "'") {
      const quote = ch;
      let j = i + 1;
      while (j < line.length) {
        if (line[j] === '\\' && j + 1 < line.length) {
          j += 2;
          continue;
        }
        if (line[j] === quote) {
          j += 1;
          break;
        }
        j += 1;
      }
      tokens.push({ type: 'string', text: line.slice(i, j) });
      i = j;
      continue;
    }

    // Number
    if (/[0-9]/.test(ch)) {
      let j = i + 1;
      while (j < line.length && /[0-9._]/.test(line[j])) j += 1;
      tokens.push({ type: 'number', text: line.slice(i, j) });
      i = j;
      continue;
    }

    // Identifier / keyword
    if (/[A-Za-z_]/.test(ch)) {
      let j = i + 1;
      while (j < line.length && /[A-Za-z0-9_]/.test(line[j])) j += 1;
      const word = line.slice(i, j);
      if (PYTHON_KEYWORDS.has(word)) {
        tokens.push({ type: 'keyword', text: word });
      } else if (PYTHON_BUILTINS.has(word)) {
        tokens.push({ type: 'builtin', text: word });
      } else if (tokens.length > 0 && tokens[tokens.length - 1].text === 'def') {
        tokens.push({ type: 'func', text: word });
      } else if (tokens.length >= 2 && tokens[tokens.length - 2].text === 'def') {
        tokens.push({ type: 'func', text: word });
      } else {
        tokens.push({ type: 'plain', text: word });
      }
      i = j;
      continue;
    }

    // Punctuation / whitespace
    let j = i + 1;
    while (j < line.length && !/[A-Za-z0-9_"'#]/.test(line[j])) j += 1;
    tokens.push({ type: 'plain', text: line.slice(i, j) });
    i = j;
  }

  return tokens;
}
