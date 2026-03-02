import { h } from 'preact';
import { useState, useCallback } from 'preact/hooks';
import type { ResultGroup as ResultGroupType } from '../../types';

interface Props<T> {
  group: ResultGroupType<T>;
  renderItem: (item: T, index: number, selected: boolean) => h.JSX.Element;
  actions?: h.JSX.Element;
  onSelectAll?: (nodeIds: string[]) => void;
  /** Called whenever the set of checked node IDs changes */
  onSelectionChange?: (nodeIds: string[]) => void;
  /** Unique key extractor — defaults to meta.nodeId */
  itemKey?: (item: T) => string;
}

export function ResultGroup<T extends { meta: { nodeId: string } }>({
  group, renderItem, actions, onSelectAll, onSelectionChange, itemKey,
}: Props<T>) {
  const [expanded, setExpanded] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const getKey = itemKey || ((item: T) => item.meta.nodeId);
  const allIds = group.items.map(getKey);
  const allSelected = allIds.length > 0 && allIds.every(id => selectedIds.has(id));

  const updateSelection = useCallback((newSet: Set<string>) => {
    setSelectedIds(newSet);
    if (onSelectionChange) {
      onSelectionChange([...newSet]);
    }
  }, [onSelectionChange]);

  const toggleAll = useCallback((e: Event) => {
    e.stopPropagation();
    const newSet = new Set<string>();
    if (!allSelected) {
      allIds.forEach(id => newSet.add(id));
    }
    updateSelection(newSet);
  }, [allSelected, allIds, updateSelection]);

  const toggleItem = useCallback((id: string, e: Event) => {
    e.stopPropagation();
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    updateSelection(newSet);
  }, [selectedIds, updateSelection]);

  return (
    <div class="result-group">
      <div class="result-group__header" onClick={() => setExpanded(!expanded)}>
        <input
          type="checkbox"
          class="node-item__checkbox"
          checked={allSelected}
          onClick={toggleAll}
          title="Select all in group"
        />
        <span class={`result-group__arrow ${expanded ? 'result-group__arrow--expanded' : ''}`}>
          &#9654;
        </span>
        <span class="result-group__label">{group.label}</span>
        {group.unlinkedCount > 0 && (
          <span class="result-group__count">{group.unlinkedCount} unlinked</span>
        )}
        <span class="result-group__count">{group.count}</span>
      </div>

      {expanded && (
        <div class="result-group__body">
          {group.items.map((item, i) => {
            const id = getKey(item);
            const isSelected = selectedIds.has(id);
            return (
              <div key={id} style={{ display: 'flex', alignItems: 'center' }}>
                <input
                  type="checkbox"
                  class="node-item__checkbox"
                  checked={isSelected}
                  onClick={(e: Event) => toggleItem(id, e)}
                  style={{ marginLeft: '8px', flexShrink: 0 }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  {renderItem(item, i, isSelected)}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {expanded && actions && (
        <div class="result-group__actions">
          {onSelectAll && (
            <button class="action-btn"
              onClick={() => onSelectAll(selectedIds.size > 0 ? [...selectedIds] : allIds)}>
              {selectedIds.size > 0 ? `Select ${selectedIds.size}` : 'Select All'}
            </button>
          )}
          {actions}
        </div>
      )}
    </div>
  );
}
