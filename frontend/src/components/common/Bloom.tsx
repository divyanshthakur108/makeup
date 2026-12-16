export function Bloom({ className = '', opacity = 0.5 }: { className?: string; opacity?: number }) {
  return (
    <svg viewBox="-50 -50 100 100" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="0.6">
      <circle r="46" opacity={opacity} />
      {Array.from({ length: 8 }, (_, i) => (
        <ellipse key={i} cy="-22" rx="9" ry="22" transform={`rotate(${i * 45})`} fill="currentColor" fillOpacity={0.12} opacity={opacity + 0.2} />
      ))}
      <circle r="4" fill="currentColor" />
    </svg>
  );
}
