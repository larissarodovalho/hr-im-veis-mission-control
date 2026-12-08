# Mensagem do WhatsApp com a origem do contato e o imóvel

## O que muda

Toda mensagem pronta que o site abre no WhatsApp passa a terminar com uma linha dizendo de onde o cliente veio. Quando o clique acontece dentro da página de um imóvel, essa linha traz o código e o nome do imóvel, em qualquer botão da página (o link do imóvel, o botão flutuante e o número do rodapé).

Exemplos de como a mensagem chega:

```text
Olá! Meu nome é Maria Silva. Tenho interesse no imóvel HR-0191 · Casa Carpe Diem.
Origem: site HR Imóveis, página do imóvel HR-0191 · Casa Carpe Diem
```

```text
Olá! Meu nome é Maria Silva. Gostaria de conhecer os imóveis da seção Casas.
Origem: site HR Imóveis, página Casas
```

```text
Olá! Meu nome é Maria Silva. Vi a galeria do Mondrian, em Sinop, na página Terrenos da HR Imóveis e gostaria de saber sobre terrenos nesse empreendimento.
Origem: site HR Imóveis, página Terrenos, empreendimento Mondrian
```

## Origem por lugar do site

- Página de imóvel: "página do imóvel CÓDIGO · NOME" (só o nome quando o imóvel não tem código).
- Casas, Apartamentos, Terrenos, Oportunidades, Lançamentos, GI e Venda Conosco: nome da página.
- Galerias de Terrenos e Lançamentos: nome da página mais o empreendimento clicado.
- Busca: "página Busca" (o texto procurado já vai na mensagem).
- Página inicial: "página inicial".
- Botão flutuante e número do rodapé: usam a página em que o cliente está; hoje o rodapé abre o WhatsApp sem nenhuma informação e o flutuante diz apenas "vim pelo site".

## O que não muda

- A caixinha de nome, o número do chatbot e o rodízio continuam iguais.
- O nome continua sendo lido pelo CRM do mesmo jeito.

## Limite

- A origem vai escrita na mensagem; se o cliente apagar o texto antes de enviar, ela não chega.

## Etapas

1. Montar a linha de origem para cada página e acrescentá-la à mensagem no momento do clique.
2. Na página do imóvel, levar código e nome para todos os botões de WhatsApp da página.
3. Testar no computador e no celular: página de imóvel (três botões), uma categoria, uma galeria e a página inicial.

## Detalhes técnicos

- Função pura `origemContato(pathname, detalhe?)` em `src/lib/siteConfig.ts`, com rótulos vindos de `SITE_MENU`; `linkWhatsAppComNome(href, nome, origem)` acrescenta `\nOrigem: site HR Imóveis, …` ao final. Testes em `src/test/siteWhatsapp.test.ts`, incluindo que `nomeDoSite` continua lendo o nome.
- O interceptador de cliques do `SiteLayout` calcula a origem: `pathname` atual, mais o atributo `data-origem-whatsapp` do elemento da página (imóvel em `ImovelDetalhePage`) ou do bloco clicado (empreendimento em `GaleriasEmpreendimentos`), lido com `closest`/`querySelector` no clique.
- Sem mudanças no banco nem no recebimento das mensagens.

## Ideias opcionais

- Gravar essa mesma origem nas observações do cadastro no CRM (além de aparecer na conversa), para o corretor e os relatórios verem de qual página ou imóvel o lead veio.
