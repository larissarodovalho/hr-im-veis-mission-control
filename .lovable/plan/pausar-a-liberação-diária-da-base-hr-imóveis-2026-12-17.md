# Pausar a liberação diária da base HR Imóveis

## Resultado esperado
Interromper imediatamente a entrada automática de contatos da planilha em Leads. Os contatos já liberados hoje permanecem com seus corretores, e nenhum novo contato entra até a Larissa pedir explicitamente para retomar.

## Situação verificada
- A liberação automática está ativa, com 5 contatos por pessoa, de segunda a sexta, às 7h30 de Cuiabá.
- Hoje já foram liberados 20 contatos; 958 continuam aguardando na fila.
- A rotina de liberação verifica o campo `ativa` e não libera ninguém quando ele está desligado.

## Etapas
1. Desligar agora a liberação automática da fila, alterando somente `fila_rodizio_config.ativa` para falso.
2. Manter intactos os 20 contatos liberados hoje, suas contas, responsáveis, marcadores e histórico.
3. Preservar os 958 contatos aguardando, a ordem da fila, os participantes, a quantidade diária, os dias e o horário, para que a retomada continue de onde parou.
4. Confirmar que a configuração ficou pausada. Não retomar automaticamente em nenhuma data; a retomada acontece somente quando a Larissa pedir para despausar.

## Detalhes técnicos
- Executar uma atualização de dados com `supabase--run_sql`; não é necessária migration nem alteração de código.
- Manter o agendamento existente: enquanto `ativa` estiver falso, `fila_rodizio_liberar` retorna zero liberações antes de criar ou alterar leads.
- Na retomada solicitada pela Larissa, basta reativar a mesma configuração, também disponível em Contas › Fila do rodízio › Liberação automática.
