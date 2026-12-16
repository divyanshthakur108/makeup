export interface ToastMsg { id: number; kind: 'ok' | 'error'; text: string }
type Listener = (t: ToastMsg) => void;
const listeners = new Set<Listener>();
let next = 1;

export const subscribeToasts = (l: Listener) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
export const toast = (kind: ToastMsg['kind'], text: string) => {
  const t = { id: next++, kind, text };
  listeners.forEach((l) => l(t));
};
