import { describe, expect, it } from "vitest";
import { createWhatsAppUrl, WHATSAPP_PHONE } from "@/lib/whatsapp";
import { linkWhatsApp, SITE_CONTATOS } from "@/lib/siteConfig";

describe("WhatsApp do site usa a central do chatbot", () => {
  it("todos os helpers apontam para (66) 99275-2065", () => {
    expect(WHATSAPP_PHONE).toBe("5566992752065");
    expect(createWhatsAppUrl()).toBe("https://wa.me/5566992752065");
    expect(SITE_CONTATOS.whatsappUrl).toBe("https://wa.me/5566992752065");
    const mensagem = "Olá! Tenho interesse no imóvel HR-0128.";
    expect(createWhatsAppUrl(mensagem)).toBe(linkWhatsApp(mensagem));
    expect(new URL(createWhatsAppUrl(mensagem)).searchParams.get("text")).toBe(mensagem);
  });
});