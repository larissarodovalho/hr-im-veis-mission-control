# Alinhar nomes e códigos dos imóveis

## Correção
O formato atual permite que o código passe para uma linha abaixo quando o nome é longo, como na imagem enviada.

- Manter o nome à esquerda e o código à direita, alinhado com a primeira linha do nome.
- Reservar espaço próprio para o código: nomes longos quebram apenas na coluna do nome, sem empurrar o código para baixo.
- Padronizar o espaço dos títulos para duas linhas, alinhando as informações seguintes entre imóveis com nomes curtos e longos; nomes maiores continuam completos, sem sobreposição.
- Aplicar nas listas da página inicial, categorias e busca, preservando fotos e dados do CRM.

## Detalhes técnicos
Trocar o alinhamento flexível de `.site-card-identificacao` por duas colunas (`minmax(0, 1fr)` e `auto`), com alinhamento superior e altura mínima consistente. Remover o espaçamento entre letras do nome nessa linha para melhorar a leitura e acomodação.

## Conferência
Verificar os imóveis HR-0220, HR-0218 e HR-0217 mostrados na imagem, além de nomes longos no computador e no celular, garantindo que os códigos não desçam nem se sobreponham aos textos.
