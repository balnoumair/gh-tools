import { spawn } from 'node:child_process';
import { access } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { EditorLaunchResult, EditorTarget } from '@shared/types';

const execFileAsync = promisify(execFile);

const CLI_TARGETS: Record<Exclude<EditorTarget, 'claude' | 'terminal' | 'finder'>, string> = {
  cursor: 'cursor',
  codex: 'codex',
  zed: 'zed',
};

function targetLabel(target: EditorTarget): string {
  switch (target) {
    case 'claude':
      return 'Claude Code';
    case 'codex':
      return 'Codex';
    case 'terminal':
      return 'Terminal';
    case 'finder':
      return 'Finder';
    default:
      return target;
  }
}

async function commandExists(command: string): Promise<boolean> {
  try {
    await execFileAsync('which', [command], { env: process.env });
    return true;
  } catch {
    return false;
  }
}

function spawnDetached(command: string, args: string[]): EditorLaunchResult {
  const child = spawn(command, args, {
    detached: true,
    stdio: 'ignore',
    env: process.env,
  });
  child.unref();
  return { success: true, message: `Opened in ${command}` };
}

export async function loadShellPath(): Promise<void> {
  if (process.platform !== 'darwin') return;

  try {
    const shell = process.env.SHELL || '/bin/zsh';
    const { stdout } = await execFileAsync(shell, ['-lc', 'printf %s "$PATH"']);
    const shellPath = stdout.trim();

    if (!shellPath) return;

    const current = process.env.PATH ?? '';
    const merged = [...new Set([...shellPath.split(':'), ...current.split(':')])]
      .filter(Boolean)
      .join(':');
    process.env.PATH = merged;
  } catch {
    process.env.PATH = [
      process.env.PATH,
      '/opt/homebrew/bin',
      '/usr/local/bin',
      '/usr/bin',
      '/bin',
      '/usr/sbin',
      '/sbin',
    ].filter(Boolean).join(':');
  }
}

export async function openInEditor(
  target: EditorTarget,
  targetPath: string,
): Promise<EditorLaunchResult> {
  try {
    await access(targetPath);
  } catch {
    return { success: false, message: `Path does not exist: ${targetPath}` };
  }

  if (target === 'terminal') {
    if (process.platform !== 'darwin') {
      return { success: false, message: 'Terminal launcher is only supported on macOS' };
    }
    if (!(await commandExists('open'))) {
      return { success: false, message: 'open CLI not found on PATH' };
    }
    const result = spawnDetached('open', ['-a', 'Terminal', targetPath]);
    return { ...result, message: 'Opened in Terminal' };
  }

  if (target === 'finder') {
    if (process.platform !== 'darwin') {
      return { success: false, message: 'Finder launcher is only supported on macOS' };
    }
    if (!(await commandExists('open'))) {
      return { success: false, message: 'open CLI not found on PATH' };
    }
    const result = spawnDetached('open', [targetPath]);
    return { ...result, message: 'Revealed in Finder' };
  }

  if (target === 'claude') {
    if (process.platform !== 'darwin') {
      return { success: false, message: 'Claude launcher is only supported on macOS' };
    }
    if (!(await commandExists('open'))) {
      return { success: false, message: 'open CLI not found on PATH' };
    }

    // Internal Claude Desktop route. Keep this aligned with the Raycast launcher
    // and openspec/changes/archive/2026-05-09-add-raycast-extension/design.md.
    const url = `claude://code/new?folder=${encodeURIComponent(targetPath)}`;
    try {
      await execFileAsync('open', [url], { env: process.env });
      return { success: true, message: 'Opened in Claude Code' };
    } catch {
      return {
        success: false,
        message: 'Claude.app is not installed or not registered with macOS',
      };
    }
  }

  const command = CLI_TARGETS[target];
  if (!(await commandExists(command))) {
    return {
      success: false,
      message: `${targetLabel(target)} CLI not found on PATH (expected '${command}')`,
    };
  }

  const args = target === 'codex' ? ['app', targetPath] : [targetPath];
  const result = spawnDetached(command, args);
  return { ...result, message: `Opened in ${targetLabel(target)}` };
}
