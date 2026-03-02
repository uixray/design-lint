import type { UIToSandboxMessage, ScanMode } from './messages';
import { sendToUI } from './messages';
import { PLUGIN_WIDTH, PLUGIN_HEIGHT } from './constants';
import { loadSettings, saveSettings } from './storage';
import { startScan, cancelScan } from './scanner/orchestrator';

// Register scanners (side-effect imports)
import './scanner/typography';
import './scanner/colors';
import './scanner/effects';
import './scanner/overrides';

// Actions
import { replaceFont } from './actions/replace-font';
import { bindTextStyle, bindColorStyle, bindEffectStyle } from './actions/bind-style';
import { bindColorVariable } from './actions/bind-variable';
import { replaceColor } from './actions/replace-value';
import { resetOverrides } from './actions/reset-overrides';

// ═══ Show UI ═══

figma.showUI(__html__, {
  width: PLUGIN_WIDTH,
  height: PLUGIN_HEIGHT,
  themeColors: true,
});

// ═══ Initial settings ═══

(async () => {
  const settings = await loadSettings();
  sendToUI({ type: 'settings-loaded', settings });
})();

// ═══ Quick-launch via menu commands ═══

const quickLaunchMap: Record<string, ScanMode> = {
  'scan-typography': 'typography',
  'scan-colors': 'colors',
  'scan-effects': 'effects',
};

if (figma.command && figma.command in quickLaunchMap) {
  const tab = quickLaunchMap[figma.command];
  sendToUI({ type: 'set-initial-tab', tab });
}

// ═══ Message dispatcher ═══

figma.ui.onmessage = async (msg: UIToSandboxMessage) => {
  switch (msg.type) {
    // ─── Scan ───
    case 'start-scan':
      await startScan(msg.mode, msg.scope, msg.includeHidden, msg.includeInstances);
      break;

    case 'cancel-scan':
      cancelScan();
      break;

    // ─── Actions ───
    case 'replace-font':
      await replaceFont(msg.replacements);
      break;

    case 'bind-text-style':
      await bindTextStyle(msg.styleId, msg.nodeIds);
      break;

    case 'bind-color-style':
      await bindColorStyle(msg.styleId, msg.property, msg.nodeIds);
      break;

    case 'bind-effect-style':
      await bindEffectStyle(msg.styleId, msg.nodeIds);
      break;

    // ─── Navigation ───
    case 'select-nodes': {
      const nodes: SceneNode[] = [];
      for (const id of msg.nodeIds) {
        const node = await figma.getNodeByIdAsync(id);
        if (node && node.type !== 'DOCUMENT' && node.type !== 'PAGE') {
          nodes.push(node as SceneNode);
        }
      }
      figma.currentPage.selection = nodes;
      break;
    }

    case 'navigate-to-node': {
      const node = await figma.getNodeByIdAsync(msg.nodeId);
      if (node && node.type !== 'DOCUMENT' && node.type !== 'PAGE') {
        figma.viewport.scrollAndZoomIntoView([node as SceneNode]);
        figma.currentPage.selection = [node as SceneNode];
      }
      break;
    }

    // ─── Settings ───
    case 'load-settings': {
      const settings = await loadSettings();
      sendToUI({ type: 'settings-loaded', settings });
      break;
    }

    case 'save-settings':
      await saveSettings(msg.settings);
      break;

    // ─── Library data ───
    case 'get-library-styles':
      await handleGetLibraryStyles(msg.styleType);
      break;

    case 'get-library-variables':
      await handleGetLibraryVariables();
      break;

    // ─── Ignore node ───
    case 'ignore-node': {
      const node = await figma.getNodeByIdAsync(msg.nodeId);
      if (node) {
        node.setPluginData('lint-ignore', 'true');
        sendToUI({ type: 'notification', level: 'success', message: `"${node.name}" will be ignored in future scans.` });
      }
      break;
    }

    // ─── Color actions ───
    case 'bind-color-variable':
      await bindColorVariable(msg.variableId, msg.property, msg.paintIndex, msg.nodeIds);
      break;

    case 'replace-color':
      await replaceColor(msg.fromHex, msg.toHex, msg.property, msg.nodeIds);
      break;

    // ─── Override actions ───
    case 'reset-overrides':
      await resetOverrides(msg.overrides);
      break;

    // ─── Stubs ───
    case 'replace-text-value':
    case 'export-report':
      sendToUI({ type: 'notification', level: 'info', message: `Action "${msg.type}" is not implemented yet.` });
      break;
  }
};

// ═══ Library helpers ═══

async function handleGetLibraryStyles(styleType: 'text' | 'paint' | 'effect'): Promise<void> {
  try {
    let rawStyles: BaseStyle[] = [];
    switch (styleType) {
      case 'text': rawStyles = await figma.getLocalTextStylesAsync(); break;
      case 'paint': rawStyles = await figma.getLocalPaintStylesAsync(); break;
      case 'effect': rawStyles = await figma.getLocalEffectStylesAsync(); break;
    }
    const styles = rawStyles.map(s => ({ id: s.id, name: s.name, key: s.key, description: s.description }));
    sendToUI({ type: 'library-styles', styleType, styles });
  } catch {
    sendToUI({ type: 'notification', level: 'error', message: `Failed to load ${styleType} styles.` });
  }
}

async function handleGetLibraryVariables(): Promise<void> {
  try {
    const collections = await figma.variables.getLocalVariableCollectionsAsync();
    const variables: Array<{ id: string; name: string; collectionName: string; resolvedHex: string }> = [];

    for (const collection of collections) {
      for (const varId of collection.variableIds) {
        const variable = await figma.variables.getVariableByIdAsync(varId);
        if (!variable || variable.resolvedType !== 'COLOR') continue;
        const modeId = collection.modes[0]?.modeId;
        if (!modeId) continue;
        const value = variable.valuesByMode[modeId];
        if (typeof value === 'object' && value !== null && 'r' in value) {
          const c = value as { r: number; g: number; b: number };
          const hex = `#${Math.round(c.r * 255).toString(16).padStart(2, '0')}${Math.round(c.g * 255).toString(16).padStart(2, '0')}${Math.round(c.b * 255).toString(16).padStart(2, '0')}`.toUpperCase();
          variables.push({ id: variable.id, name: variable.name, collectionName: collection.name, resolvedHex: hex });
        }
      }
    }
    sendToUI({ type: 'library-variables', variables });
  } catch {
    sendToUI({ type: 'notification', level: 'error', message: 'Failed to load variables.' });
  }
}
