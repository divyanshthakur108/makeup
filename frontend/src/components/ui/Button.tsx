import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'gold' | 'outline' | 'ghost';

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button className={`btn-${variant} ${className}`} {...props} />;
}
