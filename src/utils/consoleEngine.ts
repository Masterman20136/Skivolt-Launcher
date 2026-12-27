import {
  AdvancedScriptConfig,
  ConsoleLine,
  ConsoleState,
  LauncherOptions,
  MinecraftVersion,
  ModLoader,
  ModRecord,
} from '../types/launcher';
import { generateLaunchCommand, validateUsername } from './scriptGenerator';
import { validateModFilename } from './mods';

let lineSeq = 1;
function makeLine(kind: ConsoleLine['kind'], text: string): ConsoleLine {
  lineSeq += 1;
  return { id: `cl-${lineSeq}-${Date.now()}`, kind, text };
}

export function buildMenuLines(username: string, selectedVersion: string): ConsoleLine[] {
  return [
    makeLine('stdout', '========================================'),
    makeLine('stdout', '            SKIVOLT LAUNCHER            '),
    makeLine('stdout', '========================================'),
    makeLine('stdout', `Current Username : ${username}`),
    makeLine('stdout', `Selected Version : ${selectedVersion}`),
    makeLine('stdout', '----------------------------------------'),
    makeLine('stdout', '0 - Select Name'),
    makeLine('stdout', '1 - Select Installed Version'),
    makeLine('stdout', '2 - Install a Version'),
    makeLine('stdout', '3 - Launch Game'),
    makeLine('stdout', '4 - Exit'),
    makeLine('stdout', '5 - Manage Mods (.jar)'),
    makeLine('system', 'Choose an option:'),
  ];
}

export function createInitialConsoleState(username: string, selectedVersion: string): ConsoleState {
  return {
    phase: 'menu',
    lines: buildMenuLines(username, selectedVersion),
  };
}

export interface ConsoleStepContext {
  options: LauncherOptions;
  selectedVersion: string;
  installedVersions: string[];
  availableVersions: MinecraftVersion[];
  advancedConfig: AdvancedScriptConfig;
  modLoader?: ModLoader;
  mods?: ModRecord[];
}

export interface ConsoleStepResult {
  nextConsole: ConsoleState;
  updatedUsername?: string;
  updatedSelectedVersion?: string;
  installedVersionToAdd?: string;
  modFilenameToAdd?: string;
  launchCommand?: string;
}

