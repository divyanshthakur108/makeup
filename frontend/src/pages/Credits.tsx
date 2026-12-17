import { Photo, manifest } from '@/components/common/Photo';
import { PageHero } from '@/components/common/PageHero';
import { usePageTitle } from '@/hooks/usePageTitle';

export default function Credits() {
  usePageTitle('Image credits');
  const rows = Object.entries(manifest);
  return (
    <>
      <PageHero eyebrow="Credits" title="Image credits" text="The photographs on this site are licensed stock images used as demonstration content. They are not Monia’s own work, and the people shown are not Monia." />
      <section className="section container-luxe max-w-4xl">
        <p className="mb-10 text-charcoal-soft">
          All images come from <a className="underline decoration-champagne underline-offset-4" href="https://unsplash.com" target="_blank" rel="noopener noreferrer">Unsplash</a> and are used under the{' '}
          <a className="underline decoration-champagne underline-offset-4" href="https://unsplash.com/license" target="_blank" rel="noopener noreferrer">Unsplash License</a>, which permits free commercial use. They will be replaced with Monia’s own photography.
        </p>
        <ul className="divide-y divide-champagne/30 border-y border-champagne/30">
          {rows.map(([slug, m]) => (
            <li key={slug} className="flex items-center gap-5 py-4">
              <div className="w-16 shrink-0"><Photo slot={slug} ratio="1/1" reveal="none" zoom={false} sizes="64px" /></div>
              <div className="min-w-0 flex-1">
                <p className="font-display text-xl">{m.alt}</p>
                <p className="text-sm text-charcoal-muted">{m.category}</p>
              </div>
              <a className="-my-2 inline-flex min-h-11 shrink-0 items-center text-sm underline decoration-champagne underline-offset-4" href={m.credit.url} target="_blank" rel="noopener noreferrer">{m.credit.photographer}</a>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
