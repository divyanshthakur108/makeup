import { about } from '@/content/site';
import { useSite } from '@/hooks/useContent';
import { usePageTitle } from '@/hooks/usePageTitle';
import { PageHero } from '@/components/common/PageHero';
import { Photo } from '@/components/common/Photo';
import { Reveal } from '@/components/common/Reveal';
import { SectionHeading } from '@/components/common/SectionHeading';
import { BookingCta } from '@/components/common/Sections';

export default function About() {
  usePageTitle('About');
  const site = useSite();
  const copy = site.about;
  return (
    <>
      <PageHero eyebrow="About" title={copy.heading} text={copy.intro} image="studio-getting-ready" />
      <section className="section container-luxe">
        <div className="grid items-center gap-12 md:grid-cols-2 md:gap-20">
          <div className="relative mx-auto w-full max-w-md">
            <Photo slot={about.image} alt="A professional makeup kit laid out on a vanity" ratio="4/5" demo parallax={4} className="arch" sizes="(min-width:768px) 40vw, 90vw" />
            <div className="pointer-events-none absolute -bottom-4 -right-4 -z-10 h-full w-full arch border border-champagne/50" />
            {site.demoContent && <p className="mt-6 text-center text-xs text-charcoal-muted">Demonstration photograph. A portrait of Monia will appear here.</p>}
          </div>
          <Reveal delay={0.1}>
            <p className="eyebrow">The artist</p>
            <h2 className="display-md mt-3">Makeup that looks like you</h2>
            <div className="gold-rule mt-6" />
            {copy.body.map((p) => (<p key={p} className="mt-5 text-charcoal-soft">{p}</p>))}
          </Reveal>
        </div>
      </section>

      {about.background.length > 0 && (
        <section className="section bg-ivory-deep">
          <div className="container-luxe">
            <SectionHeading eyebrow="Background" title="Professional background" />
            <div className="mx-auto max-w-3xl divide-y divide-champagne/30 border-y border-champagne/30">
              {about.background.map((b) => (
                <div key={b.title} className="grid gap-2 py-6 md:grid-cols-3">
                  <h3 className="font-display text-2xl">{b.title}</h3>
                  <p className="text-charcoal-soft md:col-span-2">{b.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="section bg-blush-light">
        <div className="container-luxe">
          <SectionHeading eyebrow="Philosophy" title="How Monia works" />
          <div className="grid gap-6 md:grid-cols-3">
            {about.philosophy.map((p, i) => (
              <Reveal key={p.title} delay={i * 0.12}>
                <div className="card h-full bg-ivory text-center">
                  <span className="font-display text-5xl text-champagne-dark">{String(i + 1).padStart(2, '0')}</span>
                  <h3 className="display-md mt-3 !text-2xl">{p.title}</h3>
                  <p className="mt-3 text-charcoal-soft">{p.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
      <BookingCta />
    </>
  );
}
