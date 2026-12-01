import { useMemo, useState } from 'react';
import { soLabel, soMatches, type SoOption } from '../shared/so';

type Option = Pick<SoOption, 'code' | 'name'>;

function display(option: Option): string {
  return option.code ? soLabel(option) : option.name;
}

interface CommonProps {
  label: string;
  options: SoOption[];
  placeholder?: string;
  hint?: string;
  required?: boolean;
  disabled?: boolean;
  /** Opsi pertama bertanda "Semua SO" (kode kosong). */
  emptyLabel?: string;
}

export function SoSelect({
  label,
  options,
  value,
  onChange,
  placeholder = 'Cari kode atau nama SO...',
  hint,
  required,
  disabled,
  emptyLabel,
}: CommonProps & { value: string; onChange: (code: string) => void }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);

  const allOptions = useMemo<Option[]>(
    () => (emptyLabel ? [{ code: '', name: emptyLabel }, ...options] : options),
    [emptyLabel, options],
  );
  const selected = options.find((s) => s.code === value);
  const filtered = allOptions.filter((s) => !s.code || soMatches(s, query));

  function handleInput(text: string) {
    setQuery(text);
    setOpen(true);
    if (!text.trim()) {
      onChange('');
      return;
    }
    const exact = allOptions.find((s) => s.code === text || display(s) === text);
    onChange(exact?.code ?? '');
  }

  function pick(option: Option) {
    onChange(option.code);
    setQuery('');
    setOpen(false);
  }

  return (
    <div className="relative">
      <label className="mb-1 block text-sm font-medium text-slate-700">
        {label}{required && <span className="text-red-500"> *</span>}
      </label>
      <input
        className="input"
        value={open ? query : selected ? soLabel(selected) : emptyLabel && !value ? emptyLabel : ''}
        placeholder={placeholder}
        disabled={disabled}
        required={required}
        autoComplete="off"
        onFocus={() => { setOpen(true); setQuery(''); }}
        onChange={(e) => handleInput(e.target.value)}
        onBlur={() => {
          if (!value && query) setQuery('');
          window.setTimeout(() => setOpen(false), 120);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && filtered.length) {
            e.preventDefault();
            pick(filtered[0]);
          }
          if (e.key === 'Escape') setOpen(false);
        }}
      />
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
      {open && !disabled && (
        <div className="absolute z-30 mt-1 max-h-60 w-full overflow-auto rounded-lg border border-slate-200 bg-white shadow-lg">
          {filtered.length === 0 ? (
            <div className="px-3 py-2 text-sm text-slate-400">SO tidak ditemukan</div>
          ) : (
            filtered.map((option) => (
              <button
                key={option.code || '__all__'}
                type="button"
                className={`block w-full px-3 py-2 text-left text-sm hover:bg-slate-50 ${
                  option.code === value ? 'bg-brand-50 font-semibold text-brand-700' : 'text-slate-700'
                }`}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(option)}
              >
                {display(option)}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export function SoMultiSelect({
  label,
  options,
  value,
  onChange,
  placeholder = 'Cari kode atau nama SO...',
  hint,
  disabled,
}: CommonProps & { value: string[]; onChange: (codes: string[]) => void }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);

  const selected = value
    .map((code) => options.find((s) => s.code === code))
    .filter((s): s is SoOption => !!s);
  const filtered = options.filter((s) => soMatches(s, query));

  function toggle(option: SoOption) {
    const next = value.includes(option.code)
      ? value.filter((c) => c !== option.code)
      : [...value, option.code];
    onChange(next);
    setQuery('');
  }

  return (
    <div className="relative">
      <label className="mb-1 block text-sm font-medium text-slate-700">{label}</label>
      <div className="flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-white p-2">
        {selected.map((s) => (
          <button
            key={s.code}
            type="button"
            className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-1 text-xs font-medium text-brand-700"
            onClick={() => toggle(s)}
            title="Klik untuk menghapus"
          >
            {soLabel(s)} <span aria-hidden>×</span>
          </button>
        ))}
        <input
          className="min-w-[180px] flex-1 border-0 bg-transparent p-1 text-sm outline-none"
          value={query}
          placeholder={placeholder}
          disabled={disabled}
          autoComplete="off"
          onFocus={() => setOpen(true)}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          onBlur={() => window.setTimeout(() => setOpen(false), 120)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && filtered.length) {
              e.preventDefault();
              toggle(filtered[0]);
            }
            if (e.key === 'Escape') setOpen(false);
          }}
        />
      </div>
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
      {open && !disabled && (
        <div className="absolute z-30 mt-1 max-h-60 w-full overflow-auto rounded-lg border border-slate-200 bg-white shadow-lg">
          {filtered.length === 0 ? (
            <div className="px-3 py-2 text-sm text-slate-400">SO tidak ditemukan</div>
          ) : (
            filtered.map((option) => (
              <button
                key={option.code}
                type="button"
                className={`block w-full px-3 py-2 text-left text-sm hover:bg-slate-50 ${
                  value.includes(option.code) ? 'bg-brand-50 font-semibold text-brand-700' : 'text-slate-700'
                }`}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => toggle(option)}
              >
                {soLabel(option)}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
