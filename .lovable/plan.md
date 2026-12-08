# Pedir o nome antes de abrir o WhatsApp e levar ao CRM

## Resposta curta

Sim, dá para fazer pedindo só o nome. O telefone chega sozinho quando a mensagem do cliente entra no WhatsApp da empresa, e é nesse momento que o cadastro é criado e distribuído no rodízio, já com o nome que ele digitou no site.

Conferi hoje: o cadastro automático pelo WhatsApp está funcionando (a última mensagem recebida foi registrada às 14h08). Desde 03/12 chegaram apenas 3 conversas novas, por isso há poucos cadastros dessa origem.

## O que muda para o cliente

1. Ele clica em "chamar no whatsapp" em qualquer lugar do site (página inicial, imóveis, categorias, busca, Terrenos, Lançamentos, botão flutuante e rodapé).
2. Abre uma caixinha pequena, na identidade do site, com um único campo: "seu nome".
3. Ao continuar, o WhatsApp abre com a mensagem pronta já começando pelo nome, por exemplo: "Olá! Meu nome é Maria Silva. Tenho interesse no imóvel HR-0191."
4. O nome fica lembrado no aparelho, então ele não precisa digitar de novo no próximo clique.

## O que muda no CRM

- Quando a mensagem chega, o cadastro entra em "Novo Lead" com o nome digitado no site (hoje entra com o nome do perfil do WhatsApp, que muitas vezes é apelido ou vem vazio) e o telefone do WhatsApp.
- A distribuição continua igual: rodízio só entre corretores ativos na fila; cliente que já tem corretor continua com ele.
- Cadastro que já existe não tem o nome trocado.

## Limites que você precisa saber

- O cadastro só é criado quando o cliente envia a mensagem. Se ele digitar o nome, abrir o WhatsApp e desistir sem enviar, não há telefone e nada é cadastrado.
- Se o cliente apagar o nome da mensagem antes de enviar, o cadastro usa o nome do perfil do WhatsApp, como hoje.

## Etapas

1. Criar a caixinha de nome e ligar todos os botões de WhatsApp do site a ela.
2. Incluir o nome no início da mensagem pronta.
3. Fazer o recebimento das mensagens ler o nome do texto e usá-lo no cadastro novo.
4. Testar no computador e no celular e simular a chegada de uma mensagem com nome.

## Detalhes técnicos

- `linkWhatsApp(mensagem, nome?)` em `src/lib/siteConfig.ts` monta o prefixo "Meu nome é …"; limpeza do nome (espaços, 2 a 80 caracteres) em função pura testada.
- Novo componente compartilhado (ex.: `LinkWhatsapp`) usado por `ContatoWhatsapp`, `SiteLayout`, `SiteFooter`, `ImovelDetalhePage`, `CategoriaImoveisPage`, `BuscaPage` e `GaleriasEmpreendimentos`; o botão final da caixinha continua sendo uma âncora nativa (`<a href target="_blank">`), sem `window.open`, para não cair em bloqueador de pop-up. Nome guardado em `localStorage`, lido só no cliente (SSR).
- `supabase/functions/_shared/chatwoot-payload.ts`: nova função pura `nomeDoSite(conteudo)` que extrai o nome do padrão "Meu nome é X." do conteúdo da mensagem recebida (`message_created.content` ou primeira mensagem de `conversation_created`); testes em `src/test`.
- `chatwoot-webhook` passa esse nome em `p_nome` com prioridade sobre `sender.name`. Primeiro passo da implementação: ler `chatwoot_receber_conversa` para confirmar que `p_nome` só é usado ao criar o lead; ajustar por migração apenas se necessário.
- Atualizar a regra do `AGENTS.md` e a memória do site: contato continua sem formulário de lead, mas com a etapa de nome antes da âncora.

## Ideias opcionais

- Marcar esses cadastros com a etiqueta "site" e guardar a página/imóvel de origem nas observações, para diferenciar de quem escreveu direto no WhatsApp.
