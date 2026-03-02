import { h } from 'preact';
import { useCallback, useRef } from 'preact/hooks';
import type { ScanMode, TypographyIssue, ColorIssue, EffectIssue, OverrideIssue, ResultGroup as RG } from '../types';
import { useMessageListener, useSendToSandbox } from './hooks/useMessages';
import { useScanState, type ScanState } from './hooks/useScanState';
import { ScanControls } from './components/ScanControls';
import { ProgressBar } from './components/ProgressBar';
import { ResultGroup } from './components/ResultGroup';
import { StylePicker, type PickerItem } from './components/StylePicker';

const TABS: Array<{ id: ScanMode; label: string }> = [
  { id: 'typography', label: 'Typography' },
  { id: 'colors', label: 'Colors' },
  { id: 'effects', label: 'Effects' },
  { id: 'overrides', label: 'Overrides' },
];

export function App() {
  const [state, actions] = useScanState();
  const send = useSendToSandbox();

  // Per-group selected node IDs (keyed by group key)
  const selectionRef = useRef<Map<string, string[]>>(new Map());

  useMessageListener(actions.handleMessage);

  const handleScan = useCallback(() => {
    send({
      type: 'start-scan',
      mode: state.activeTab,
      scope: state.scope,
      includeHidden: state.includeHidden,
      includeInstances: state.includeInstances,
    });
  }, [send, state.activeTab, state.scope, state.includeHidden, state.includeInstances]);

  const handleCancel = useCallback(() => { send({ type: 'cancel-scan' }); }, [send]);

  const handleNavigate = useCallback((nodeId: string) => {
    send({ type: 'navigate-to-node', nodeId });
  }, [send]);

  const handleSelectNodes = useCallback((nodeIds: string[]) => {
    send({ type: 'select-nodes', nodeIds });
  }, [send]);

  // Bind button handlers — request library data + set pending picker
  const handleBindTextStyle = useCallback((groupKey: string, allNodeIds: string[]) => {
    const nodeIds = selectionRef.current.get(groupKey);
    const ids = nodeIds && nodeIds.length > 0 ? nodeIds : allNodeIds;
    actions.showPicker('text-style', ids);
    send({ type: 'get-library-styles', styleType: 'text' });
  }, [actions, send]);

  const handleBindColorVariable = useCallback((groupKey: string, allNodeIds: string[], property: 'fill' | 'stroke', paintIndex: number) => {
    const nodeIds = selectionRef.current.get(groupKey);
    const ids = nodeIds && nodeIds.length > 0 ? nodeIds : allNodeIds;
    actions.showPicker('variable', ids, property, paintIndex);
    send({ type: 'get-library-variables' });
  }, [actions, send]);

  const handleBindColorStyle = useCallback((groupKey: string, allNodeIds: string[], property: 'fill' | 'stroke') => {
    const nodeIds = selectionRef.current.get(groupKey);
    const ids = nodeIds && nodeIds.length > 0 ? nodeIds : allNodeIds;
    actions.showPicker('paint-style', ids, property);
    send({ type: 'get-library-styles', styleType: 'paint' });
  }, [actions, send]);

  const handleBindEffectStyle = useCallback((groupKey: string, allNodeIds: string[]) => {
    const nodeIds = selectionRef.current.get(groupKey);
    const ids = nodeIds && nodeIds.length > 0 ? nodeIds : allNodeIds;
    actions.showPicker('effect-style', ids);
    send({ type: 'get-library-styles', styleType: 'effect' });
  }, [actions, send]);

  // Picker selection → send bind message
  const handlePickerSelect = useCallback((selectedId: string) => {
    if (!state.picker) return;
    const p = state.picker;
    const nodeIds = p.targetNodeIds;

    switch (p.type) {
      case 'text-style':
        send({ type: 'bind-text-style', styleId: selectedId, nodeIds });
        break;
      case 'paint-style':
        send({ type: 'bind-color-style', styleId: selectedId, property: p.targetProperty || 'fill', nodeIds });
        break;
      case 'effect-style':
        send({ type: 'bind-effect-style', styleId: selectedId, nodeIds });
        break;
      case 'variable':
        send({ type: 'bind-color-variable', variableId: selectedId, property: p.targetProperty || 'fill', paintIndex: p.targetPaintIndex ?? 0, nodeIds });
        break;
    }
    actions.closePicker();
  }, [state.picker, send, actions]);

  const counts: Record<ScanMode, number> = {
    typography: state.typographyGroups.reduce((s, g) => s + g.count, 0),
    colors: state.colorGroups.reduce((s, g) => s + g.count, 0),
    effects: state.effectGroups.reduce((s, g) => s + g.count, 0),
    overrides: state.overrideStyleGroups.reduce((s, g) => s + g.count, 0) + state.overrideImages.length,
  };

  // Build picker items
  let pickerItems: PickerItem[] = [];
  let pickerTitle = '';
  if (state.picker) {
    if (state.picker.type === 'variable') {
      pickerTitle = 'Select Variable';
      pickerItems = state.libraryVariables.map(v => ({
        id: v.id, name: `${v.collectionName} / ${v.name}`, colorHex: v.resolvedHex,
      }));
    } else {
      const typeLabels: Record<string, string> = { 'text-style': 'Text Style', 'paint-style': 'Color Style', 'effect-style': 'Effect Style' };
      pickerTitle = `Select ${typeLabels[state.picker.type]}`;
      pickerItems = state.libraryStyles.map(s => ({
        id: s.id, name: s.name, description: s.description || undefined,
      }));
    }
  }

  return (
    <div class="app">
      <div class="app__header">
        <div class="tabs">
          {TABS.map(tab => (
            <button key={tab.id}
              class={`tab ${state.activeTab === tab.id ? 'tab--active' : ''}`}
              onClick={() => {
                actions.setActiveTab(tab.id);
                send({ type: 'save-settings', settings: { lastActiveTab: tab.id } });
              }}>
              {tab.label}
              {counts[tab.id] > 0 && <span class="tab__badge">{counts[tab.id]}</span>}
            </button>
          ))}
        </div>
        <ScanControls
          scope={state.scope} includeHidden={state.includeHidden}
          includeInstances={state.includeInstances} isScanning={state.isScanning}
          onScopeChange={(s) => { actions.setScope(s); send({ type: 'save-settings', settings: { defaultScope: s } }); }}
          onIncludeHiddenChange={(v) => { actions.setIncludeHidden(v); send({ type: 'save-settings', settings: { includeHidden: v } }); }}
          onIncludeInstancesChange={(v) => { actions.setIncludeInstances(v); send({ type: 'save-settings', settings: { includeInstances: v } }); }}
          onScan={handleScan} onCancel={handleCancel}
        />
      </div>

      {state.progress && state.isScanning && <ProgressBar progress={state.progress} />}

      <div class="app__body">
        {renderTabContent(state, handleNavigate, handleSelectNodes, send, selectionRef,
          handleBindTextStyle, handleBindColorVariable, handleBindColorStyle, handleBindEffectStyle)}
      </div>

      {hasResults(state) && (
        <div style={{ flexShrink: 0, borderTop: '1px solid var(--color-border)', padding: '8px 12px', display: 'flex', gap: '4px' }}>
          <button class="action-btn" onClick={() => exportReport(state, 'markdown')}>Export Markdown</button>
          <button class="action-btn" onClick={() => exportReport(state, 'json')}>Export JSON</button>
        </div>
      )}

      {/* StylePicker modal */}
      {state.picker && (
        <StylePicker
          title={pickerTitle}
          items={pickerItems}
          onSelect={handlePickerSelect}
          onClose={actions.closePicker}
        />
      )}

      {state.notification && (
        <div class={`notification notification--${state.notification.level}`}
          onClick={actions.clearNotification}>
          {state.notification.message}
        </div>
      )}
    </div>
  );
}

