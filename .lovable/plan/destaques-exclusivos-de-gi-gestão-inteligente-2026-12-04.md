# Destaques exclusivos de GI - Gestão Inteligente

## O que vai mudar

- A seção **“imóveis em destaque”** da página inicial passa a mostrar somente imóveis que tenham, ao mesmo tempo, as marcações **GI - Gestão Inteligente** e **Imóvel em destaque** no CRM.
- Continuam valendo as regras atuais do site: somente imóveis publicados e disponíveis, no máximo 6 cartões, com os mais recentes primeiro.
- O link abaixo da seção deixa de ser “ver todas as casas” e passa a levar à página **GI - Gestão Inteligente**, já que os destaques poderão incluir diferentes tipos de imóvel.
- Quando não houver nenhum imóvel com as duas marcações, aparecerá a mensagem “Nenhum imóvel GI em destaque no momento.”, sem contador de imóveis e sem alterar o restante da página inicial.
- Não será necessário criar outro campo no CRM: as duas marcações já existem no cadastro/edição do imóvel.

## Detalhes técnicos

- Acrescentar o filtro `gestao_inteligente = true` à consulta `buscarImoveisDestaque` em `src/lib/siteImoveis.ts`, mantendo `destaque = true` e a consulta à visão pública.
- Ajustar o link da seção em `src/pages/site/HomePage.tsx` para `/gestao-inteligente` e incluir o estado vazio.
- Criar teste da consulta que confirme os dois filtros obrigatórios e execute os testes existentes de imóveis do site.
- Conferir a página inicial no navegador, incluindo o estado sem resultados.

## Situação atual dos dados

A consulta ao banco confirmou que, neste momento, há **0 imóveis publicados marcados como GI**. Assim, após a alteração, a seção mostrará o aviso até que o primeiro imóvel receba as marcações **GI** e **destaque** no CRM. A publicação será necessária para levar a mudança ao site no ar.
