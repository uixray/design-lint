import type { TypographyIssue, ResultGroup, FontFamilyInfo, ScanNodeMeta } from '../types';
import { sendToUI } from '../messages';
import { registerScanner } from './orchestrator';
import { buildNodeMeta } from '../utils/node-meta';
import {
  formatLineHeight,
  formatLetterSpacing,
  buildTypographyKey,
  buildTypographyLabel,
} from '../utils/font-utils';

// ═══ Register scanner ═══

registerScanner<TypographyIssue>('typography', {
  analyze: analyzeTextNode,
  isAsync: false,
  buildResults: sendTypographyResults,
});

// ═══ Analyze a single node ═══

function analyzeTextNode(node: SceneNode): TypographyIssue[] {
  if (node.type !== 'TEXT') return [];

  // Skip if lint-ignored
  try {
    if (node.getPluginData('lint-ignore') === 'true') return [];
  } catch { /* node may not support pluginData */ }

  const meta = buildNodeMeta(node);
  const textNode = node as TextNode;

  // Check if the whole node has a single text style
  const textStyleId = textNode.textStyleId;

  // Handle figma.mixed — use getStyledTextSegments for per-segment analysis
  if (
    textNode.fontName === figma.mixed ||
    textStyleId === figma.mixed
  ) {
    return analyzeMixedText(textNode, meta);
  }

  // Simple case: single font across entire node
  return analyzeSingleText(textNode, meta, textStyleId as string);
}

// ═══ Single-font text node ═══

function analyzeSingleText(
  textNode: TextNode,
  meta: ScanNodeMeta,
  styleId: string,
): TypographyIssue[] {
  const fontName = textNode.fontName as FontName;
  const fontSize = textNode.fontSize as number;

  const lh = textNode.lineHeight as LineHeight;
  const ls = textNode.letterSpacing as LetterSpacing;
  const ps = textNode.paragraphSpacing as number;

  return [{
    meta,
    fontFamily: fontName.family,
    fontStyle: fontName.style,
    fontSize,
    lineHeight: formatLineHeight(lh),
    letterSpacing: formatLetterSpacing(ls),
    paragraphSpacing: ps,
    textStyleId: styleId || '',
    textStyleName: '', // will be resolved in postProcess if needed
    isMixed: false,
  }];
}

// ═══ Mixed-font text node ═══

function analyzeMixedText(
  textNode: TextNode,
  meta: ScanNodeMeta,
): TypographyIssue[] {
  const segments = textNode.getStyledTextSegments([
    'fontName', 'fontSize', 'lineHeight', 'letterSpacing', 'textStyleId',
  ]);

  return segments.map((seg, idx) => ({
    meta,
    fontFamily: seg.fontName.family,
    fontStyle: seg.fontName.style,
    fontSize: seg.fontSize,
    lineHeight: formatLineHeight(seg.lineHeight),
    letterSpacing: formatLetterSpacing(seg.letterSpacing),
    paragraphSpacing: 0, // paragraph spacing is node-level, not segment-level
    textStyleId: seg.textStyleId || '',
    textStyleName: '',
    isMixed: true,
    segmentIndex: idx,
  }));
}

// ═══ Group & send results ═══

function sendTypographyResults(items: TypographyIssue[], isPartial: boolean): void {
  // Group by font key
  const groupMap = new Map<string, TypographyIssue[]>();

  for (const item of items) {
    const key = buildTypographyKey(
      item.fontFamily, item.fontStyle, item.fontSize, item.lineHeight,
    );
    const arr = groupMap.get(key);
    if (arr) {
      arr.push(item);
    } else {
      groupMap.set(key, [item]);
    }
  }

  // Build ResultGroup[] sorted by count desc
  const groups: ResultGroup<TypographyIssue>[] = [];
  for (const [key, groupItems] of groupMap) {
    const first = groupItems[0];
    const unlinked = groupItems.filter(i => !i.textStyleId);
    const linked = groupItems.filter(i => !!i.textStyleId);
    const hidden = groupItems.filter(i => i.meta.isHidden);

    groups.push({
      key,
      label: buildTypographyLabel(first.fontFamily, first.fontStyle, first.fontSize, first.lineHeight),
      count: groupItems.length,
      linkedCount: linked.length,
      unlinkedCount: unlinked.length,
      hiddenCount: hidden.length,
      items: groupItems,
    });
  }

  groups.sort((a, b) => b.count - a.count);

  // Build font family summary
  const fontMap = new Map<string, Map<string, Set<string>>>();
  for (const item of items) {
    let familyMap = fontMap.get(item.fontFamily);
    if (!familyMap) {
      familyMap = new Map();
      fontMap.set(item.fontFamily, familyMap);
    }
    let styleSet = familyMap.get(item.fontStyle);
    if (!styleSet) {
      styleSet = new Set();
      familyMap.set(item.fontStyle, styleSet);
    }
    styleSet.add(item.meta.nodeId);
  }

  const fonts: FontFamilyInfo[] = [];
  for (const [family, stylesMap] of fontMap) {
    const styles: Array<{ style: string; count: number }> = [];
    let totalCount = 0;
    const nodeIds = new Set<string>();

    for (const [style, ids] of stylesMap) {
      styles.push({ style, count: ids.size });
      totalCount += ids.size;
      for (const id of ids) nodeIds.add(id);
    }

    styles.sort((a, b) => b.count - a.count);
    fonts.push({
      family,
      styles,
      totalCount,
      nodeIds: [...nodeIds],
    });
  }

  fonts.sort((a, b) => b.totalCount - a.totalCount);

  sendToUI({
    type: 'typography-results',
    fonts,
    groups,
    isPartial,
  });
}