function hasResults(state: ScanState): boolean {
  return state.typographyGroups.length > 0 || state.colorGroups.length > 0 ||
    state.effectGroups.length > 0 || state.overrideStyleGroups.length > 0;
}

function exportReport(state: ScanState, format: 'json' | 'markdown'): void {
  const data = {
    typographyCount: state.typographyGroups.reduce((s, g) => s + g.count, 0),
    colorCount: state.colorGroups.reduce((s, g) => s + g.count, 0),
    effectCount: state.effectGroups.reduce((s, g) => s + g.count, 0),
    overrideCount: state.overrideStyleGroups.reduce((s, g) => s + g.count, 0) + state.overrideImages.length,
    typographyGroups: state.typographyGroups,
    colorGroups: state.colorGroups,
    effectGroups: state.effectGroups,
    overrideStyleGroups: state.overrideStyleGroups,
    overrideImages: state.overrideImages,
  };

  let content: string;
  if (format === 'json') {
    content = JSON.stringify({
      pluginName: 'Design Lint',
      exportedAt: new Date().toISOString(),
      summary: { typography: data.typographyCount, colors: data.colorCount, effects: data.effectCount, overrides: data.overrideCount },
      ...data,
    }, null, 2);
  } else {
    const lines: string[] = [];
    lines.push('# Design Lint Report');
    lines.push(`*${new Date().toLocaleString()}*\n`);
    const total = data.typographyCount + data.colorCount + data.effectCount + data.overrideCount;
    lines.push(`**${total} issues:** ${data.typographyCount} typography, ${data.colorCount} colors, ${data.effectCount} effects, ${data.overrideCount} overrides\n`);
    if (data.typographyGroups.length > 0) {
      lines.push('## Typography');
      for (const g of data.typographyGroups) lines.push(`- **${g.label}** — ${g.count} nodes (${g.unlinkedCount} unlinked)`);
      lines.push('');
    }
    if (data.colorGroups.length > 0) {
      lines.push('## Colors');
      for (const g of data.colorGroups) lines.push(`- **${g.label}** — ${g.count} nodes (${g.unlinkedCount} unlinked)`);
      lines.push('');
    }
    if (data.effectGroups.length > 0) {
      lines.push('## Effects');
      for (const g of data.effectGroups) lines.push(`- **${g.label}** — ${g.count} nodes (${g.unlinkedCount} unlinked)`);
      lines.push('');
    }
    if (data.overrideStyleGroups.length > 0) {
      lines.push('## Overrides');
      for (const g of data.overrideStyleGroups) lines.push(`- **${g.label}** — ${g.count} overrides`);
      lines.push('');
    }
    content = lines.join('\n');
  }
  const textarea = document.createElement('textarea');
  textarea.value = content;
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  document.body.removeChild(textarea);
}

