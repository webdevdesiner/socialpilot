type SwitchProps = {
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  label?: string;
  id?: string;
};

export function Switch({ checked, onChange, disabled, label, id }: SwitchProps) {
  return (
    <label
      htmlFor={id}
      className={`inline-flex min-h-12 cursor-pointer items-center gap-3 ${disabled ? 'opacity-50' : ''}`}
    >
      <span className="relative inline-flex h-8 w-14 shrink-0 items-center">
        <input
          id={id}
          type="checkbox"
          className="peer sr-only"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span className="absolute inset-0 rounded-full bg-slate-200 transition peer-checked:bg-success peer-focus-visible:ring-2 peer-focus-visible:ring-brand/40" />
        <span className="absolute left-1 h-6 w-6 rounded-full bg-white shadow transition peer-checked:translate-x-6" />
      </span>
      {label && <span className="text-base text-ink">{label}</span>}
    </label>
  );
}