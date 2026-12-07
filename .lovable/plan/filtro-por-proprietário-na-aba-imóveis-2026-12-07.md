# Filtro por proprietário na aba Imóveis

## O que muda

Na linha de filtros da aba Imóveis (junto de Valor, Bairro ou condomínio e Condição de pagamento) entra um novo campo **Proprietário**.

- Ao digitar parte do nome do proprietário, a lista mostra apenas os imóveis vinculados a ele.
- Também aceita telefone: digitando números, busca pelo contato do proprietário (ignorando parênteses, traços e espaços).
- A busca ignora maiúsculas/minúsculas e acentos ("jose" encontra "José").
- O filtro combina com os demais (ano, mês, captador, valor, bairro, pagamento) e vale para as mesmas abas que eles já filtram.
- Imóveis sem proprietário vinculado somem enquanto o campo estiver preenchido.
- "Limpar filtros" também limpa esse campo.

Quem vê: os mesmos usuários que hoje já veem nome e contato do proprietário nos cartões. Nada muda no site público.

## Detalhes técnicos

- `src/pages/Imoveis.tsx`: novo estado `proprietarioFiltro`, um `Input` "Proprietário" após o de bairro, função `matchesProprietario` incluída em `passa`, e inclusão em `algumFiltro` / `limparFiltros`.
- A comparação usa o mapa `proprietarios` já carregado na tela por `consultarProprietariosImoveis` (nome e telefone por imóvel). Nenhuma consulta nova, nenhuma mudança no banco nem nas permissões de `contas`.
- Regra de comparação em uma função pura em `src/lib/imovelProprietarios.ts` (normaliza acentos/caixa para nome e só dígitos para telefone), com teste em `src/test/imovelProprietarios.test.ts`.
- Durante a construção, conferir se a aba Vendidos (`VendidosTab.tsx`, que carrega sua própria lista) recebe os filtros da página; se tiver filtros próprios, aplicar a mesma função lá.

## Verificação

- Teste da regra: nome parcial, sem acento, telefone com e sem máscara, imóvel sem proprietário.
- Na prévia: digitar um nome de proprietário existente e confirmar que só os imóveis dele aparecem, e que limpar os filtros restaura a lista.
