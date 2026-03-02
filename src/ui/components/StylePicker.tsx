import { h } from 'preact';
import { useState, useMemo } from 'preact/hooks';

export interface PickerItem {
  id: string;
  name: string;
  description?: string;
  colorHex?: string;
}

interface Props {
  title: string;
  items: PickerItem[];
  onSelect: (id: string) => void;
  onClose: () => void;
}

export function StylePicker({ title, items, onSelect, onClose }: Props) {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    if (!search) return items;
    const q = search.toLowerCase();
    return items.filter(i => i.name.toLowerCase().includes(q));
  }, [items, search]);

  return (
    <div class="picker-overlay" onClick={onClose}>
      <div class="picker-modal" onClick={(e) => e.stopPropagation()}>
        <div class="picker-header">
          <span class="picker-title">{title}</span>
          <button class="picker-close" onClick={onClose}>&times;</button>
        </div>

        <div class="picker-search-wrap">
          <input
            class="picker-search"
            type="text"
            placeholder="Search..."
            value={search}
            onInput={(e) => setSearch((e.target as HTMLInputElement).value)}
            autoFocus
          />
        </div>

        <div class="picker-list">
          {filtered.length === 0 && (
            <div class="picker-empty">
              {items.length === 0 ? 'No styles available in this file.' : 'No matches found.'}
            </div>
          )}
          {filtered.map(item => (
            <div
              key={item.id}
              class="picker-item"
              onClick={() => onSelect(item.id)}
            >
              {item.colorHex && (
                <span class="color-swatch" style={{ background: item.colorHex }} />
              )}
              <span class="picker-item__name">{item.name}</span>
              {item.description && (
                <span class="picker-item__desc">{item.description}</span>
              )}
            </div>
          ))}
        </div>

        <div class="picker-footer">
          <button class="action-btn" onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  );
}
