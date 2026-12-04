import { SITE_CONTATOS } from "@/lib/siteConfig";

export const WHATSAPP_PHONE = new URL(SITE_CONTATOS.whatsappUrl).pathname.slice(1);

export function createWhatsAppUrl(message?: string) {
  const base = `https://wa.me/${WHATSAPP_PHONE}`;
  if (!message) return base;
  return `${base}?text=${encodeURIComponent(message)}`;
}

// Mantido por compatibilidade — não faz nada.
// O <a target="_blank" href={createWhatsAppUrl(...)}> já abre nativamente,
// sem ser bloqueado por pop-up blocker.
export function openWhatsApp(_event?: unknown, _message?: string) {
  return;
}
