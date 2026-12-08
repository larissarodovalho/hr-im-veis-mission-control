# Trocar o Instagram do site para o perfil da empresa

## O que muda

Os links "instagram" do site hoje abrem o perfil pessoal (@hansrodovalho). Passam a abrir o perfil da empresa:

https://www.instagram.com/hrimoveissinop

Isso vale para os dois lugares onde o link aparece:

- seção de contato da página inicial;
- rodapé de todas as páginas do site.

O link continua abrindo em nova aba. Nada mais muda no site nem no CRM.

## Observação

O endereço enviado traz um código no final (`?jplx=...`), gerado pelo Instagram ao copiar o link de um perfil. Ele não faz parte do endereço do perfil, então fica de fora; o link limpo abre o mesmo perfil.

## Detalhes técnicos

- `src/lib/siteConfig.ts`: alterar `SITE_CONTATOS.instagramUrl` para `https://www.instagram.com/hrimoveissinop/`. `SiteFooter.tsx` e `HomePage.tsx` já leem esse valor, portanto não precisam de edição.
- Atualizar a memória do site público (`design/site-publico-editorial.md`), que ainda registra o perfil antigo.
- Conferir na prévia que os dois links apontam para o novo perfil.
