import { Reveal } from './Reveal';

export function SectionHeading({ eyebrow, title, text, align = 'center', light = false }: {
  eyebrow?: string; title: string; text?: string; align?: 'center' | 'left'; light?: boolean;
}) {
  return (
    <Reveal>
      <div className={`mb-12 md:mb-16 ${align === 'center' ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}`}>
        {eyebrow && <p className={`eyebrow ${light ? '!text-champagne-light' : ''}`}>{eyebrow}</p>}
        <h2 className={`display-lg mt-3 ${light ? '!text-ivory' : ''}`}>{title}</h2>
        <div className={`gold-rule mt-6 ${align === 'center' ? 'mx-auto' : ''}`} />
        {text && <p className={`lead mt-6 ${light ? '!text-ivory/75' : ''}`}>{text}</p>}
      </div>
    </Reveal>
  );
}
