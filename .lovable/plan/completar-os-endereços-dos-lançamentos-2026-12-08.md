# Completar os endereços dos Lançamentos

## O que será alterado
Adicionar uma pequena linha de endereço abaixo do nome dos sete empreendimentos que hoje mostram apenas “Sinop · MT”, mantendo o mesmo formato usado no Kairós e no Raízes.

## Endereços já conferidos nos sites oficiais
- **Maison Monet:** Rua Valence, 175, Jardim de Monet · Sinop-MT.
- **Duottori Residence:** Av. dos Carvalhos, Quadra 15, Jardim das Itaúbas · Sinop-MT.
- **Blend Home & Business:** Av. dos Tarumãs com Av. das Acácias · Sinop-MT.

## Conferência antes de completar os demais
Consultar a seção de localização, os mapas e os materiais oficiais de **Oikos Bella Suíça, Edifício Van Gogh, Parque Sinop e Gran Hall Work + Live** para identificar rua e bairro. O site do Oikos já informa Bella Suíça, mas não confirma a rua no texto consultado.

Usar somente o endereço do empreendimento, não o escritório da construtora. Se algum endereço não puder ser confirmado, manter a localização atual e informar qual ficou pendente, sem inventar números ou ruas.

## O que permanece igual
- Endereços do Kairós e do Raízes.
- Ordem dos lançamentos, fotos, galerias e botões de WhatsApp.
- Terrenos e imóveis cadastrados no CRM.

## Verificação
Conferir as linhas de endereço no computador e no celular e executar os testes existentes das galerias.

## Detalhes técnicos
Atualizar somente o campo `local` dos empreendimentos em `LANCAMENTOS_SINOP`, em `src/lib/siteCondominios.ts`, reutilizando a exibição existente.
