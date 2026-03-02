import { h } from 'preact';
import type { ScanProgress } from '../../types';

interface Props {
  progress: ScanProgress;
}

const PHASE_LABELS: Record<string, string> = {
  collecting: 'Collecting nodes...',
  analyzing: 'Analyzing...',
  matching: 'Matching to styles...',
  complete: 'Done',
  cancelled: 'Cancelled',
};

export function ProgressBar({ progress }: Props) {
  const { phase, processedNodes, totalNodes, percentage, currentNodeName } = progress;
  if (phase === 'complete' || phase === 'cancelled') return null;

  const label = PHASE_LABELS[phase] || phase;
  const countText = totalNodes > 0 ? `${processedNodes} / ${totalNodes}` : `${processedNodes} nodes`;

  return (
    <div class="progress">
      <div class="progress__bar-track">
        <div class="progress__bar-fill"
          style={{ width: `${Math.max(percentage, phase === 'collecting' ? 0 : 2)}%` }} />
      </div>
      <div class="progress__info">
        <span>{label} {countText}</span>
        {currentNodeName && (
          <span title={currentNodeName}>
            {currentNodeName.length > 25 ? currentNodeName.slice(0, 25) + '...' : currentNodeName}
          </span>
        )}
      </div>
    </div>
  );
}
