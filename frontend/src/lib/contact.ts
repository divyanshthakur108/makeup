import { site } from '@/content/site';

export const waLink = (text: string = site.whatsappMessage) =>
  `https://wa.me/${site.phone.whatsapp}?text=${encodeURIComponent(text)}`;
export const telLink = `tel:${site.phone.tel}`;
