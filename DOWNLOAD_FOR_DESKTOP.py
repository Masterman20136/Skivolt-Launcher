import os
import shutil
import subprocess
import minecraft_launcher_lib

# Automatically get the default .minecraft directory
minecraft_directory = minecraft_launcher_lib.utils.get_minecraft_directory()

# Helper function to display only the IDs of installed versions
def get_installed_versions():
    installed = minecraft_launcher_lib.utils.get_installed_versions(minecraft_directory)
    for version in installed:
        print(version["id"])

# Mods directory and configured loadout
mods_directory = os.path.join(minecraft_directory, "mods")
MOD_LOADER = "fabric"
CONFIGURED_MODS = [
    # Add .jar filenames here or copy them in via option 5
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

    # Pre-selected version configured in Skivolt Launcher
    selected_version = "1.21.4"

    while True:
        # Clear the console screen
        os.system("cls" if os.name == "nt" else "clear")
        
        print("========================================")
        print("            SKIVOLT LAUNCHER            ")
        print("========================================")
        print(f"Current Username : {options['username']}")
        print(f"Selected Version : {selected_version}")
        print(f"Mod Loader       : {MOD_LOADER} ({len(CONFIGURED_MODS)} configured)")
        print("----------------------------------------")
        print("0 - Select Name")
        print("1 - Select Installed Version")
        print("2 - Install a Version")
        print("3 - Launch Game")
        print("4 - Exit")
        print("5 - Manage Mods (add / list / remove .jar)")

        choice = input("\nChoose an option: ")

        # Switch cases for the menu interface
        match choice:
            case "0":
                options["username"] = input("Enter your username: ")

            case "1":
                print("\nInstalled versions:")
                get_installed_versions()
                selected_version = input("\nEnter version ID to select: ")

            case "2":
                all_versions = minecraft_launcher_lib.utils.get_version_list()
                print("\nAvailable Release Versions:")
                for v in all_versions:
                    if v["type"] == "release":
                        print(v["id"])
                
                version_to_install = input("\nCopy and paste the version name to install: ")
                print(f"Installing {version_to_install}... Please wait.")
                minecraft_launcher_lib.install.install_minecraft_version(version_to_install, minecraft_directory)
                selected_version = version_to_install

            case "3":
                print(f"Checking files and launching Minecraft via Skivolt Launcher...")
                print(f"Ensuring Fabric loader for {selected_version}...")
                minecraft_launcher_lib.fabric.install_fabric(selected_version, minecraft_directory)
                minecraft_launcher_lib.install.install_minecraft_version(selected_version, minecraft_directory)
                minecraft_command = minecraft_launcher_lib.command.get_minecraft_command(
                    selected_version, minecraft_directory, options
                )
                subprocess.run(minecraft_command)
                break

            case "4":
                break
            case "5":
                print("\nInstalled .jar mods in:", ensure_mods_directory())
                list_mods()
                if CONFIGURED_MODS:
                    print("\nSkivolt configured mod list:")
                    for mod_file in CONFIGURED_MODS:
                        print(" -", mod_file)
                print("\na - Add a local .jar mod")
                print("r - Remove a mod")
                print("Enter - Back to menu")
                mod_action = input("\nChoose action: ").strip().lower()
                if mod_action == "a":
                    jar_path = input("Paste the full path to your .jar file: ")
                    if jar_path.strip():
                        add_mod_from_path(jar_path)
                elif mod_action == "r":
                    mod_name = input("Enter the .jar filename to remove: ")
                    if mod_name.strip():
                        remove_mod(mod_name)
                input("\nPress Enter to return to menu...")


if __name__ == "__main__":
    main()