// ═══ Tab Content Renderers ═══

type BindTextStyle = (groupKey: string, allNodeIds: string[]) => void;
type BindColorVar = (groupKey: string, allNodeIds: string[], property: 'fill' | 'stroke', paintIndex: number) => void;
type BindColorStyleFn = (groupKey: string, allNodeIds: string[], property: 'fill' | 'stroke') => void;
type BindEffectStyleFn = (groupKey: string, allNodeIds: string[]) => void;

function renderTabContent(
  state: ScanState,
  onNavigate: (nodeId: string) => void,
  onSelectAll: (nodeIds: string[]) => void,
  send: (msg: any) => void,
  selectionRef: { current: Map<string, string[]> },
  onBindTextStyle: BindTextStyle,
  onBindColorVar: BindColorVar,
  onBindColorStyle: BindColorStyleFn,
  onBindEffectStyle: BindEffectStyleFn,
) {
  switch (state.activeTab) {
    case 'typography':
      return renderTypography(state, onNavigate, onSelectAll, selectionRef, onBindTextStyle);
    case 'colors':
      return renderColors(state, onNavigate, onSelectAll, selectionRef, onBindColorVar, onBindColorStyle);
    case 'effects':
      return renderEffects(state, onNavigate, onSelectAll, selectionRef, onBindEffectStyle);
    case 'overrides':
      return renderOverrides(state, onNavigate, onSelectAll, selectionRef, send);
  }
}

