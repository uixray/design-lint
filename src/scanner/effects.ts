import type { EffectIssue, ResultGroup } from '../types';
import { sendToUI } from '../messages';
import { registerScanner } from './orchestrator';
import { buildNodeMeta } from '../utils/node-meta';
import { rgbToHex } from '../utils/color-distance';

// ═══ Register scanner ═══

registerScanner<EffectIssue>('effects', {
  analyze: analyzeEffectNode,
  isAsync: false,
  buildResults: sendEffectResults,
});

// ═══ Analyze a single node ═══

function analyzeEffectNode(node: SceneNode): EffectIssue[] {
  if (!('effects' in node)) return [];
  const effects = node.effects as readonly Effect[];
  if (effects.length === 0) return [];

  try {
    if (node.getPluginData('lint-ignore') === 'true') return [];
  } catch { /* skip */ }

  const meta = buildNodeMeta(node);
  const effectStyleId = ('effectStyleId' in node) ? (node.effectStyleId as string) || '' : '';
  const issues: EffectIssue[] = [];

  for (let i = 0; i < effects.length; i++) {
    const effect = effects[i];
    if (!effect.visible) continue;

    const summary = summarizeEffect(effect);
    const signature = buildEffectSignature(effect);

    issues.push({
      meta,
      effectIndex: i,
      effectType: effect.type,
      effectSummary: summary,
      effectStyleId,
      effectStyleName: '',
    });
  }

  return issues;
}

// ═══ Effect summary ═══

function summarizeEffect(effect: Effect): string {
  switch (effect.type) {
    case 'DROP_SHADOW':
    case 'INNER_SHADOW': {
      const s = effect as DropShadowEffect;
      const color = rgbToHex(s.color.r, s.color.g, s.color.b);
      const alpha = Math.round((s.color.a ?? 1) * 100);
      const prefix = effect.type === 'DROP_SHADOW' ? 'Drop' : 'Inner';
      return `${prefix} Shadow: ${s.offset.x}x${s.offset.y} blur=${s.radius} spread=${s.spread ?? 0} ${color} ${alpha}%`;
    }
    case 'LAYER_BLUR': {
      const b = effect as BlurEffect;
      return `Layer Blur: ${b.radius}px`;
    }
    case 'BACKGROUND_BLUR': {
      const b = effect as BlurEffect;
      return `Background Blur: ${b.radius}px`;
    }
    default:
      return effect.type;
  }
}

function buildEffectSignature(effect: Effect): string {
  switch (effect.type) {
    case 'DROP_SHADOW':
    case 'INNER_SHADOW': {
      const s = effect as DropShadowEffect;
      const color = rgbToHex(s.color.r, s.color.g, s.color.b);
      return `${effect.type}:${color}:${s.offset.x},${s.offset.y}:${s.radius}:${s.spread ?? 0}`;
    }
    case 'LAYER_BLUR':
    case 'BACKGROUND_BLUR': {
      const b = effect as BlurEffect;
      return `${effect.type}:${b.radius}`;
    }
    default:
      return effect.type;
  }
}

// ═══ Group & send results ═══

function sendEffectResults(items: EffectIssue[], isPartial: boolean): void {
  const groupMap = new Map<string, EffectIssue[]>();

  for (const item of items) {
    const key = item.effectSummary;
    const arr = groupMap.get(key);
    if (arr) arr.push(item);
    else groupMap.set(key, [item]);
  }

  const groups: ResultGroup<EffectIssue>[] = [];
  for (const [key, groupItems] of groupMap) {
    const first = groupItems[0];
    const unlinked = groupItems.filter(i => !i.effectStyleId);
    const linked = groupItems.filter(i => !!i.effectStyleId);
    const hidden = groupItems.filter(i => i.meta.isHidden);

    groups.push({
      key,
      label: first.effectSummary,
      count: groupItems.length,
      linkedCount: linked.length,
      unlinkedCount: unlinked.length,
      hiddenCount: hidden.length,
      items: groupItems,
    });
  }

  groups.sort((a, b) => b.count - a.count);
  sendToUI({ type: 'effect-results', groups, isPartial });
}
