import { Link } from 'react-router-dom';
import { faqs } from '@/content/site';
import { usePageTitle } from '@/hooks/usePageTitle';
import { PageHero } from '@/components/common/PageHero';
import { Accordion } from '@/components/common/Accordion';

export default function Faq() {
  usePageTitle('FAQ');
  return (
    <>
      <PageHero eyebrow="FAQ" title="Frequently asked questions" />
      <section className="section container-luxe max-w-3xl">
        <Accordion items={faqs} level={2} />
        <div className="mt-14 text-center">
          <p className="lead">Still have a question?</p>
          <Link to="/contact" className="btn-outline mt-6">Contact Monia</Link>
        </div>
      </section>
    </>
  );
}