function renderTypography(
  state: ScanState, onNavigate: (id: string) => void, onSelectAll: (ids: string[]) => void,
  selectionRef: { current: Map<string, string[]> }, onBindTextStyle: BindTextStyle,
) {
  if (state.typographyGroups.length === 0) {
    return (<div class="empty-state"><div class="empty-state__title">Typography</div>
      <div class="empty-state__desc">Scan to find text layers and their font properties. Select scope above and press Scan.</div></div>);
  }
  const fontSummary = state.typographyFonts.length > 0 && (
    <div style={{ marginBottom: '12px', padding: '8px', background: 'var(--color-bg-secondary)', borderRadius: 'var(--radius-md)', fontSize: 'var(--font-size-sm)' }}>
      <strong>{state.typographyFonts.length} font famil{state.typographyFonts.length === 1 ? 'y' : 'ies'}</strong>
      {state.typographyFonts.map(f => (
        <div key={f.family} style={{ marginTop: '4px', color: 'var(--color-text-secondary)' }}>
          {f.family} ({f.totalCount}) — {f.styles.map(s => s.style).join(', ')}
        </div>
      ))}
    </div>
  );
  return (
    <div>
      {fontSummary}
      {state.typographyGroups.map(group => (
        <ResultGroup<TypographyIssue> key={group.key} group={group}
          onSelectAll={onSelectAll}
          onSelectionChange={(ids) => selectionRef.current.set(group.key, ids)}
          renderItem={(item) => (
            <div class="node-item" onClick={() => onNavigate(item.meta.nodeId)}>
              <span class="node-item__name">{item.meta.nodeName}</span>
              {item.textStyleId ? <span class="node-item__badge node-item__badge--linked">styled</span>
                : <span class="node-item__badge">unlinked</span>}
              {item.isMixed && <span class="node-item__badge">mixed</span>}
              <span class="node-item__path">{item.meta.parentPath}</span>
            </div>
          )}
          actions={
            <button class="action-btn action-btn--primary"
              onClick={() => onBindTextStyle(group.key, group.items.map(i => i.meta.nodeId))}>
              Bind to Style...
            </button>
          }
        />
      ))}
    </div>
  );
}

function renderColors(
  state: ScanState, onNavigate: (id: string) => void, onSelectAll: (ids: string[]) => void,
  selectionRef: { current: Map<string, string[]> },
  onBindColorVar: BindColorVar, onBindColorStyle: BindColorStyleFn,
) {
  if (state.colorGroups.length === 0) {
    return (<div class="empty-state"><div class="empty-state__title">Colors</div>
      <div class="empty-state__desc">Scan to find hardcoded colors not linked to styles or variables.</div></div>);
  }
  return (
    <div>
      {state.colorGroups.map(group => {
        const first = group.items[0];
        return (
          <ResultGroup<ColorIssue> key={group.key} group={group}
            onSelectAll={onSelectAll}
            onSelectionChange={(ids) => selectionRef.current.set(group.key, ids)}
            renderItem={(item) => (
              <div class="node-item" onClick={() => onNavigate(item.meta.nodeId)}>
                {item.paintType === 'SOLID' && <span class="color-swatch" style={{ background: item.colorHex }} />}
                <span class="node-item__name">{item.meta.nodeName}</span>
                {(item.styleId || item.variableId) ? <span class="node-item__badge node-item__badge--linked">bound</span>
                  : <span class="node-item__badge">unlinked</span>}
                <span class="node-item__path">{item.property}</span>
              </div>
            )}
            actions={
              <span>
                <button class="action-btn action-btn--primary"
                  onClick={() => onBindColorVar(group.key, group.items.map(i => i.meta.nodeId), first?.property || 'fill', first?.paintIndex ?? 0)}>
                  Bind Variable...
                </button>
                <button class="action-btn" style={{ marginLeft: '4px' }}
                  onClick={() => onBindColorStyle(group.key, group.items.map(i => i.meta.nodeId), first?.property || 'fill')}>
                  Bind Style...
                </button>
              </span>
            }
          />
        );
      })}
    </div>
  );
}

