# Mostrar a área útil dos apartamentos no site

## O que encontrei

- O apartamento do exemplo (HR-0246, Apartamento Porto Belo) tem só a "Área útil" preenchida no cadastro: 144,10 m². Área total e área construída estão vazias.
- O site hoje só mostra "terreno" (área total) e "construídos" (área construída). A área útil nunca é exibida, então o cartão fica sem metragem.
- Isso vale para quase todos os apartamentos: dos 22 disponíveis, 19 têm área útil preenchida, e os 19 não têm nenhuma outra área. Por isso nenhum deles mostra metragem.
- A informação já chega ao site; falta apenas exibi-la. Nenhuma mudança no cadastro do CRM é necessária.

## O que vai mudar

1. Cartões dos imóveis (página inicial, Apartamentos e demais abas, busca): a linha de metragem passa a incluir a área útil, por exemplo "144 m² de área útil".
2. Página do imóvel: a ficha de números ganha o item "144 m²  área útil", junto de quartos, suítes, banheiros e vagas.
3. Busca por metragem (ex.: "apartamento acima de 120 m²"): passa a considerar também a área útil, para os apartamentos entrarem no resultado.
4. Prévia do link do imóvel no WhatsApp: a descrição passa a citar a área útil quando for a metragem disponível.

Regras de exibição:

- A área útil aparece em qualquer imóvel que a tenha preenchida, não só em apartamentos; como o cadastro só é preenchido assim nos apartamentos, na prática são eles que mudam.
- Quando o imóvel tem também terreno ou área construída, as três aparecem, na ordem terreno, construídos, área útil.
- O número segue o padrão atual do site, arredondado (144,10 vira 144 m²).
- Nada muda no CRM, nos filtros de bairro, região e valor, nem no restante do site.

## Detalhes técnicos

- `src/lib/siteImoveis.ts`: incluir `area_util` em `ImovelSite` e em `COLUNAS`; `linhaAreas` e `fichaImovel` passam a receber e exibir `area_util` (a página de detalhe já lê `*` de `imoveis_public`, que expõe a coluna).
- `src/lib/siteBusca.ts`: incluir `area_util` na lista de colunas e no cálculo de `areaMin`/`areaMax` (maior entre construída, total e útil).
- `src/lib/siteImovelPrevia.ts`: usar a mesma linha de áreas na descrição da prévia.
- Testes em `src/test/siteImoveis.test.ts` e `src/test/siteBusca.test.ts`: caso de apartamento só com área útil (144,10 → "144 m² de área útil"), caso com as três áreas e busca por metragem mínima.
- Conferir no navegador o cartão do HR-0246 em Apartamentos e a página do imóvel.
