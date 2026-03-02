import type { ScanMode, ScanScope, ScanProgress } from '../types';
import { sendToUI } from '../messages';
import { collectNodes, processInChunks, processInChunksAsync, createCancelSignal, type CancelSignal } from './traverse';

let currentSignal: CancelSignal | null = null;

type SyncAnalyzer<T> = (node: SceneNode) => T[];
type AsyncAnalyzer<T> = (node: SceneNode) => Promise<T[]>;

interface ScannerModule<T> {
  analyze: SyncAnalyzer<T> | AsyncAnalyzer<T>;
  isAsync: boolean;
  buildResults: (items: T[], isPartial: boolean) => void;
  postProcess?: (items: T[]) => Promise<void>;
}

const scanners = new Map<ScanMode, ScannerModule<any>>();

export function registerScanner<T>(mode: ScanMode, scanner: ScannerModule<T>): void {
  scanners.set(mode, scanner);
}

export async function startScan(
  mode: ScanMode,
  scope: ScanScope,
  includeHidden: boolean,
  includeInstances: boolean,
): Promise<void> {
  if (currentSignal) currentSignal.cancelled = true;

  const signal = createCancelSignal();
  currentSignal = signal;

  const scanner = scanners.get(mode);
  if (!scanner) {
    sendToUI({ type: 'notification', level: 'error', message: `Scanner for "${mode}" is not registered yet.` });
    return;
  }

  try {
    sendProgress({ phase: 'collecting', processedNodes: 0, totalNodes: 0, currentNodeName: '', percentage: 0 });

    const nodes = await collectNodes(scope, includeHidden, includeInstances, signal, sendProgress);

    if (signal.cancelled) {
      sendProgress({ phase: 'cancelled', processedNodes: 0, totalNodes: 0, currentNodeName: '', percentage: 0 });
      return;
    }

    if (nodes.length === 0) {
      sendToUI({
        type: 'notification',
        level: 'info',
        message: scope === 'selection' ? 'No nodes selected. Select layers to scan.' : 'No scannable nodes found.',
      });
      sendProgress({ phase: 'complete', processedNodes: 0, totalNodes: 0, currentNodeName: '', percentage: 100 });
      return;
    }

    let results: any[];
    if (scanner.isAsync) {
      results = await processInChunksAsync(nodes, scanner.analyze as AsyncAnalyzer<any>, signal, sendProgress, (partial) => scanner.buildResults(partial, true));
    } else {
      results = await processInChunks(nodes, scanner.analyze as SyncAnalyzer<any>, signal, sendProgress, (partial) => scanner.buildResults(partial, true));
    }

    if (signal.cancelled) {
      if (results.length > 0) scanner.buildResults(results, true);
      sendProgress({ phase: 'cancelled', processedNodes: nodes.length, totalNodes: nodes.length, currentNodeName: '', percentage: 100 });
      return;
    }

    if (scanner.postProcess) {
      sendProgress({ phase: 'matching', processedNodes: nodes.length, totalNodes: nodes.length, currentNodeName: '', percentage: 95 });
      await scanner.postProcess(results);
    }

    scanner.buildResults(results, false);
    sendProgress({ phase: 'complete', processedNodes: nodes.length, totalNodes: nodes.length, currentNodeName: '', percentage: 100 });
  } catch (err: any) {
    sendToUI({ type: 'notification', level: 'error', message: `Scan failed: ${err?.message || 'Unknown error'}` });
  } finally {
    if (currentSignal === signal) currentSignal = null;
  }
}

export function cancelScan(): void {
  if (currentSignal) {
    currentSignal.cancelled = true;
    currentSignal = null;
  }
}

function sendProgress(progress: ScanProgress): void {
  sendToUI({ type: 'scan-progress', progress });
}
