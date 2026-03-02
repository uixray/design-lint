import type { ScanScope, ScanProgress } from '../types';
import { CHUNK_SIZE, SKIP_NODE_TYPES } from '../constants';
import { isTrulyVisible, isInsideInstance } from '../utils/visibility';

function yieldToMain(): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, 0));
}

export interface CancelSignal {
  cancelled: boolean;
}

export function createCancelSignal(): CancelSignal {
  return { cancelled: false };
}

/**
 * Collect all scannable nodes from given scope using DFS with chunked yield.
 */
export async function collectNodes(
  scope: ScanScope,
  includeHidden: boolean,
  includeInstances: boolean,
  signal: CancelSignal,
  onProgress: (progress: ScanProgress) => void,
): Promise<SceneNode[]> {
  const result: SceneNode[] = [];

  let roots: readonly SceneNode[];
  switch (scope) {
    case 'selection':
      roots = figma.currentPage.selection;
      if (roots.length === 0) return [];
      break;
    case 'page':
      roots = figma.currentPage.children;
      break;
    case 'document':
      await figma.loadAllPagesAsync();
      const allRoots: SceneNode[] = [];
      for (const page of figma.root.children) {
        for (const child of page.children) {
          allRoots.push(child);
        }
      }
      roots = allRoots;
      break;
  }

  const stack: SceneNode[] = [...roots].reverse();
  let processed = 0;

  while (stack.length > 0) {
    if (signal.cancelled) break;

    const node = stack.pop()!;
    if (SKIP_NODE_TYPES.has(node.type)) continue;
    if (!includeHidden && !isTrulyVisible(node)) continue;
    if (!includeInstances && isInsideInstance(node)) continue;

    result.push(node);
    processed++;

    if ('children' in node) {
      const children = node.children;
      for (let i = children.length - 1; i >= 0; i--) {
        stack.push(children[i] as SceneNode);
      }
    }

    if (processed % CHUNK_SIZE === 0) {
      onProgress({
        phase: 'collecting',
        processedNodes: processed,
        totalNodes: 0,
        currentNodeName: node.name,
        percentage: 0,
      });
      await yieldToMain();
    }
  }

  return result;
}

/**
 * Process nodes in chunks with a synchronous analyzer, yielding periodically.
 */
export async function processInChunks<T>(
  nodes: SceneNode[],
  analyzer: (node: SceneNode) => T[],
  signal: CancelSignal,
  onProgress: (progress: ScanProgress) => void,
  onPartialResults?: (items: T[]) => void,
): Promise<T[]> {
  const allResults: T[] = [];
  const total = nodes.length;

  for (let i = 0; i < total; i++) {
    if (signal.cancelled) break;

    const node = nodes[i];
    try {
      const items = analyzer(node);
      if (items.length > 0) allResults.push(...items);
    } catch { /* node may have been removed */ }

    if ((i + 1) % CHUNK_SIZE === 0 || i === total - 1) {
      const percentage = Math.round(((i + 1) / total) * 100);
      onProgress({
        phase: 'analyzing',
        processedNodes: i + 1,
        totalNodes: total,
        currentNodeName: node.name,
        percentage,
      });
      if (onPartialResults && allResults.length > 0) {
        onPartialResults([...allResults]);
      }
      await yieldToMain();
    }
  }

  return allResults;
}

/**
 * Process nodes in chunks with an async analyzer.
 */
export async function processInChunksAsync<T>(
  nodes: SceneNode[],
  analyzer: (node: SceneNode) => Promise<T[]>,
  signal: CancelSignal,
  onProgress: (progress: ScanProgress) => void,
  onPartialResults?: (items: T[]) => void,
): Promise<T[]> {
  const allResults: T[] = [];
  const total = nodes.length;

  for (let i = 0; i < total; i++) {
    if (signal.cancelled) break;

    const node = nodes[i];
    try {
      const items = await analyzer(node);
      if (items.length > 0) allResults.push(...items);
    } catch { /* skip */ }

    if ((i + 1) % CHUNK_SIZE === 0 || i === total - 1) {
      const percentage = Math.round(((i + 1) / total) * 100);
      onProgress({
        phase: 'analyzing',
        processedNodes: i + 1,
        totalNodes: total,
        currentNodeName: node.name,
        percentage,
      });
      if (onPartialResults && allResults.length > 0) {
        onPartialResults([...allResults]);
      }
      await yieldToMain();
    }
  }

  return allResults;
}
