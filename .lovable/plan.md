# Filtro por responsável na aba Leads

## O que muda

Na aba Leads, ao lado do filtro de período, entra um novo filtro **Responsável**:

- Opções: "Todos os responsáveis", cada corretor que tem lead no funil (em ordem alfabética) e "Sem responsável".
- Ao escolher um corretor, as três visões passam a mostrar só os leads dele: o quadro por etapas (Novo Lead e demais colunas), a lista e o acompanhamento do atendimento.
- O contador "X de Y" no topo e o botão "Precisam nutrição" acompanham o corretor escolhido.
- O filtro combina com a busca, o período e "Precisam nutrição", como os outros já fazem.

## Quem vê o filtro

- Aparece apenas para gestores e administradores (como o seu usuário).
- Para corretores o filtro não aparece. Eles continuam vendo somente os próprios leads, como já é hoje.

## O que não muda

- Quem é o responsável de cada lead, o rodízio e a fila da lista de clientes.
- As regras de quem pode ver ou transferir leads.

## Conferência

- Abrir a aba Leads e confirmar que, ao escolher um corretor, as colunas mostram só os leads dele e que "Todos os responsáveis" volta ao normal.
- Confirmar que o filtro não aparece para quem não é gestor ou administrador.

## Detalhes técnicos

- `src/pages/Leads.tsx`: novo estado `responsavel` ("todos" | "sem" | id do usuário); `Select` renderizado só quando `isAdmin || isGestor`; opções derivadas dos `corretor_id` dos leads visíveis no funil, com nomes do mapa `brokers` já carregado.
- A condição entra no `filtered` existente e no cálculo de `needsNurtureCount`; `AtendimentoPanel` recebe o mesmo valor por prop e aplica o mesmo recorte.
- A regra de filtro fica numa função pequena em `src/lib/leads.ts` com teste em `src/test` (todos, um corretor, sem responsável).
- Sem mudança no banco: a restrição dos corretores já é feita pelas regras de acesso dos leads.
