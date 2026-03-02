import { sendToUI } from '../messages';
import { loadAllFontsForNode } from '../utils/font-utils';

/**
 * Bind nodes to a text style.
 */
export async function bindTextStyle(styleId: string, nodeIds: string[]): Promise<void> {
  let affectedCount = 0;
  const errors: string[] = [];

  for (const nodeId of nodeIds) {
    try {
      const node = await figma.getNodeByIdAsync(nodeId);
      if (!node || node.type !== 'TEXT') continue;

      const textNode = node as TextNode;
      await loadAllFontsForNode(textNode);
      await textNode.setTextStyleIdAsync(styleId);
      affectedCount++;
    } catch (err: any) {
      errors.push(`Node ${nodeId}: ${err?.message || 'unknown error'}`);
    }
  }

  sendToUI({
    type: 'action-result',
    action: 'bind-text-style',
    success: errors.length === 0,
    affectedCount,
    errors,
  });
}

/**
 * Bind nodes to a paint (color) style — fill or stroke.
 */
export async function bindColorStyle(
  styleId: string,
  property: 'fill' | 'stroke',
  nodeIds: string[],
): Promise<void> {
  let affectedCount = 0;
  const errors: string[] = [];

  for (const nodeId of nodeIds) {
    try {
      const node = await figma.getNodeByIdAsync(nodeId);
      if (!node) continue;

      if (property === 'fill' && 'fillStyleId' in node) {
        await (node as any).setFillStyleIdAsync(styleId);
        affectedCount++;
      } else if (property === 'stroke' && 'strokeStyleId' in node) {
        await (node as any).setStrokeStyleIdAsync(styleId);
        affectedCount++;
      }
    } catch (err: any) {
      errors.push(`Node ${nodeId}: ${err?.message || 'unknown error'}`);
    }
  }

  sendToUI({
    type: 'action-result',
    action: 'bind-color-style',
    success: errors.length === 0,
    affectedCount,
    errors,
  });
}

/**
 * Bind nodes to an effect style.
 */
export async function bindEffectStyle(styleId: string, nodeIds: string[]): Promise<void> {
  let affectedCount = 0;
  const errors: string[] = [];

  for (const nodeId of nodeIds) {
    try {
      const node = await figma.getNodeByIdAsync(nodeId);
      if (!node || !('effectStyleId' in node)) continue;

      await (node as any).setEffectStyleIdAsync(styleId);
      affectedCount++;
    } catch (err: any) {
      errors.push(`Node ${nodeId}: ${err?.message || 'unknown error'}`);
    }
  }

  sendToUI({
    type: 'action-result',
    action: 'bind-effect-style',
    success: errors.length === 0,
    affectedCount,
    errors,
  });
}
