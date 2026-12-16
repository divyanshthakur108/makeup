import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { HealthResponse } from '@/types/api';

export const useHealth = () =>
  useQuery({ queryKey: ['health'], queryFn: () => api<HealthResponse>('/health') });
