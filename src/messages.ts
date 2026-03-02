import type {
  ScanScope, ScanMode, ScanProgress, DesignLintSettings,
  ResultGroup, TypographyIssue, ColorIssue, EffectIssue, OverrideIssue,
  FontFamilyInfo, LibraryStyle, LibraryVariable,
} from './types';

// ═══════════════════════════════════════════
// UI → Sandbox Messages
// ═══════════════════════════════════════════

export interface StartScanMsg {
  type: 'start-scan';
  mode: ScanMode;
  scope: ScanScope;
  includeHidden: boolean;
  includeInstances: boolean;
}

export interface CancelScanMsg {
  type: 'cancel-scan';
}

export interface ReplaceFontMsg {
  type: 'replace-font';
  replacements: Array<{
    fromFamily: string;
    fromStyle: string;
    toFamily: string;
    toStyle: string;
    nodeIds: string[];
  }>;
}

export interface BindTextStyleMsg {
  type: 'bind-text-style';
  styleId: string;
  nodeIds: string[];
}

export interface ReplaceTextValueMsg {
  type: 'replace-text-value';
  field: 'fontSize' | 'lineHeight' | 'letterSpacing' | 'paragraphSpacing';
  value: number;
  unit?: 'PIXELS' | 'PERCENT' | 'AUTO';
  nodeIds: string[];
}

export interface BindColorVariableMsg {
  type: 'bind-color-variable';
  variableId: string;
  property: 'fill' | 'stroke';
  paintIndex: number;
  nodeIds: string[];
}

export interface BindColorStyleMsg {
  type: 'bind-color-style';
  styleId: string;
  property: 'fill' | 'stroke';
  nodeIds: string[];
}

export interface ReplaceColorMsg {
  type: 'replace-color';
  fromHex: string;
  toHex: string;
  property: 'fill' | 'stroke';
  nodeIds: string[];
}

export interface BindEffectStyleMsg {
  type: 'bind-effect-style';
  styleId: string;
  nodeIds: string[];
}

export interface ResetOverridesMsg {
  type: 'reset-overrides';
  overrides: Array<{
    instanceId: string;
    childNodeId: string;
    overrideType: string;
  }>;
}

export interface SelectNodesMsg {
  type: 'select-nodes';
  nodeIds: string[];
}

export interface NavigateToNodeMsg {
  type: 'navigate-to-node';
  nodeId: string;
  pageId?: string;
}

export interface LoadSettingsMsg {
  type: 'load-settings';
}

export interface SaveSettingsMsg {
  type: 'save-settings';
  settings: Partial<DesignLintSettings>;
}

export interface GetLibraryStylesMsg {
  type: 'get-library-styles';
  styleType: 'text' | 'paint' | 'effect';
}

export interface GetLibraryVariablesMsg {
  type: 'get-library-variables';
}

export interface ExportReportMsg {
  type: 'export-report';
  format: 'json' | 'markdown';
}

export interface IgnoreNodeMsg {
  type: 'ignore-node';
  nodeId: string;
}

export type UIToSandboxMessage =
  | StartScanMsg
  | CancelScanMsg
  | ReplaceFontMsg
  | BindTextStyleMsg
  | ReplaceTextValueMsg
  | BindColorVariableMsg
  | BindColorStyleMsg
  | ReplaceColorMsg
  | BindEffectStyleMsg
  | ResetOverridesMsg
  | SelectNodesMsg
  | NavigateToNodeMsg
  | LoadSettingsMsg
  | SaveSettingsMsg
  | GetLibraryStylesMsg
  | GetLibraryVariablesMsg
  | ExportReportMsg
  | IgnoreNodeMsg;

// ═══════════════════════════════════════════
// Sandbox → UI Messages
// ═══════════════════════════════════════════

export interface ScanProgressMsg {
  type: 'scan-progress';
  progress: ScanProgress;
}

export interface TypographyResultsMsg {
  type: 'typography-results';
  fonts: FontFamilyInfo[];
  groups: ResultGroup<TypographyIssue>[];
  isPartial: boolean;
}

export interface ColorResultsMsg {
  type: 'color-results';
  groups: ResultGroup<ColorIssue>[];
  isPartial: boolean;
}

export interface EffectResultsMsg {
  type: 'effect-results';
  groups: ResultGroup<EffectIssue>[];
  isPartial: boolean;
}

export interface OverrideResultsMsg {
  type: 'override-results';
  styleOverrides: ResultGroup<OverrideIssue>[];
  imageOverrides: OverrideIssue[];
  isPartial: boolean;
}

export interface ActionResultMsg {
  type: 'action-result';
  action: string;
  success: boolean;
  affectedCount: number;
  errors: string[];
}

export interface SettingsLoadedMsg {
  type: 'settings-loaded';
  settings: DesignLintSettings;
}

export interface LibraryStylesMsg {
  type: 'library-styles';
  styleType: 'text' | 'paint' | 'effect';
  styles: LibraryStyle[];
}

export interface LibraryVariablesMsg {
  type: 'library-variables';
  variables: LibraryVariable[];
}

export interface NotificationMsg {
  type: 'notification';
  level: 'info' | 'warning' | 'error' | 'success';
  message: string;
}

export interface SetInitialTabMsg {
  type: 'set-initial-tab';
  tab: ScanMode;
}

export type SandboxToUIMessage =
  | ScanProgressMsg
  | TypographyResultsMsg
  | ColorResultsMsg
  | EffectResultsMsg
  | OverrideResultsMsg
  | ActionResultMsg
  | SettingsLoadedMsg
  | LibraryStylesMsg
  | LibraryVariablesMsg
  | NotificationMsg
  | SetInitialTabMsg;

// ═══════════════════════════════════════════
// Helper Functions
// ═══════════════════════════════════════════

/** Send message from UI to Sandbox (main thread) */
export function sendToSandbox(message: UIToSandboxMessage): void {
  parent.postMessage({ pluginMessage: message }, '*');
}

/** Send message from Sandbox to UI */
export function sendToUI(message: SandboxToUIMessage): void {
  figma.ui.postMessage(message);
}
