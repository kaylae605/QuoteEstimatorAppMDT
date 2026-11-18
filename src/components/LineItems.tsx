import type { LineItem } from '../types';
import { money, uid } from '../lib/format';
import { Pill } from './ui';
import { XIcon } from './Icons';

/** Read-only list of line items. */
export function LineItemList({ items, size = 14 }: { items: LineItem[]; size?: number }) {
  return (
    <>
      {items.map((li) => (
        <div key={li.id} className="line" style={{ fontSize: size, minHeight: size >= 15 ? 30 : undefined }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
            <span className="truncate">{li.label}</span>
            {li.isNew && (
              <Pill tone="success" round>
                New
              </Pill>
            )}
          </span>
          <span className="line__amount">{money(li.amount)}</span>
        </div>
      ))}
    </>
  );
}

/** Editable list of line items (label + amount, add/remove). */
export function LineItemEditor({
  items,
  onChange,
  markNew = false,
}: {
  items: LineItem[];
  onChange: (items: LineItem[]) => void;
  /** Flag added rows with a "New" pill (used for adjustments). */
  markNew?: boolean;
}) {
  const update = (id: string, patch: Partial<LineItem>) =>
    onChange(items.map((li) => (li.id === id ? { ...li, ...patch } : li)));

  return (
    <div className="stack-8">
      {items.map((li) => (
        <div key={li.id} className="line-edit">
          <input
            className="input"
            value={li.label}
            placeholder="Description"
            aria-label="Line item description"
            onChange={(e) => update(li.id, { label: e.target.value })}
          />
          <div className="money-input">
            <input
              className="input"
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              value={Number.isFinite(li.amount) ? li.amount : ''}
              aria-label="Line item amount"
              onChange={(e) => update(li.id, { amount: e.target.value === '' ? NaN : Number(e.target.value) })}
            />
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-label={`Remove ${li.label || 'line item'}`}
            onClick={() => onChange(items.filter((x) => x.id !== li.id))}
          >
            <XIcon />
          </button>
        </div>
      ))}
      <button
        type="button"
        className="link-btn"
        style={{ alignSelf: 'flex-start' }}
        onClick={() => onChange([...items, { id: uid(), label: '', amount: NaN, isNew: markNew || undefined }])}
      >
        ＋ Add line item
      </button>
    </div>
  );
}

/** Items are valid to send when every row has a label and a non-negative amount. */
export const itemsValid = (items: LineItem[]) =>
  items.length > 0 && items.every((li) => li.label.trim() && Number.isFinite(li.amount) && li.amount >= 0);

/** Strip blank rows before saving. */
export const cleanItems = (items: LineItem[]) =>
  items.filter((li) => li.label.trim() || Number.isFinite(li.amount)).map((li) => ({ ...li, label: li.label.trim() }));
