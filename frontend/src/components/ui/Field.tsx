import { forwardRef, useId, type InputHTMLAttributes } from 'react';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  help?: string;
}

export const Field = forwardRef<HTMLInputElement, Props>(({ label, error, help, className = '', ...rest }, ref) => {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <input
        ref={ref}
        id={id}
        aria-invalid={!!error}
        aria-describedby={error || help ? `${id}-msg` : undefined}
        className={`field ${error ? 'field-error' : ''} ${className}`}
        {...rest}
      />
      {(error || help) && (
        <p id={`${id}-msg`} className={error ? 'error-text' : 'help-text'}>{error ?? help}</p>
      )}
    </div>
  );
});
Field.displayName = 'Field';
