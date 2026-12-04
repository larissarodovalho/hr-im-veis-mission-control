# Remover a seção de diferenciais

- Remover o título “diferenciais” e sua lista de todas as páginas individuais de imóveis no site.
- Manter as características cadastradas no CRM, sem apagar ou alterar dados.
- Preservar apresentação, preço, metragens, fotos e contato por WhatsApp; a galeria seguirá diretamente após a apresentação, sem espaço vazio da seção removida.

## Detalhes técnicos
- Retirar o bloco `id="diferenciais"` e a variável local usada exclusivamente por ele em `src/pages/site/ImovelDetalhePage.tsx`.
- Conferir a página do imóvel no computador e no celular, verificando a ausência da seção e a continuidade do conteúdo.