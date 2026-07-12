import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  DEFAULT_SETTINGS,
  SETTINGS_DIR_NAME,
  SETTINGS_FILE_NAME,
  mergeSettings,
  parseSettings,
  type AppSettings,
} from '@shared/settings';
import { applyNotifierSettings } from './apply-settings';

function settingsDirPath(): string {
  return path.join(os.homedir(), SETTINGS_DIR_NAME);
}

function settingsFilePath(): string {
  return path.join(settingsDirPath(), SETTINGS_FILE_NAME);
}

/** Move legacy ~/.gh-tools (flat file) into ~/.gh-tools/settings.json. */
async function migrateLegacySettingsFile(): Promise<void> {
  const home = os.homedir();
  const legacyPath = path.join(home, SETTINGS_DIR_NAME);
  const newPath = settingsFilePath();

  try {
    const stat = await fs.stat(legacyPath);
    if (!stat.isFile()) return;

    const raw = await fs.readFile(legacyPath, 'utf8');
    const tempPath = path.join(home, `${SETTINGS_DIR_NAME}.migrate.tmp`);
    await fs.writeFile(tempPath, raw, 'utf8');
    await fs.unlink(legacyPath);
    await fs.mkdir(settingsDirPath(), { recursive: true });
    await fs.rename(tempPath, newPath);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code === 'ENOENT') return;
    throw err;
  }
}

let cache: AppSettings = structuredClone(DEFAULT_SETTINGS);

export function getSettings(): AppSettings {
  return cache;
}

export async function loadSettings(): Promise<AppSettings> {
  await migrateLegacySettingsFile();

  try {
    const raw = await fs.readFile(settingsFilePath(), 'utf8');
    cache = parseSettings(JSON.parse(raw) as unknown);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code !== 'ENOENT') {
      console.error('[settings] Failed to read settings file:', err);
    }
    cache = structuredClone(DEFAULT_SETTINGS);
  }

  applyNotifierSettings(cache.notifier);
  return cache;
}

export async function saveSettings(patch: Partial<AppSettings>): Promise<AppSettings> {
  cache = mergeSettings(cache, patch);
  await fs.mkdir(settingsDirPath(), { recursive: true });
  await fs.writeFile(settingsFilePath(), `${JSON.stringify(cache, null, 2)}\n`, 'utf8');
  if (patch.notifier) {
    applyNotifierSettings(cache.notifier);
  }
  return cache;
}
