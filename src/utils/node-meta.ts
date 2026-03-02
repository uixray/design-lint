import type { ScanNodeMeta } from '../types';
import { isTrulyVisible, isInsideInstance, getParentPath, getPageName } from './visibility';

export function buildNodeMeta(node: SceneNode): ScanNodeMeta {
  return {
    nodeId: node.id,
    nodeName: node.name,
    nodeType: node.type,
    pageName: getPageName(node),
    parentPath: getParentPath(node),
    isHidden: !isTrulyVisible(node),
    isInsideInstance: isInsideInstance(node),
  };
}
