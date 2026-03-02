import { h } from 'preact';
import type { ScanScope } from '../../types';

interface Props {
  scope: ScanScope;
  includeHidden: boolean;
  includeInstances: boolean;
  isScanning: boolean;
  onScopeChange: (scope: ScanScope) => void;
  onIncludeHiddenChange: (v: boolean) => void;
  onIncludeInstancesChange: (v: boolean) => void;
  onScan: () => void;
  onCancel: () => void;
}

export function ScanControls({
  scope, includeHidden, includeInstances, isScanning,
  onScopeChange, onIncludeHiddenChange, onIncludeInstancesChange,
  onScan, onCancel,
}: Props) {
  return (
    <div class="scan-controls">
      <div class="scope-row">
        {(['selection', 'page', 'document'] as ScanScope[]).map(s => (
          <label key={s}>
            <input type="radio" name="scope" checked={scope === s}
              onChange={() => onScopeChange(s)} disabled={isScanning} />
            {s.charAt(0).toUpperCase() + s.slice(1)}
          </label>
        ))}
      </div>
      <div class="options-row">
        <label>
          <input type="checkbox" checked={includeHidden}
            onChange={(e) => onIncludeHiddenChange((e.target as HTMLInputElement).checked)}
            disabled={isScanning} />
          Hidden layers
        </label>
        <label>
          <input type="checkbox" checked={includeInstances}
            onChange={(e) => onIncludeInstancesChange((e.target as HTMLInputElement).checked)}
            disabled={isScanning} />
          Inside instances
        </label>
      </div>
      {isScanning ? (
        <button class="scan-btn scan-btn--stop" onClick={onCancel}>Stop Scan</button>
      ) : (
        <button class="scan-btn" onClick={onScan}>Scan</button>
      )}
    </div>
  );
}
