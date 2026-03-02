import type { OverrideIssue, ResultGroup } from '../types';
import { sendToUI } from '../messages';
import { registerScanner } from './orchestrator';
import { buildNodeMeta } from '../utils/node-meta';
import { rgbToHex } from '../utils/color-distance';

// ═══ Register scanner ═══

registerScanner<OverrideIssue>('overrides', {
  analyze: analyzeOverrideNode,
  isAsync: true,
  buildResults: sendOverrideResults,
});

// ═══ Analyze a single instance node ═══

async function analyzeOverrideNode(node: SceneNode): Promise<OverrideIssue[]> {
  if (node.type !== 'INSTANCE') return [];

  try {
    if (node.getPluginData('lint-ignore') === 'true') return [];
  } catch { /* skip */ }

  const instance = node as InstanceNode;
  const mainComponent = await instance.getMainComponentAsync();
  if (!mainComponent) return [];

  const meta = buildNodeMeta(node);
  const issues: OverrideIssue[] = [];

  // Compare direct properties of instance children with master component children
  await compareChildren(instance, mainComponent, meta, instance.id, instance.name, mainComponent.name, issues);

  return issues;
}

// ═══ Recursive comparison ═══

async function compareChildren(
  instanceParent: ChildrenMixin & BaseNode,
  masterParent: ChildrenMixin & BaseNode,
  meta: import('../types').ScanNodeMeta,
  instanceId: string,
  instanceName: string,
  mainComponentName: string,
  issues: OverrideIssue[],
): Promise<void> {
  const instanceChildren = instanceParent.children;
  const masterChildren = masterParent.children;

  // Match by index (Figma instances mirror master structure)
  const len = Math.min(instanceChildren.length, masterChildren.length);

  for (let i = 0; i < len; i++) {
    const instChild = instanceChildren[i] as SceneNode;
    const mastChild = masterChildren[i] as SceneNode;

    // Compare fills
    if ('fills' in instChild && 'fills' in mastChild) {
      const instFills = instChild.fills;
      const mastFills = mastChild.fills;
      if (instFills !== figma.mixed && mastFills !== figma.mixed) {
        const instFillArr = instFills as readonly Paint[];
        const mastFillArr = mastFills as readonly Paint[];
        if (!paintsEqual(instFillArr, mastFillArr)) {
          // Check if it's an image fill change
          const hasImage = instFillArr.some(p => p.type === 'IMAGE') || mastFillArr.some(p => p.type === 'IMAGE');
          issues.push({
            meta,
            instanceId,
            instanceName,
            mainComponentName,
            overrideType: hasImage ? 'image' : 'fill',
            propertyName: 'fills',
            currentValue: describePaints(instFillArr),
            masterValue: describePaints(mastFillArr),
            childNodeId: instChild.id,
            childNodeName: instChild.name,
          });
        }
      }
    }

    // Compare strokes
    if ('strokes' in instChild && 'strokes' in mastChild) {
      const instStrokes = instChild.strokes as readonly Paint[];
      const mastStrokes = mastChild.strokes as readonly Paint[];
      if (!paintsEqual(instStrokes, mastStrokes)) {
        issues.push({
          meta,
          instanceId,
          instanceName,
          mainComponentName,
          overrideType: 'stroke',
          propertyName: 'strokes',
          currentValue: describePaints(instStrokes),
          masterValue: describePaints(mastStrokes),
          childNodeId: instChild.id,
          childNodeName: instChild.name,
        });
      }
    }

    // Compare effects
    if ('effects' in instChild && 'effects' in mastChild) {
      const instEffects = instChild.effects as readonly Effect[];
      const mastEffects = mastChild.effects as readonly Effect[];
      if (instEffects.length !== mastEffects.length || !effectsEqual(instEffects, mastEffects)) {
        issues.push({
          meta,
          instanceId,
          instanceName,
          mainComponentName,
          overrideType: 'effect',
          propertyName: 'effects',
          currentValue: `${instEffects.length} effect(s)`,
          masterValue: `${mastEffects.length} effect(s)`,
          childNodeId: instChild.id,
          childNodeName: instChild.name,
        });
      }
    }

    // Compare text style (but NOT text content — that's intentional)
    if (instChild.type === 'TEXT' && mastChild.type === 'TEXT') {
      const instFont = instChild.fontName;
      const mastFont = mastChild.fontName;
      if (instFont !== figma.mixed && mastFont !== figma.mixed) {
        const instF = instFont as FontName;
        const mastF = mastFont as FontName;
        if (instF.family !== mastF.family || instF.style !== mastF.style) {
          issues.push({
            meta,
            instanceId,
            instanceName,
            mainComponentName,
            overrideType: 'textStyle',
            propertyName: 'fontName',
            currentValue: `${instF.family} ${instF.style}`,
            masterValue: `${mastF.family} ${mastF.style}`,
            childNodeId: instChild.id,
            childNodeName: instChild.name,
          });
        }
      }
    }

    // Recurse into children
    if ('children' in instChild && 'children' in mastChild) {
      await compareChildren(
        instChild as ChildrenMixin & BaseNode,
        mastChild as ChildrenMixin & BaseNode,
        meta, instanceId, instanceName, mainComponentName, issues,
      );
    }
  }
}

// ═══ Helpers ═══

function paintsEqual(a: readonly Paint[], b: readonly Paint[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i].type !== b[i].type) return false;
    if (a[i].type === 'SOLID' && b[i].type === 'SOLID') {
      const sa = a[i] as SolidPaint;
      const sb = b[i] as SolidPaint;
      if (sa.color.r !== sb.color.r || sa.color.g !== sb.color.g || sa.color.b !== sb.color.b) return false;
      if ((sa.opacity ?? 1) !== (sb.opacity ?? 1)) return false;
    }
  }
  return true;
}

function effectsEqual(a: readonly Effect[], b: readonly Effect[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i].type !== b[i].type) return false;
    // Simplified comparison — type match is good enough
  }
  return true;
}

function describePaints(paints: readonly Paint[]): string {
  if (paints.length === 0) return 'none';
  return paints.map(p => {
    if (p.type === 'SOLID') {
      return rgbToHex((p as SolidPaint).color.r, (p as SolidPaint).color.g, (p as SolidPaint).color.b);
    }
    if (p.type === 'IMAGE') return '(image)';
    return p.type;
  }).join(', ');
}

// ═══ Group & send results ═══

function sendOverrideResults(items: OverrideIssue[], isPartial: boolean): void {
  // Separate image overrides
  const imageOverrides = items.filter(i => i.overrideType === 'image');
  const styleItems = items.filter(i => i.overrideType !== 'image');

  // Group by main component name
  const groupMap = new Map<string, OverrideIssue[]>();
  for (const item of styleItems) {
    const key = item.mainComponentName;
    const arr = groupMap.get(key);
    if (arr) arr.push(item);
    else groupMap.set(key, [item]);
  }

  const groups: ResultGroup<OverrideIssue>[] = [];
  for (const [key, groupItems] of groupMap) {
    groups.push({
      key,
      label: key,
      count: groupItems.length,
      linkedCount: 0,
      unlinkedCount: groupItems.length,
      hiddenCount: groupItems.filter(i => i.meta.isHidden).length,
      items: groupItems,
    });
  }

  groups.sort((a, b) => b.count - a.count);
  sendToUI({ type: 'override-results', styleOverrides: groups, imageOverrides, isPartial });
}
