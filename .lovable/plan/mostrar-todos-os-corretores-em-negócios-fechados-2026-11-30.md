# Mostrar todos os corretores em Negócios fechados

## Diagnóstico confirmado
O filtro **Responsável** é montado somente com os responsáveis das contas que possuem fechamentos no período selecionado. Por isso, corretores sem fechamento naquele período não aparecem.

A consulta ao cadastro confirmou os corretores ativos Douglas Torres, Gabriele Nunes, Jorge Paulo Teixeira e Rafael Filimberti. Hans Rodovalho e Gabriel Souza estão cadastrados como administradores, mas possuem contas com fechamentos; seus nomes devem continuar disponíveis.

## Ajuste proposto
- Incluir todos os usuários ativos com cargo de corretor no filtro, mesmo sem fechamentos no período.
- Preservar também os responsáveis dos fechamentos encontrados, inclusive Hans e responsáveis históricos desativados, sem duplicar nomes.
- Ordenar a lista alfabeticamente e manter a opção **Todos**.
- Ao selecionar um corretor sem fechamento no período, mostrar zero negócios e a indicação de nenhum registro.
- Não alterar vendas, contas, responsáveis, permissões ou os demais relatórios.

## Detalhes técnicos
Ajustar somente a composição das opções em `FechamentosReport.tsx`, usando perfis, cargos e responsáveis dos registros. Manter o critério atual de atribuição ao responsável da conta, o período e os cálculos/exportações existentes. Tratar falhas no carregamento da lista sem apresentar opções incompletas como se estivessem corretas.

## Validação
- Adicionar e executar testes para inclusão de corretor sem fechamento, preservação de responsável histórico e deduplicação por usuário.
- Conferir na tela que Douglas, Gabriele, Jorge e Rafael aparecem, que Hans permanece e que trocar o período não retira corretores ativos da lista.
- Selecionar um corretor e conferir os registros, totais e exportações filtrados; confirmar o estado vazio quando não houver fechamentos.
