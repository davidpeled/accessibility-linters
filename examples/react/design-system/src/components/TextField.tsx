import { useId } from "react";

export interface TextFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete?: string;
}

export function TextField({ label, value, onChange, autoComplete }: TextFieldProps) {
  const id = useId();
  return (
    <div className="ds-text-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        value={value}
        autoComplete={autoComplete}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
