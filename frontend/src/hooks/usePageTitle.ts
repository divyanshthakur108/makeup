import { useEffect } from 'react';
import { useSite } from '@/hooks/useContent';

export function usePageTitle(title?: string) {
  const site = useSite();
  useEffect(() => {
    document.title = title ? `${title} | ${site.name}` : `${site.name} | ${site.tagline}`;
  }, [title, site.name, site.tagline]);
}
