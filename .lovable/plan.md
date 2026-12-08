# Kairós Residence em primeiro nos Lançamentos

## Alteração
- Adicionar **Kairós Residence**, em **Sinop · MT**, como o primeiro empreendimento da vitrine de Lançamentos, antes do Oikos Bella Suíça.
- Usar as imagens do prédio e das áreas comuns da apresentação enviada, extraídas sem o texto e os elementos gráficos dos slides; não incluir plantas, mapas, retratos ou imagens repetidas.
- Manter o padrão existente: três imagens visíveis, com símbolo **+** na última quando houver fotos extras, e clique para abrir a galeria ampliada.
- Manter somente o link **chamar no whatsapp** abaixo da galeria, levando ao chatbot com o nome do Kairós Residence e a origem Lançamentos.
- Preservar a ordem relativa dos demais empreendimentos e os imóveis do CRM exibidos abaixo. Não cadastrar unidades no CRM nem publicar o PDF ou condições comerciais da apresentação.

## Detalhes técnicos
- Adicionar o empreendimento no início de `LANCAMENTOS_SINOP`, em `src/lib/siteCondominios.ts`, reutilizando `GaleriasEmpreendimentos`.
- Otimizar as imagens extraídas e armazená-las como assets CDN, mantendo até 12 imagens distintas e adequadas à galeria.
- Atualizar os testes da lista e acrescentar uma verificação de que Kairós Residence ocupa a primeira posição.

## Conferência
- Executar os testes da vitrine.
- Conferir no computador e no celular a primeira posição, o carregamento e enquadramento das fotos, a galeria ampliada e a mensagem do WhatsApp.

A alteração no site ao vivo dependerá de publicação após a implementação.
