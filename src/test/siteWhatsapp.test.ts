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

describe("nome pedido no site antes do WhatsApp", () => {
  it("coloca o nome no início da mensagem e o CRM lê o mesmo nome", async () => {
    const { linkWhatsAppComNome } = await import("@/lib/siteConfig");
    const { nomeDoSite, lerEventoChatwoot } = await import("../../supabase/functions/_shared/chatwoot-payload");
    const href = linkWhatsAppComNome(linkWhatsApp("Olá! Tenho interesse no imóvel HR-0191."), "  Maria   Silva ");
    const mensagem = new URL(href).searchParams.get("text");
    expect(href.startsWith("https://wa.me/5566992752065?text=")).toBe(true);
    expect(mensagem).toBe("Olá! Meu nome é Maria Silva. Tenho interesse no imóvel HR-0191.");
    expect(nomeDoSite(mensagem)).toBe("Maria Silva");

    // Link do rodapé, sem mensagem pronta.
    expect(new URL(linkWhatsAppComNome(SITE_CONTATOS.whatsappUrl, "Dr. João")).searchParams.get("text")).toBe("Olá! Meu nome é Dr João.");

    const sender = { id: 77, name: "Mari 🌸", phone_number: "+5566999990000" };
    const recebida = lerEventoChatwoot({
      event: "message_created", message_type: "incoming", content: mensagem, account: { id: 200290 },
      conversation: { id: 20, inbox_id: 162798, meta: { sender } },
    });
    expect(recebida).toMatchObject({ ok: true, conversa: { nome: "Maria Silva", telefone: "+5566999990000" } });
    const nova = lerEventoChatwoot({
      event: "conversation_created", id: 21, inbox_id: 162798, account: { id: 200290 }, meta: { sender }, messages: [{ content: mensagem }],
    });
    expect(nova).toMatchObject({ ok: true, conversa: { nome: "Maria Silva" } });
  });

  it("sem nome válido o link não muda e o cadastro usa o nome do perfil", async () => {
    const { linkWhatsAppComNome, limparNomeContato } = await import("@/lib/siteConfig");
    const { lerEventoChatwoot } = await import("../../supabase/functions/_shared/chatwoot-payload");
    const original = linkWhatsApp("Olá! Vim pelo site da HR Imóveis e gostaria de atendimento.");
    expect(limparNomeContato(" a ")).toBe("");
    expect(linkWhatsAppComNome(original, " ")).toBe(original);
    const r = lerEventoChatwoot({
      event: "message_created", message_type: "incoming", content: "Olá! Vim pelo site.", account: { id: 200290 },
      conversation: { id: 22, inbox_id: 162798, meta: { sender: { id: 1, name: "Carlos", phone_number: "+5566999990001" } } },
    });
    expect(r).toMatchObject({ ok: true, conversa: { nome: "Carlos" } });
  });
});


describe("origem do contato na mensagem do WhatsApp", () => {
  it("termina a mensagem com a página e, no imóvel, com código e nome", async () => {
    const { linkWhatsAppComNome, origemContato } = await import("@/lib/siteConfig");
    const { nomeDoSite } = await import("../../supabase/functions/_shared/chatwoot-payload");
    const texto = (href: string) => new URL(href).searchParams.get("text");

    expect(origemContato("/imovel/abc", "HR-0191 · Casa Carpe Diem")).toBe("página do imóvel HR-0191 · Casa Carpe Diem");
    expect(origemContato("/casas")).toBe("página Casas");
    expect(origemContato("/gestao-inteligente")).toBe("página GI - Gestão Inteligente");
    expect(origemContato("/lotes", "Mondrian")).toBe("página Terrenos, empreendimento Mondrian");
    expect(origemContato("/")).toBe("página inicial");
    expect(origemContato("/busca")).toBe("página Busca");

    const imovel = texto(linkWhatsAppComNome(
      linkWhatsApp("Olá! Tenho interesse no imóvel HR-0191 · Casa Carpe Diem."), "Maria Silva",
      origemContato("/imovel/abc", "HR-0191 · Casa Carpe Diem")));
    expect(imovel).toBe("Olá! Meu nome é Maria Silva. Tenho interesse no imóvel HR-0191 · Casa Carpe Diem.\nOrigem: site HR Imóveis, página do imóvel HR-0191 · Casa Carpe Diem");
    expect(nomeDoSite(imovel)).toBe("Maria Silva");

    // Rodapé dentro da página do imóvel: sem mensagem própria, mas com o imóvel na origem.
    expect(texto(linkWhatsAppComNome(SITE_CONTATOS.whatsappUrl, "Maria Silva", origemContato("/imovel/abc", "HR-0191 · Casa Carpe Diem"))))
      .toBe("Olá! Meu nome é Maria Silva.\nOrigem: site HR Imóveis, página do imóvel HR-0191 · Casa Carpe Diem");
  });
});


describe("origem lida pelo CRM", () => {
  it("lê a página e o imóvel da mensagem montada pelo site", async () => {
    const { linkWhatsAppComNome, origemContato } = await import("@/lib/siteConfig");
    const { lerEventoChatwoot, origemDoSite } = await import("../../supabase/functions/_shared/chatwoot-payload");
    const texto = (href: string) => new URL(href).searchParams.get("text");
    const imovel = texto(linkWhatsAppComNome(linkWhatsApp("Olá! Tenho interesse no imóvel HR-0191 · Casa Carpe Diem."), "Maria Silva",
      origemContato("/imovel/abc", "HR-0191 · Casa Carpe Diem")));
    const r = lerEventoChatwoot({
      event: "message_created", message_type: "incoming", content: imovel, account: { id: 200290 },
      conversation: { id: 30, inbox_id: 162798, meta: { sender: { id: 5, name: "Mari", phone_number: "+5566999990002" } } },
    });
    expect(r).toMatchObject({ ok: true, conversa: {
      nome: "Maria Silva", origem: "página do imóvel HR-0191 · Casa Carpe Diem", imovel: "HR-0191 · Casa Carpe Diem",
    } });
    const casas = texto(linkWhatsAppComNome(SITE_CONTATOS.whatsappUrl, "Maria Silva", origemContato("/casas")));
    expect(origemDoSite(casas)).toEqual({ origem: "página Casas", imovel: null });
    expect(origemDoSite("Oi, quero falar com um corretor")).toEqual({ origem: null, imovel: null });
  });
});
