import { sendToUI } from '../messages';

/**
 * Bind a color variable to a specific paint on nodes.
 * Uses the immutable copy pattern for Figma paints.
 */
export async function bindColorVariable(
  variableId: string,
  property: 'fill' | 'stroke',
  paintIndex: number,
  nodeIds: string[],
): Promise<void> {
  let affectedCount = 0;
  const errors: string[] = [];

  const variable = await figma.variables.getVariableByIdAsync(variableId);
  if (!variable) {
    sendToUI({
      type: 'action-result',
      action: 'bind-color-variable',
      success: false,
      affectedCount: 0,
      errors: [`Variable ${variableId} not found.`],
    });
    return;
  }

  for (const nodeId of nodeIds) {
    try {
      const node = await figma.getNodeByIdAsync(nodeId);
      if (!node) continue;

      if (property === 'fill' && 'fills' in node) {
        const fills = [...(node.fills as readonly Paint[])];
        if (paintIndex < fills.length && fills[paintIndex].type === 'SOLID') {
          const paint = { ...fills[paintIndex] } as SolidPaint;
          const boundPaint = figma.variables.setBoundVariableForPaint(paint, 'color', variable);
          fills[paintIndex] = boundPaint;
          (node as GeometryMixin).fills = fills;
          affectedCount++;
        }
      } else if (property === 'stroke' && 'strokes' in node) {
        const strokes = [...(node.strokes as readonly Paint[])];
        if (paintIndex < strokes.length && strokes[paintIndex].type === 'SOLID') {
          const paint = { ...strokes[paintIndex] } as SolidPaint;
          const boundPaint = figma.variables.setBoundVariableForPaint(paint, 'color', variable);
          strokes[paintIndex] = boundPaint;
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
    action: 'bind-color-variable',
    success: errors.length === 0,
    affectedCount,
    errors,
  });
}