function renderEffects(
  state: ScanState, onNavigate: (id: string) => void, onSelectAll: (ids: string[]) => void,
  selectionRef: { current: Map<string, string[]> }, onBindEffectStyle: BindEffectStyleFn,
) {
  if (state.effectGroups.length === 0) {
    return (<div class="empty-state"><div class="empty-state__title">Effects</div>
      <div class="empty-state__desc">Scan to find effects not linked to effect styles.</div></div>);
  }
  return (
    <div>
      {state.effectGroups.map(group => (
        <ResultGroup<EffectIssue> key={group.key} group={group}
          onSelectAll={onSelectAll}
          onSelectionChange={(ids) => selectionRef.current.set(group.key, ids)}
          renderItem={(item) => (
            <div class="node-item" onClick={() => onNavigate(item.meta.nodeId)}>
              <span class="node-item__name">{item.meta.nodeName}</span>
              {item.effectStyleId ? <span class="node-item__badge node-item__badge--linked">styled</span>
                : <span class="node-item__badge">unlinked</span>}
            </div>
          )}
          actions={
            <button class="action-btn action-btn--primary"
              onClick={() => onBindEffectStyle(group.key, group.items.map(i => i.meta.nodeId))}>
              Bind to Style...
            </button>
          }
        />
      ))}
    </div>
  );
}

function renderOverrides(
  state: ScanState, onNavigate: (id: string) => void, onSelectAll: (ids: string[]) => void,
  selectionRef: { current: Map<string, string[]> }, send: (msg: any) => void,
) {
  const count = state.overrideStyleGroups.reduce((s, g) => s + g.count, 0) + state.overrideImages.length;
  if (count === 0) {
    return (<div class="empty-state"><div class="empty-state__title">Overrides</div>
      <div class="empty-state__desc">Scan to find style overrides in component instances.</div></div>);
  }
  return (
    <div>
      {state.overrideStyleGroups.map(group => (
        <ResultGroup<OverrideIssue> key={group.key} group={group}
          onSelectAll={onSelectAll}
          onSelectionChange={(ids) => selectionRef.current.set(group.key, ids)}
          itemKey={(item) => item.childNodeId + ':' + item.overrideType}
          renderItem={(item) => (
            <div class="node-item" onClick={() => onNavigate(item.childNodeId)}>
              <span class="node-item__name">{item.childNodeName}</span>
              <span class="node-item__badge">{item.overrideType}</span>
              <span class="node-item__path">{item.currentValue}</span>
            </div>
          )}
          actions={
            <button class="action-btn action-btn--primary"
              onClick={() => {
                const selected = selectionRef.current.get(group.key);
                const items = selected && selected.length > 0
                  ? group.items.filter(i => selected.includes(i.childNodeId + ':' + i.overrideType))
                  : group.items;
                send({ type: 'reset-overrides', overrides: items.map(i => ({
                  instanceId: i.instanceId, childNodeId: i.childNodeId, overrideType: i.overrideType,
                })) });
              }}>
              Reset Overrides
            </button>
          }
        />
      ))}
      {state.overrideImages.length > 0 && (
        <div style={{ marginTop: '12px' }}>
          <div style={{ fontSize: 'var(--font-size-sm)', fontWeight: '600', marginBottom: '8px', color: 'var(--color-text-secondary)' }}>
            Image Overrides ({state.overrideImages.length})
          </div>
          {state.overrideImages.map(item => (
            <div class="node-item" key={item.childNodeId} onClick={() => onNavigate(item.childNodeId)}>
              <span class="node-item__name">{item.childNodeName}</span>
              <span class="node-item__badge">image</span>
              <span class="node-item__path">{item.instanceName}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
