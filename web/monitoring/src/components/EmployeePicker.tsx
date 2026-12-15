import { useId, useState } from 'react';
import { CloseIcon } from '@wfh/shared';
import { useDebounced, useEmployee, useEmployees } from '../queries';

/** Search-as-you-type employee filter. Shows the chosen employee as a chip with a clear button. */
export function EmployeePicker({ value, onChange }: { value?: number; onChange(id: number | undefined): void }) {
  const id = useId();
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const search = useDebounced(text.trim());
  const results = useEmployees({ search: search || undefined, page: 1, limit: 8 });
  const selected = useEmployee(value);

  if (value) {
    return (
      <div className="field">
        <span className="field-label">Employee</span>
        <div className="chip">
          <span className="truncate">
            {selected.data ? <>{selected.data.fullname} <span className="muted mono">{selected.data.nip}</span></> : `Employee ${value}`}
          </span>
          <button type="button" className="icon-btn" onClick={() => onChange(undefined)} aria-label="Clear employee filter">
            <CloseIcon />
          </button>
        </div>
      </div>
    );
  }

  const items = results.data?.items ?? [];
  return (
    <div className="field picker">
      <label htmlFor={id}>Employee</label>
      <input
        id={id}
        type="search"
        role="combobox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        placeholder="All employees"
        value={text}
        onChange={(e) => { setText(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
      />
      {open && (
        <ul id={`${id}-list`} role="listbox" className="picker-list">
          {items.map((e) => (
            <li key={e.id} role="option" aria-selected={false}>
              <button type="button" onMouseDown={(ev) => ev.preventDefault()} onClick={() => { onChange(e.id); setText(''); setOpen(false); }}>
                <span className="truncate">{e.fullname}</span>
                <span className="muted mono small">{e.nip}</span>
              </button>
            </li>
          ))}
          {results.isSuccess && items.length === 0 && <li className="picker-empty muted">No matches</li>}
        </ul>
      )}
    </div>
  );
}
