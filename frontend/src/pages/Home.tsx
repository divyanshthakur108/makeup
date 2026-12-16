import { Reveal } from '@/components/common/Reveal';
import { useHealth } from '@/hooks/useHealth';

export default function Home() {
  const { data, isLoading, error } = useHealth();
  return (
    <section className="mx-auto max-w-3xl px-6 py-24 text-center">
      <Reveal>
        <h1 className="text-6xl text-plum">Monia Makeup Artist</h1>
        <p className="mt-4 text-espresso/70">Project setup verified. UI coming next.</p>
      </Reveal>
      <div className="mt-12 rounded border border-champagne/40 p-6 text-sm" data-testid="api-status">
        <p className="mb-2 uppercase tracking-widest text-champagne">API connection</p>
        {isLoading && 'Checking…'}
        {error && <span className="text-red-700">Backend unreachable: {error.message}</span>}
        {data && <span>{data.service}: {data.status} · database: {data.database}</span>}
      </div>
    </section>
  );
}
