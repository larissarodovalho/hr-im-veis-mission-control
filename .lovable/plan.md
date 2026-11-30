# Manter usuários desativados nos relatórios

## Objetivo
Desativar um usuário deve bloquear somente o acesso dele. O nome, os resultados, as vendas, as comissões, as metas e os demais registros devem continuar disponíveis nos relatórios para quem já tem permissão de consultá-los.

## Verificação realizada
- Performance e Faturamento consultam os perfis sem excluir usuários desativados.
- Os cálculos de Acompanhamento não filtram pelo status ativo do responsável.
- Em Negócios fechados, o filtro inclui corretores ativos e responsáveis com registros no período. Por isso, um corretor desativado sem fechamento no período pode desaparecer **do seletor**, embora seu histórico não seja apagado.
- Na consulta atual, todos os usuários estão ativos; não foi confirmado um desaparecimento real após desativação.

## Ajustes
1. Manter corretores desativados no filtro de Negócios fechados, inclusive em períodos sem vendas, preservando responsáveis históricos e evitando nomes duplicados.
2. Conferir todas as subabas de Relatórios, seus filtros e exportações; corrigir somente os pontos que removam alguém por desativação. Identificar usuários desativados nos seletores e listas de responsáveis, sem alterar os valores.
3. Preservar atribuições e regras de período existentes. Não transferir clientes, vendas, comissões ou metas; manter a exclusão específica da Larissa na Performance e a separação da meta institucional HRX.
4. Manter integralmente o bloqueio de acesso do usuário desativado e as permissões de consulta dos demais usuários.

## Validação
- Adicionar testes para corretor desativado com e sem vendas no período, manutenção de valores e ausência de duplicações.
- Conferir filtros, resultados e exportações com dados de teste, sem desativar nenhum usuário real.
- Confirmar que a desativação continua impedindo o login e o acesso, mas não remove o histórico dos relatórios.

## Detalhes técnicos
- Ajustar `listarResponsaveisFechamentos` para separar elegibilidade histórica de status de acesso.
- Revisar listas e consultas dos relatórios antes de modificar outros pontos; não relaxar as políticas de segurança nem alterar os cálculos financeiros.
- Registrar a regra permanente: desativação não exclui usuários nem seus resultados dos relatórios.
