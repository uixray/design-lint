import { sendToUI } from '../messages';
import { hexToRgb } from '../utils/color-distance';

/**
 * Replace a color value across multiple nodes.
 * Uses the immutable copy pattern for fills/strokes.
 */
export async function replaceColor(
  fromHex: string,
  toHex: string,
  property: 'fill' | 'stroke',
  nodeIds: string[],
): Promise<void> {
  let affectedCount = 0;
  const errors: string[] = [];
  const target = hexToRgb(toHex);

  for (const nodeId of nodeIds) {
    try {
      const node = await figma.getNodeByIdAsync(nodeId);
      if (!node) continue;

      if (property === 'fill' && 'fills' in node) {
        const fills = [...(node.fills as readonly Paint[])];
        let changed = false;
        for (let i = 0; i < fills.length; i++) {
          if (fills[i].type === 'SOLID') {
            const solid = fills[i] as SolidPaint;
            const hex = rgbToHexLocal(solid.color.r, solid.color.g, solid.color.b);
            if (hex.toUpperCase() === fromHex.toUpperCase()) {
              fills[i] = { ...solid, color: { r: target.r, g: target.g, b: target.b } };
              changed = true;
            }
          }
        }
        if (changed) {
          (node as GeometryMixin).fills = fills;
          affectedCount++;
        }
      } else if (property === 'stroke' && 'strokes' in node) {
        const strokes = [...(node.strokes as readonly Paint[])];
        let changed = false;
        for (let i = 0; i < strokes.length; i++) {
          if (strokes[i].type === 'SOLID') {
            const solid = strokes[i] as SolidPaint;
            const hex = rgbToHexLocal(solid.color.r, solid.color.g, solid.color.b);
            if (hex.toUpperCase() === fromHex.toUpperCase()) {
              strokes[i] = { ...solid, color: { r: target.r, g: target.g, b: target.b } };
              changed = true;
            }
          }
        }
        if (changed) {
          (node as GeometryMixin).strokes = strokes;
          affectedCount++;
        }
      }
    } catch (err: any) {
      errors.push(`Node ${nodeId}: ${err?.message || 'unknown error'}`);
    }
  }

  sendToUI({
    type: 'action-result',
    action: 'replace-color',
    success: errors.length === 0,
    affectedCount,
    errors,
  });
}

function rgbToHexLocal(r: number, g: number, b: number): string {
  const toHex = (c: number) => Math.round(c * 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}
