import os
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
                minecraft_launcher_lib.install.install_minecraft_version(selected_version, minecraft_directory)
                minecraft_command = minecraft_launcher_lib.command.get_minecraft_command(
                    selected_version, minecraft_directory, options
                )
                subprocess.run(minecraft_command)
                break

            case "4":
                break

if __name__ == "__main__":
    main()

