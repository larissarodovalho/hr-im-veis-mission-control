# Cliente que chama de novo volta para "Novo Lead"

## O que muda para a equipe

1. **Toda mensagem recebida no WhatsApp reinicia o atendimento.** O cliente volta para a coluna "Novo Lead" em Leads, com todo o histórico que já tinha.
2. **O corretor responsável é mantido.** O rodízio só é usado quando o cliente não tem nenhum responsável.
3. **Quem já virou Conta reaparece em Leads.** O lead original volta a aparecer em "Novo Lead"; a Conta continua exatamente como está, na mesma etapa. Não é criado um segundo cadastro.

## Regras

| Situação de quem manda mensagem | O que acontece |
|---|---|
| Lead aberto, com corretor | Volta para "Novo Lead", mesmo corretor |
| Lead aberto, sem corretor, ou em "Perdido" | Volta para "Novo Lead", entra no rodízio |
| Já virou Conta (veio de um lead) | O lead original reaparece em "Novo Lead"; fica com o responsável da Conta |
| É Conta que nunca foi lead (ex.: carteira) | Cria-se um lead em "Novo Lead" ligado a essa Conta, com o responsável dela |
| Número novo | Lead novo em "Novo Lead", rodízio (como hoje) |

- Ordem para definir o corretor: responsável da Conta, depois corretor do lead, depois rodízio.
- Se o responsável estiver desativado, o cliente vai para o rodízio.
- Vale para qualquer responsável da Conta, mesmo que não esteja na fila do rodízio.
- Quando o lead muda de coluna, fica registrado no histórico "Cliente chamou novamente pelo WhatsApp", com data e hora, e os prazos das tentativas de contato recomeçam. Se já está em "Novo Lead", só a data do último contato é atualizada.
- A origem do site (página e imóvel) continua sendo anotada nas observações.

## Ponto de atenção

Como a regra vale para toda mensagem, um cliente que está em "Em Contato" ou "Conversa Ativa" volta para "Novo Lead" cada vez que responde ao corretor. O corretor precisará avançar a etapa de novo após cada resposta. Se isso incomodar no dia a dia, dá para limitar depois a quem chama pelo site ou após alguns dias sem conversa.

## Telas

- **Leads:** o lead reaberto aparece no quadro mesmo já tendo Conta, com um selo "Já é conta" e atalho para abrir a Conta.
- **Detalhe do lead:** mostra junto o histórico registrado na Conta (interações), para o corretor ver tudo em um lugar.
- **Converter em Conta de novo:** não cria Conta duplicada; o lead apenas volta a ficar ligado à Conta existente e sai do quadro.
- **Painel inicial:** lead reaberto volta a contar como lead em atendimento. Os relatórios de conversão continuam contando a conversão original.

## Detalhes técnicos

- Migração: nova coluna opcional `leads.reaberto_em` (data da reabertura). Nova versão de `chatwoot_receber_conversa`:
  - o ramo "conversa já ligada a um lead" deixa de só anotar e passa a aplicar a reabertura;
  - a busca por telefone deixa de excluir leads com `contas.lead_id_origem`; para lead convertido grava `reaberto_em = now()`;
  - Conta sem lead de origem: cria o lead e preenche `contas.lead_id_origem` com ele, já com `reaberto_em`;
  - corretor: `contas.responsavel_id` ativo (qualquer etapa da conta), senão `leads.corretor_id` ativo, senão rodízio, mantendo o lock e o registro em `lead_atribuicoes`;
  - ao mudar de etapa: `etapa_funil = 'Novo Lead'`, `data_entrada = now()`, linha em `lead_historico`.
- `Leads.tsx`, `Dashboard.tsx`: lead só é ocultado quando tem conta e `reaberto_em` é nulo.
- `LeadDetail.tsx`: histórico inclui interações da conta vinculada; conversão de lead reaberto limpa `reaberto_em` em vez de inserir outra conta.
- Testes: novos casos em `src/test/chatwootRodizioSql.test.ts` (lead aberto volta para Novo Lead; convertido reaparece com responsável da conta; conta sem lead; responsável desativado cai no rodízio; mesma conversa repetida).
- Atualizar a memória do rodízio (substitui a decisão de 03/12/2026 de criar lead novo para quem já é Conta) e a regra correspondente no AGENTS.md.
