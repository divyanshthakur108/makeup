import { Link } from 'react-router-dom';
import { usePageTitle } from '@/hooks/usePageTitle';
import { Bloom } from '@/components/common/Bloom';

export default function NotFound() {
  usePageTitle('Page not found', { noindex: true });
  return (
    <section className="container-luxe py-28 text-center">
      <Bloom className="mx-auto w-20 text-champagne" />
      <h1 className="display-lg mt-8">This page can’t be found</h1>
      <Link to="/" className="btn-primary mt-8">Back to home</Link>
    </section>
  );
}
