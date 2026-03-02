import type { DesignLintSettings } from './types';
import { DEFAULT_SETTINGS, STORAGE_KEY_SETTINGS } from './constants';

export async function loadSettings(): Promise<DesignLintSettings> {
  try {
    const stored = await figma.clientStorage.getAsync(STORAGE_KEY_SETTINGS);
    if (stored && typeof stored === 'object') {
      return { ...DEFAULT_SETTINGS, ...stored };
    }
  } catch { /* use defaults */ }
  return { ...DEFAULT_SETTINGS };
}

export async function saveSettings(partial: Partial<DesignLintSettings>): Promise<void> {
  const current = await loadSettings();
  const merged = { ...current, ...partial };
  await figma.clientStorage.setAsync(STORAGE_KEY_SETTINGS, merged);
}
