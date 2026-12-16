import type { ButtonHTMLAttributes } from 'react';

export function Button({ className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={`bg-plum px-8 py-3 text-sm uppercase tracking-widest text-ivory transition hover:bg-champagne ${className}`}
      {...props}
    />
  );
}
