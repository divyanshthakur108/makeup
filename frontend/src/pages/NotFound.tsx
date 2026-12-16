import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <section className="mx-auto max-w-3xl px-6 py-24 text-center">
      <h1 className="text-6xl text-plum">404</h1>
      <Link to="/" className="mt-6 inline-block underline">Back home</Link>
    </section>
  );
}
