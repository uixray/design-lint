import { sendToUI } from '../messages';
import { loadAllFontsForNode } from '../utils/font-utils';

interface FontReplacement {
  fromFamily: string;
  fromStyle: string;
  toFamily: string;
  toStyle: string;
  nodeIds: string[];
}

/**
 * Replace fonts across nodes. Handles mixed-font text safely via segments.
 */
export async function replaceFont(replacements: FontReplacement[]): Promise<void> {
  let affectedCount = 0;
  const errors: string[] = [];

  for (const rep of replacements) {
    const targetFont: FontName = { family: rep.toFamily, style: rep.toStyle };

    // Pre-load target font
    try {
      await figma.loadFontAsync(targetFont);
    } catch {
      errors.push(`Cannot load font: ${rep.toFamily} ${rep.toStyle}`);
      continue;
    }

    for (const nodeId of rep.nodeIds) {
      try {
        const node = await figma.getNodeByIdAsync(nodeId);
        if (!node || node.type !== 'TEXT') continue;

        const textNode = node as TextNode;

        // Load all current fonts first (required before any text modification)
        await loadAllFontsForNode(textNode);

        if (textNode.fontName === figma.mixed) {
          // Mixed font: replace segment by segment
          const segments = textNode.getStyledTextSegments(['fontName']);
          for (const seg of segments) {
            if (seg.fontName.family === rep.fromFamily && seg.fontName.style === rep.fromStyle) {
              textNode.setRangeFontName(seg.start, seg.end, targetFont);
            }
          }
        } else {
          // Single font: simple replace
          const currentFont = textNode.fontName as FontName;
          if (currentFont.family === rep.fromFamily && currentFont.style === rep.fromStyle) {
            textNode.fontName = targetFont;
          }
        }

        affectedCount++;
      } catch (err: any) {
        errors.push(`Node ${nodeId}: ${err?.message || 'unknown error'}`);
      }
    }
  }

  sendToUI({
    type: 'action-result',
    action: 'replace-font',
    success: errors.length === 0,
    affectedCount,
    errors,
  });
}
