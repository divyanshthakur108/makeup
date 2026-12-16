import { useContact } from '@/hooks/useContent';

/** Call, WhatsApp and Instagram buttons, driven by the admin-managed contact settings. */
export function ContactActions({ dark = false, message, className = '' }: { dark?: boolean; message?: string; className?: string }) {
  const { site, telLink, waLink } = useContact();
  const ghost = dark ? 'border-ivory/60 text-ivory hover:bg-ivory hover:text-charcoal' : '';
  return (
    <div className={`flex flex-wrap items-center gap-3 ${className}`}>
      <a href={telLink} className={`btn-outline ${ghost}`}>Call {site.phone.display}</a>
      <a href={waLink(message)} target="_blank" rel="noopener noreferrer" className={`btn-outline ${ghost}`}>WhatsApp</a>
      <a href={site.instagram.url} target="_blank" rel="noopener noreferrer" className={`btn-outline ${ghost}`}>Instagram</a>
    </div>
  );
}
