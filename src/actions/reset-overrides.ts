import { sendToUI } from '../messages';

interface OverrideTarget {
  instanceId: string;
  childNodeId: string;
  overrideType: string;
}

/**
 * Selectively reset overrides by copying master component properties.
 * Does NOT use resetOverrides() which resets everything including text/images.
 */
export async function resetOverrides(overrides: OverrideTarget[]): Promise<void> {
  let affectedCount = 0;
  const errors: string[] = [];

  for (const target of overrides) {
    try {
      const instanceNode = await figma.getNodeByIdAsync(target.instanceId);
      if (!instanceNode || instanceNode.type !== 'INSTANCE') continue;

      const instance = instanceNode as InstanceNode;
      const mainComponent = await instance.getMainComponentAsync();
      if (!mainComponent) {
        errors.push(`Cannot find master for instance "${instance.name}"`);
        continue;
      }

      const childNode = await figma.getNodeByIdAsync(target.childNodeId);
      if (!childNode) continue;

      // Find matching master child by traversing structure
      const masterChild = findMatchingChild(instance, mainComponent, target.childNodeId);
      if (!masterChild) {
        errors.push(`Cannot find matching master child for "${(childNode as SceneNode).name}"`);
        continue;
      }

      // Reset specific property from master
      switch (target.overrideType) {
        case 'fill':
          if ('fills' in childNode && 'fills' in masterChild) {
            (childNode as GeometryMixin).fills = [...(masterChild.fills as readonly Paint[])];
            affectedCount++;
          }
          break;
        case 'stroke':
          if ('strokes' in childNode && 'strokes' in masterChild) {
            (childNode as GeometryMixin).strokes = [...(masterChild.strokes as readonly Paint[])];
            affectedCount++;
          }
          break;
        case 'effect':
          if ('effects' in childNode && 'effects' in masterChild) {
            (childNode as BlendMixin).effects = [...(masterChild.effects as readonly Effect[])];
            affectedCount++;
          }
          break;
        case 'textStyle':
          if (childNode.type === 'TEXT' && masterChild.type === 'TEXT') {
            const mastFont = masterChild.fontName;
            if (mastFont !== figma.mixed) {
              await figma.loadFontAsync(mastFont as FontName);
              (childNode as TextNode).fontName = mastFont as FontName;
              affectedCount++;
            }
          }
          break;
        case 'image':
          if ('fills' in childNode && 'fills' in masterChild) {
            (childNode as GeometryMixin).fills = [...(masterChild.fills as readonly Paint[])];
            affectedCount++;
          }
          break;
      }
    } catch (err: any) {
      errors.push(`Override reset failed: ${err?.message || 'unknown error'}`);
    }
  }

  sendToUI({
    type: 'action-result',
    action: 'reset-overrides',
    success: errors.length === 0,
    affectedCount,
    errors,
  });
}

/**
 * Find the child in masterComponent that corresponds to childNodeId in the instance.
 * Uses index-based path matching through the tree.
 */
function findMatchingChild(
  instance: InstanceNode,
  masterComponent: ComponentNode,
  targetChildId: string,
): SceneNode | null {
  // Build index path from instance child to instance root
  const path = buildIndexPath(instance, targetChildId);
  if (!path) return null;

  // Walk the same index path in master component
  let current: BaseNode = masterComponent;
  for (const idx of path) {
    if (!('children' in current)) return null;
    const children = (current as ChildrenMixin).children;
    if (idx >= children.length) return null;
    current = children[idx];
  }

  return current as SceneNode;
}

function buildIndexPath(root: BaseNode, targetId: string): number[] | null {
  // DFS to find the target and record index path
  function search(node: BaseNode, path: number[]): number[] | null {
    if (node.id === targetId) return path;
    if ('children' in node) {
      const children = (node as ChildrenMixin).children;
      for (let i = 0; i < children.length; i++) {
        const result = search(children[i], [...path, i]);
        if (result) return result;
      }
    }
    return null;
  }
  return search(root, []);
}
