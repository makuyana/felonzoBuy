const FALLBACK = 'mailto:hello@felonzobuy.co.za?subject=FelonzoBuy%20feedback';

/**
 * Settings → Send feedback.
 * EXPO_PUBLIC_FEEDBACK_URL wins (a mailto: or https://wa.me/ link).
 * Otherwise a WhatsApp number or an email address is turned into a link.
 * With none of those set, the fallback mailbox is used.
 */
export function feedbackUrl(): string {
  const direct = process.env.EXPO_PUBLIC_FEEDBACK_URL?.trim();
  if (direct) return direct;

  const whatsapp = process.env.EXPO_PUBLIC_FEEDBACK_WHATSAPP?.replace(/\D/g, '');
  if (whatsapp) {
    return `https://wa.me/${whatsapp}?text=${encodeURIComponent('FelonzoBuy feedback')}`;
  }

  const email = process.env.EXPO_PUBLIC_FEEDBACK_EMAIL?.trim();
  if (email && email.includes('@')) {
    return `mailto:${email}?subject=${encodeURIComponent('FelonzoBuy feedback')}`;
  }

  return FALLBACK;
}
