import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

export type ImageOverrides = Record<string, { url: string; alt?: string }>;

/** Images the owner has replaced through the admin dashboard (slug -> uploaded file). Empty if none or API unavailable. */
export function useSiteImages() {
  return useQuery({
    queryKey: ['site-images'],
    queryFn: () => api<ImageOverrides>('/images'),
    staleTime: 5 * 60_000,
    retry: false,
  });
}
