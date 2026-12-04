# Código de cadastro nos imóveis do site

## Alteração
- Mostrar o código real do imóvel cadastrado no CRM, como `HR-0123`, à direita do nome e logo abaixo da foto, conforme a imagem enviada.
- Aplicar o mesmo padrão na seção GI da página inicial, nas categorias e nos resultados da busca, que usam o mesmo cartão de imóvel.
- Preservar fotos, preços, áreas, classificações e links atuais. Não criar nem alterar códigos no CRM.
- No celular, permitir quebra de linha quando necessário, sem sobrepor nome e código. Se o imóvel não tiver código, não inventar um valor.

## Detalhes técnicos
- Incluir `codigo` no tipo `ImovelSite` e nas colunas consultadas pelas listas em `src/lib/siteImoveis.ts`.
- Exibir o campo em `CartaoImovel`, com o alinhamento definido nas classes do site em `src/index.css`, mantendo a identidade visual existente.

## Conferência
- Conferir se o código exibido corresponde ao cadastro do imóvel.
- Verificar a página inicial, uma categoria e a busca no computador e no celular, incluindo títulos longos.
