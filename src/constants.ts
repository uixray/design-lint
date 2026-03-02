import type { DesignLintSettings } from './types';

// ═══ Scan chunking ═══
export const CHUNK_SIZE = 50;

// ═══ Color matching ═══
export const COLOR_MATCH_THRESHOLD = 5;
export const COLOR_EXACT_THRESHOLD = 0.5;
export const COLOR_CLOSE_THRESHOLD = 3;

// ═══ UI dimensions ═══
export const PLUGIN_WIDTH = 440;
export const PLUGIN_HEIGHT = 600;

// ═══ Storage keys ═══
export const STORAGE_KEY_SETTINGS = 'design-lint-settings';

// ═══ Font weight normalization ═══
export const FONT_WEIGHT_MAP: Record<string, number> = {
  'Thin': 100, 'Hairline': 100,
  'ExtraLight': 200, 'Extra Light': 200, 'UltraLight': 200, 'Ultra Light': 200,
  'Light': 300,
  'Regular': 400, 'Normal': 400, 'Book': 400,
  'Medium': 500,
  'SemiBold': 600, 'Semi Bold': 600, 'DemiBold': 600, 'Demi Bold': 600, 'Demi': 600,
  'Bold': 700,
  'ExtraBold': 800, 'Extra Bold': 800, 'UltraBold': 800, 'Ultra Bold': 800,
  'Black': 900, 'Heavy': 900,
};

// ═══ FigJam node types to skip ═══
export const SKIP_NODE_TYPES = new Set([
  'STICKY', 'SHAPE_WITH_TEXT', 'CONNECTOR', 'STAMP',
  'WIDGET', 'EMBED', 'LINK_UNFURL', 'MEDIA',
  'CODE_BLOCK', 'TABLE', 'SECTION',
]);

// ═══ Default settings ═══
export const DEFAULT_SETTINGS: DesignLintSettings = {
  version: 1,
  defaultScope: 'selection',
  includeHidden: false,
  includeInstances: false,
  lastActiveTab: 'typography',
  colorMatchThreshold: COLOR_MATCH_THRESHOLD,
  windowWidth: PLUGIN_WIDTH,
  windowHeight: PLUGIN_HEIGHT,
};
