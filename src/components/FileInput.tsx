import type { ChangeEvent } from 'react';

interface FileInputProps {
  label: string;
  name?: string;
  accept?: string;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  error?: string;
  helperText?: string;
}

export default function FileInput({
  label,
  name = 'arquivo',
  accept = 'application/pdf',
  onChange,
  error,
  helperText,
}: FileInputProps) {
  return (
    <div className="mb-3">
      <label htmlFor={name} className="form-label fw-medium">
        {label}
      </label>
      <input
        id={name}
        name={name}
        type="file"
        accept={accept}
        onChange={onChange}
        className={`form-control ${error ? 'is-invalid' : ''}`}
      />
      {helperText && !error && <div className="form-text">{helperText}</div>}
      {error && <div className="invalid-feedback">{error}</div>}
    </div>
  );
}