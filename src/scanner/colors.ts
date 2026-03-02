import type { ColorIssue, ResultGroup } from '../types';
import { sendToUI } from '../messages';
import { registerScanner } from './orchestrator';
import { buildNodeMeta } from '../utils/node-meta';
import { rgbToHex } from '../utils/color-distance';

// ═══ Register scanner ═══

registerScanner<ColorIssue>('colors', {
  analyze: analyzeColorNode,
  isAsync: false,
  buildResults: sendColorResults,
});

// ═══ Analyze a single node for color issues ═══

function analyzeColorNode(node: SceneNode): ColorIssue[] {
  // Skip if lint-ignored
  try {
    if (node.getPluginData('lint-ignore') === 'true') return [];
  } catch { /* skip */ }

  const issues: ColorIssue[] = [];
  const meta = buildNodeMeta(node);

  // Check fills
  if ('fills' in node && node.fills !== figma.mixed) {
    const fills = node.fills as readonly Paint[];
    const fillStyleId = ('fillStyleId' in node) ? node.fillStyleId : '';

    for (let i = 0; i < fills.length; i++) {
      const paint = fills[i];
      if (!paint.visible) continue;

      if (paint.type === 'SOLID') {
        const hex = rgbToHex(paint.color.r, paint.color.g, paint.color.b);
        const opacity = paint.opacity ?? 1;

        // Check if bound to variable
        let variableId = '';
        let variableName = '';
        if ('boundVariables' in node) {
          const bv = (node as any).boundVariables;
          if (bv?.fills && bv.fills[i]) {
            variableId = bv.fills[i].id || '';
          }
        }

        issues.push({
          meta,
          property: 'fill',
          paintIndex: i,
          colorHex: hex,
          opacity,
          paintType: 'SOLID',
          styleId: (typeof fillStyleId === 'string' ? fillStyleId : '') || '',
          styleName: '',
          variableId,
          variableName,
        });
      } else if (paint.type === 'GRADIENT_LINEAR' || paint.type === 'GRADIENT_RADIAL' ||
                 paint.type === 'GRADIENT_ANGULAR' || paint.type === 'GRADIENT_DIAMOND') {
        issues.push({
          meta,
          property: 'fill',
          paintIndex: i,
          colorHex: '(gradient)',
          opacity: paint.opacity ?? 1,
          paintType: paint.type,
          styleId: (typeof fillStyleId === 'string' ? fillStyleId : '') || '',
          styleName: '',
          variableId: '',
          variableName: '',
        });
      }
      // Skip IMAGE paints
    }
  }

  // Check strokes
  if ('strokes' in node) {
    const strokes = node.strokes as readonly Paint[];
    const strokeStyleId = ('strokeStyleId' in node) ? node.strokeStyleId : '';

    for (let i = 0; i < strokes.length; i++) {
      const paint = strokes[i];
      if (!paint.visible) continue;

      if (paint.type === 'SOLID') {
        const hex = rgbToHex(paint.color.r, paint.color.g, paint.color.b);
        const opacity = paint.opacity ?? 1;

        let variableId = '';
        let variableName = '';
        if ('boundVariables' in node) {
          const bv = (node as any).boundVariables;
          if (bv?.strokes && bv.strokes[i]) {
            variableId = bv.strokes[i].id || '';
          }
        }

        issues.push({
          meta,
          property: 'stroke',
          paintIndex: i,
          colorHex: hex,
          opacity,
          paintType: 'SOLID',
          styleId: (typeof strokeStyleId === 'string' ? strokeStyleId : '') || '',
          styleName: '',
          variableId,
          variableName,
        });
      }
    }
  }

  return issues;
}

// ═══ Group & send results ═══

function sendColorResults(items: ColorIssue[], isPartial: boolean): void {
  const groupMap = new Map<string, ColorIssue[]>();

  for (const item of items) {
    // Group by hex:opacity:property
    const key = `${item.colorHex}:${item.opacity}:${item.property}`;
    const arr = groupMap.get(key);
    if (arr) arr.push(item);
    else groupMap.set(key, [item]);
  }

  const groups: ResultGroup<ColorIssue>[] = [];
  for (const [key, groupItems] of groupMap) {
    const first = groupItems[0];
    const unlinked = groupItems.filter(i => !i.styleId && !i.variableId);
    const linked = groupItems.filter(i => !!i.styleId || !!i.variableId);
    const hidden = groupItems.filter(i => i.meta.isHidden);

    const opacityStr = first.opacity < 1 ? ` (${Math.round(first.opacity * 100)}%)` : '';
    const propLabel = first.property === 'fill' ? 'Fill' : 'Stroke';

    groups.push({
      key,
      label: `${first.colorHex}${opacityStr} — ${propLabel}`,
      count: groupItems.length,
      linkedCount: linked.length,
      unlinkedCount: unlinked.length,
      hiddenCount: hidden.length,
      items: groupItems,
    });
  }

  groups.sort((a, b) => b.count - a.count);

  sendToUI({ type: 'color-results', groups, isPartial });
}
