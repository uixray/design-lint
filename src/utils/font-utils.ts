import { FONT_WEIGHT_MAP } from '../constants';

/**
 * Normalize a font style string to a numeric weight.
 * "Bold Italic" → 700, "SemiBold" → 600, "Regular" → 400
 */
export function normalizeWeight(style: string): number {
  // Remove Italic/Oblique suffix for weight matching
  const cleaned = style.replace(/\s*(Italic|Oblique)$/i, '').trim();

  // Direct map lookup
  if (FONT_WEIGHT_MAP[cleaned] !== undefined) {
    return FONT_WEIGHT_MAP[cleaned];
  }

  // Case-insensitive search
  const lower = cleaned.toLowerCase();
  for (const [key, value] of Object.entries(FONT_WEIGHT_MAP)) {
    if (key.toLowerCase() === lower) return value;
  }

  // Fallback: contains check ("Extra Bold" in "ExtraBold Condensed")
  for (const [key, value] of Object.entries(FONT_WEIGHT_MAP)) {
    if (lower.includes(key.toLowerCase())) return value;
  }

  return 400; // Default to Regular
}

/**
 * Check if a font style contains Italic or Oblique.
 */
export function isItalic(style: string): boolean {
  return /italic|oblique/i.test(style);
}

/**
 * Format a lineHeight value to a human-readable string.
 */
export function formatLineHeight(lh: LineHeight): string {
  if (lh.unit === 'AUTO') return 'Auto';
  if (lh.unit === 'PERCENT') return `${Math.round(lh.value)}%`;
  return `${Math.round(lh.value * 10) / 10}px`;
}

/**
 * Format a letterSpacing value to a human-readable string.
 */
export function formatLetterSpacing(ls: LetterSpacing): string {
  if (ls.unit === 'PERCENT') return `${Math.round(ls.value * 10) / 10}%`;
  return `${Math.round(ls.value * 10) / 10}px`;
}

/**
 * Build a grouping key for typography issues.
 * Key: "family / style / size / lineHeight"
 */
export function buildTypographyKey(
  fontFamily: string,
  fontStyle: string,
  fontSize: number,
  lineHeight: string,
): string {
  return `${fontFamily} / ${fontStyle} / ${fontSize} / ${lineHeight}`;
}

/**
 * Build a human-readable label for a typography group.
 */
export function buildTypographyLabel(
  fontFamily: string,
  fontStyle: string,
  fontSize: number,
  lineHeight: string,
): string {
  return `${fontFamily} ${fontStyle} ${fontSize}${lineHeight !== 'Auto' ? ' / ' + lineHeight : ''}`;
}

/**
 * Find the best style match from source style to a list of available target styles.
 * Returns the best-matching style name and confidence level.
 */
export function findBestStyleMatch(
  sourceStyle: string,
  targetStyles: string[],
): { targetStyle: string | null; confidence: 'exact' | 'normalized' | 'weight' | 'closest' | 'none' } {
  if (targetStyles.length === 0) return { targetStyle: null, confidence: 'none' };

  // 1. Exact match
  if (targetStyles.includes(sourceStyle)) {
    return { targetStyle: sourceStyle, confidence: 'exact' };
  }

  // 2. Case-insensitive match
  const sourceLower = sourceStyle.toLowerCase();
  const ciMatch = targetStyles.find(s => s.toLowerCase() === sourceLower);
  if (ciMatch) return { targetStyle: ciMatch, confidence: 'normalized' };

  // 3. Weight match — same numeric weight
  const sourceWeight = normalizeWeight(sourceStyle);
  const sourceItal = isItalic(sourceStyle);

  const weightMatches = targetStyles.filter(s => {
    return normalizeWeight(s) === sourceWeight && isItalic(s) === sourceItal;
  });
  if (weightMatches.length > 0) {
    return { targetStyle: weightMatches[0], confidence: 'weight' };
  }

  // 4. Closest weight (ignore italic mismatch)
  let closestDist = Infinity;
  let closestStyle: string | null = null;
  for (const s of targetStyles) {
    const dist = Math.abs(normalizeWeight(s) - sourceWeight);
    if (dist < closestDist) {
      closestDist = dist;
      closestStyle = s;
    }
  }
  if (closestStyle) {
    return { targetStyle: closestStyle, confidence: 'closest' };
  }

  return { targetStyle: null, confidence: 'none' };
}

/**
 * Load all fonts used in a text node (handles figma.mixed).
 */
export async function loadAllFontsForNode(textNode: TextNode): Promise<void> {
  if (textNode.fontName === figma.mixed) {
    // Get all unique font segments
    const segments = textNode.getStyledTextSegments(['fontName']);
    const loaded = new Set<string>();
    for (const seg of segments) {
      const key = `${seg.fontName.family}::${seg.fontName.style}`;
      if (!loaded.has(key)) {
        await figma.loadFontAsync(seg.fontName);
        loaded.add(key);
      }
    }
  } else {
    await figma.loadFontAsync(textNode.fontName);
  }
}