export function processConsoleInput(
  state: ConsoleState,
  rawInput: string,
  ctx: ConsoleStepContext
): ConsoleStepResult {
  const input = rawInput.trim();
  const echoLine = makeLine('input', `> ${rawInput}`);
  const activeLoader: ModLoader = ctx.modLoader ?? 'vanilla';
  const currentMods = ctx.mods ?? [];
  const enabledCount = currentMods.filter((m) => m.enabled).length;

  if (state.phase === 'exited') {
    return {
      nextConsole: createInitialConsoleState(ctx.options.username, ctx.selectedVersion),
    };
  }

  if (state.phase === 'menu') {
    const baseLines = [...state.lines, echoLine];
    switch (input) {
      case '0':
        return {
          nextConsole: {
            phase: 'prompt_username',
            lines: [...baseLines, makeLine('system', 'Enter your username:')],
          },
        };

      case '1': {
        const installedLines =
          ctx.installedVersions.length > 0
            ? ctx.installedVersions.map((v) => makeLine('stdout', v))
            : [makeLine('error', 'No versions installed yet. Choose option 2 to install one.')];
        return {
          nextConsole: {
            phase: 'prompt_installed_version',
            lines: [
              ...baseLines,
              makeLine('stdout', 'Installed versions:'),
              ...installedLines,
              makeLine('system', 'Enter version ID to select:'),
            ],
          },
        };
      }

      case '2': {
        const releases = ctx.availableVersions.filter((v) => v.type === 'release').map((v) => v.id);
        return {
          nextConsole: {
            phase: 'prompt_install_version',
            lines: [
              ...baseLines,
              makeLine('stdout', 'Available Release Versions:'),
              ...releases.slice(0, 12).map((id) => makeLine('stdout', id)),
              ...(releases.length > 12
                ? [makeLine('stdout', `... (${releases.length - 12} more in Versions tab)`)]
                : []),
              makeLine('system', 'Copy and paste the version name to install:'),
            ],
          },
        };
      }

      case '3': {
        const cmd = generateLaunchCommand(
          ctx.selectedVersion,
          ctx.options,
          ctx.advancedConfig,
          activeLoader,
          enabledCount
        );
        return {
          nextConsole: {
            phase: 'exited',
            lines: [
              ...baseLines,
              makeLine('system', `Checking files and launching Minecraft via ${ctx.options.launcherName}...`),
              makeLine('success', `Command ready: ${cmd}`),
              makeLine('stdout', 'Session ended (break). Press Restart Session or submit any input to open menu again.'),
            ],
          },
          launchCommand: cmd,
        };
      }

      case '4':
        return {
          nextConsole: {
            phase: 'exited',
            lines: [
              ...baseLines,
              makeLine('stdout', 'Exited Skivolt Launcher.'),
              makeLine('system', 'Press Restart Session or submit any input to reopen the menu.'),
            ],
          },
        };

      case '5': {
        const modLines =
          currentMods.length > 0
            ? currentMods.map((m) =>
                makeLine('stdout', `${m.enabled ? '[ON ]' : '[OFF]'} ${m.filename} (${m.loader})`)
              )
            : [makeLine('stdout', 'No mods added yet.')];
        return {
          nextConsole: {
            phase: 'prompt_add_mod',
            lines: [
              ...baseLines,
              makeLine('stdout', `Mod Loader: ${activeLoader} (${enabledCount} enabled)`),
              ...modLines,
              makeLine('system', 'Enter a .jar filename to add (or press Enter to return):'),
            ],
          },
        };
      }

      default:
        return {
          nextConsole: {
            phase: 'menu',
            lines: [
              ...baseLines,
              makeLine('error', `Invalid option "${input || '(empty)'}". Enter 0, 1, 2, 3, 4, or 5.`),
              ...buildMenuLines(ctx.options.username, ctx.selectedVersion),
            ],
          },
        };
    }
  }

  if (state.phase === 'prompt_username') {
    const err = validateUsername(input);
    if (err) {
      return {
        nextConsole: {
          phase: 'prompt_username',
          lines: [...state.lines, echoLine, makeLine('error', err), makeLine('system', 'Enter your username:')],
        },
      };
    }
    return {
      updatedUsername: input,
      nextConsole: {
        phase: 'menu',
        lines: [
          ...state.lines,
          echoLine,
          makeLine('success', `Username updated to ${input}.`),
          ...buildMenuLines(input, ctx.selectedVersion),
        ],
      },
    };
  }

  if (state.phase === 'prompt_installed_version') {
    if (!ctx.installedVersions.includes(input)) {
      return {
        nextConsole: {
          phase: 'menu',
          lines: [
            ...state.lines,
            echoLine,
            makeLine('error', `Version "${input || '(empty)'}" is not in your installed list.`),
            ...buildMenuLines(ctx.options.username, ctx.selectedVersion),
          ],
        },
      };
    }
    return {
      updatedSelectedVersion: input,
      nextConsole: {
        phase: 'menu',
        lines: [
          ...state.lines,
          echoLine,
          makeLine('success', `Selected version set to ${input}.`),
          ...buildMenuLines(ctx.options.username, input),
        ],
      },
    };
  }

  if (state.phase === 'prompt_install_version') {
    const found = ctx.availableVersions.find((v) => v.id === input);
    if (!found) {
      return {
        nextConsole: {
          phase: 'menu',
          lines: [
            ...state.lines,
            echoLine,
            makeLine('error', `Unknown version "${input || '(empty)'}". Pick an ID from the available list.`),
            ...buildMenuLines(ctx.options.username, ctx.selectedVersion),
          ],
        },
      };
    }
    return {
      installedVersionToAdd: found.id,
      updatedSelectedVersion: found.id,
      nextConsole: {
        phase: 'menu',
        lines: [
          ...state.lines,
          echoLine,
          makeLine('system', `Installing ${found.id}... Please wait.`),
          makeLine('success', `Installed ${found.id} (${found.sizeMb} MB) and selected it.`),
          ...buildMenuLines(ctx.options.username, found.id),
        ],
      },
    };
  }

  if (state.phase === 'prompt_add_mod') {
    if (!input) {
      return {
        nextConsole: {
          phase: 'menu',
          lines: [...state.lines, echoLine, ...buildMenuLines(ctx.options.username, ctx.selectedVersion)],
        },
      };
    }
    const err = validateModFilename(input);
    if (err) {
      return {
        nextConsole: {
          phase: 'prompt_add_mod',
          lines: [
            ...state.lines,
            echoLine,
            makeLine('error', err),
            makeLine('system', 'Enter a .jar filename to add (or press Enter to return):'),
          ],
        },
      };
    }
    return {
      modFilenameToAdd: input,
      nextConsole: {
        phase: 'menu',
        lines: [
          ...state.lines,
          echoLine,
          makeLine('success', `Added ${input} to your Skivolt mod list.`),
          ...buildMenuLines(ctx.options.username, ctx.selectedVersion),
        ],
      },
    };
  }

  return { nextConsole: state };
}
