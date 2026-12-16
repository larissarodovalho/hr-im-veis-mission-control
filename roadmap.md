# Roadmap

## Filtro de responsável ao voltar do lead

- [x] Guardar o responsável selecionado no endereço da aba Leads e recuperá-lo ao voltar dos detalhes.
- [x] Sete testes do filtro passaram; fluxo conferido no CRM com Jorge: abrir lead e voltar manteve o responsável e os seis resultados.

## Filtro de empreendimentos em Terrenos

- [x] Retirar a fileira de categorias apenas em Terrenos e substituir por seleção dos nomes dos empreendimentos, preservando galerias e WhatsApp.
- [x] Conferir seleção, limpeza, fotos e contato no computador e celular; oito testes da vitrine passaram.

## Méditerranée em Terrenos

- [x] Acrescentar o Condomínio Méditerranée ao final da vitrine, com doze fotos do book e WhatsApp, sem cadastrar unidades no CRM.
- [x] Conferir fotos, ampliação e contato no computador e celular; oito testes da vitrine passaram.

## Villa da Praia em Invista Fora (Rio de Janeiro)

- [x] Incluir o Villa da Praia (Fazenda Portobello, Mangaratiba) na região Rio de Janeiro com doze imagens do folheto e contato da central, sem cadastrar unidades no CRM.
- [ ] Larissa confirmar se as imagens podem ser divulgadas: o folheto traz o aviso "material provisório para treinamento, sem valor comercial".

## Região Rio de Janeiro em Invista Fora

- [x] Incluir "rio de janeiro" depois de "são paulo" na fileira e no filtro de região do site, no cadastro/edição de imóveis do CRM e na regra do banco.

## Cabral 170 em Invista Fora

- [x] Criar a vitrine de Invista Fora por região e incluir o Cabral 170 (São Paulo) com doze fotos do material e contato da central, sem cadastrar unidades no CRM.
- [x] Conferir fotos, filtro de região, ampliação e mensagem do WhatsApp em computador e celular; sete testes das galerias passaram.

## Vivenda das Araucárias em Lançamentos

- [x] Acrescentar ao final da vitrine com doze fotos do material, cidade Sinop e contato da central, sem cadastrar unidades no CRM.
- [x] Conferir fotos, ampliação e mensagem do WhatsApp em computador e celular; seis testes das galerias passaram.

## Google Tag Manager

- [x] Instalar GTM-NKR6RHQT somente no site público e atualizar a referência de Integrações.
- [x] Conferir carregamento, navegação pública sem duplicação e ausência no login/CRM; dois testes passaram e Google retornou HTTP 200.

## Kairós Residence em Lançamentos

- [x] Incluir em primeiro com dez imagens da apresentação, sem plantas ou textos, preservando os demais empreendimentos.
- [x] Conferir dez fotos, galeria ampliada e mensagem do WhatsApp no computador e celular; seis testes passaram.

## Edifício Blend em Lançamentos

- [x] Adicionar doze imagens oficiais do Blend na vitrine, com foto ampliada e WhatsApp.
- [x] Conferir todas as imagens, galeria e contato no computador e celular; cinco testes passaram.

## Uatumã em Terrenos

- [x] Adicionar o Condomínio Praia Uatumã com fotos oficiais, galeria ampliada e WhatsApp, sem alterar Maison Monet.
- [x] Conferir as doze fotos, navegação e contato no computador e celular; cinco testes passaram.

## Valor de oportunidade

- [x] Guardar valor original sem alterar preços atuais e permissões.
- [x] Adicionar campos com moeda brasileira no cadastro/edição e comparação nos cartões e detalhes do CRM/site.
- [x] Testar regras e conferir edição, gravação e leitura nos cartões/detalhes do CRM e site, com conta e imóvel temporários removidos ao final.

## Proprietários para corretores

- [x] Consulta restrita de nome e telefone para todos os corretores ativos sem ampliar acesso às contas.
- [x] Mostrar proprietário e telefone clicável nos cartões e detalhes do CRM.
- [x] Três testes passaram; Jorge e Douglas visualizaram nome e telefone com sessão real; consulta anônima bloqueada e dados públicos preservados.

## Vitrine de terrenos de Sinop

- [x] Exibir oito empreendimentos entregues da JMD em galerias, sem criar imóveis no CRM.
- [x] Armazenar 24 fotos otimizadas e abrir WhatsApp do chatbot por foto com o nome do empreendimento.
- [x] Conferir todas as fotos, contatos e apresentação no computador e celular; dois testes passaram.

## Em obras

- [x] Adicionar Em obras após Sobrado nas abas de Casas e nos tipos do cadastro/edição do CRM.
- [x] Validar o filtro do site e a seleção no cadastro/edição do CRM; 30 testes passaram, sem alterar imóveis reais.

## WhatsApp do site — chatbot

- [x] Unificar botões do site para a central oficial e corrigir Solicitar visita.
- [x] Restringir a fila do WhatsApp aos corretores ativos participantes.
- [x] Validar links no navegador e distribuição em testes (20 testes aprovados; mensagem real depende do envio no WhatsApp).

## Fale Conosco — rodízio

- [x] Encaminhar os formulários do site somente para corretores ativos participantes do rodízio.
- [x] Corrigir envio anônimo/autenticado sem expor dados.
- [x] Testar distribuição, permissões e chegada dos contatos no CRM.
- [ ] Confirmar notificações existentes por e-mail: função corrigida e publicada, mas disparo existente chama `extensions.http_post` ausente; atualização para `net.http_post` bloqueada pela proteção de acesso a segredos da plataforma.

## Lançamentos

- [x] Adicionar classificação no CRM e página no site após Oportunidades.
- [x] Validar gravação, publicação e navegação.

## Categorias do site público

- [x] Reordenar menu e separar casas/sobrados, apartamentos e lotes por tipo do CRM.
- [x] Conferir categorias, navegação e visual no computador e celular.
- [x] Adicionar classificação Oportunidade no cadastro/edição do CRM e sincronizar com o site.
- [x] Validar gravação, leitura e preservação dos critérios de publicação.

## Vendas do Rafael em Negócios fechados

- [x] Exibir vendas lançadas em Imóveis por vendedor/captador, mantendo fechamentos de contas separados.
- [x] Testar atribuição, período, total sem duplicação e conferir Rafael na tela e exportação.

## Responsáveis em Negócios fechados

- [x] Incluir corretores ativos sem fechamento e preservar responsáveis históricos sem duplicação.
- [x] Validar testes e filtro na sessão autenticada, incluindo período vazio e exportação.

- [x] Unificar o cálculo do Acompanhamento por atividade no período
- [x] Separar entrada de Marketing, vínculos reais e oportunidade futura
- [x] Identificar etapas antigas e divergências Conta × Oportunidade
- [x] Restringir Leads a admin, gestor e marketing
- [x] Atualizar tela, CSV, PDFs e legenda
- [x] Validar dados, acessos, interface e compilação
- [x] Adicionar comparativo CRM atualizado × desatualizado na tela, PDF e CSV
- [x] Medir diariamente as contas exigíveis e todos os diagnósticos em dias úteis
- [x] Exibir evolução diária e consolidado por conta-dia na tela, PDF e CSV
- [x] Sincronizar os quadros de incidência com a produtividade real e tratar falhas de apuração
- [x] Separar imóveis não publicados e detalhar código, descrição e tipo na aba Vendidos

## Desativação de usuários

- [x] Adicionar desativação e reativação com confirmação na aba Usuários.
- [x] Bloquear login, sessões anteriores e ações diretas de usuários desativados.
- [x] Preservar cadastro, permissões, vínculos e relatórios históricos.
- [x] Testar acesso, preservação de dados e o fluxo na tela.

## Usuários desativados nos relatórios

- [x] Preservar corretores desativados no filtro de Negócios fechados.
- [x] Revisar relatórios e identificar responsáveis desativados sem mudar métricas.
- [x] Testar preservação de histórico e bloqueio de acesso; conferir a tela.

## Integração CRM × Chatwoot (WhatsApp)

- [x] Banco: campos do Chatwoot em usuários e leads, estado do rodízio, histórico de atribuições
- [x] Função `chatwoot-webhook` (recebe conversas, rodízio, atribuição no Chatwoot)
- [x] Função `chatwoot-transferir-lead` (transferência por admin/gestor)
- [x] Ficha do lead: botão "Abrir WhatsApp" e troca de corretor sincronizada
- [x] Configurações: tela do rodízio (só admin)
- [x] Corretor vê e abre apenas os próprios leads (RLS + menu + telas)
- [x] Testes, deploy e verificação das telas
- [ ] Cadastrar o webhook no Chatwoot e testar com uma mensagem real (depende da Larissa)

## Bairros unificados

- [x] Juntar nomes repetidos no cadastro de imóveis (casos claros e Maringá → Jardim Maringá).
- [x] Campo de bairro do CRM sugere e reaproveita nomes já cadastrados.
- [x] Jardim Monet → Jardim de Monet.
- [x] Zurique Residencial → Edifício Zurique.
- [x] Aquarela das Artes fica sem "Condomínio" (decisão da Larissa).

## Localização nas vitrines de Lançamentos

- [x] Retirar ruas e bairros de todos os lançamentos, incluindo Kairós e Raízes; deixar apenas Sinop, conforme a nova escolha da Larissa.
- [x] Conferir Sinop nos nove lançamentos; seis testes das galerias passaram.

## Fotos principais dos prédios em Lançamentos

- [x] Selecionar vistas completas de todos os prédios, preservando as demais fotos e localização só por cidade.
- [x] Conferir nove capas sem corte no computador/celular, Van Gogh ampliado e seis testes das galerias.
- [x] Ajustar as capas ao quadro horizontal 3:2, conforme novo pedido, mantendo as fotos originais na visualização ampliada.

## Lembrete de disponibilidade no imóvel

- [x] Aba "Lembretes" em Editar imóvel: agenda a ligação ao proprietário, sempre para o corretor captador.
- [x] Lembrete aparece na Agenda, em Tarefas e no Google Agenda do captador com o código e o título do imóvel.
- [ ] Conferir a aba dentro do CRM com um usuário conectado (não foi possível abrir a tela daqui).

## Fila do rodízio para lista de clientes

- [x] Importar a lista inteira em Contas e colocar cada cliente na fila (Contas › Fila do rodízio).
- [x] Liberação automática diária em Leads › Novo Lead para os corretores do rodízio (5 por dia para cada corretor, segunda a sexta, 7h30 de Cuiabá).
- [x] Hans e Larissa recebem clientes da lista (só das listas importadas, fora do rodízio do WhatsApp); inclusão/retirada na tela da fila.
- [x] Tela da fila: pausar, quantidade por dia, no total ou por corretor, dias, próximos e últimos liberados.
- [x] Lista (marcador "HR Imóveis", antes "Lista R. Nicolau") importada pela tela da fila em 14/12/2026: 1.018 contas novas na fila; 28 já eram contas; 102 nomes com telefone repetido anotados na conta do primeiro.
- [x] Confirmado pela Larissa: 5 clientes por dia para cada corretor, de segunda a sexta.
- [x] Tela da fila conferida no CRM conectado (resumo, configuração e importação).

- [x] Aba Leads: filtro "Responsável" só para gestor/admin (15/12/2026); tela ainda não conferida no CRM conectado.
- [x] Conta de cliente da lista: responsável passa a ser o corretor do lead ao voltar para a conta ou ser transferido; selo "Base HR Imóveis" na conta e no cartão (15/12/2026).

## Retorno aos filtros do site

- [x] Preservar bairro, valor, tipo/região e empreendimento na URL das categorias.
- [x] Conferido no navegador: abrir imóvel, voltar e recarregar mantém bairro e mesmos resultados em Casas, Apartamentos, Oportunidades e GI; limpar/trocar categoria retira filtros. Onze testes passaram.

## Retorno pela seta no site oficial — conferência adicional

- [x] Testado nos motores Chromium e WebKit, na prévia e em hrimoveis.com, em computador e tela de celular: Carpe Diem e Aquarela dos Poemas mantidos após abertura imediata, voltar/avançar, recarga e limpeza.
- [x] Larissa confirmou: falha ao voltar pela seta do Chrome no computador.
- [ ] Reproduzir a falha relatada e corrigir o ponto confirmado: os testes em sessão nova não reproduziram; aguarda captura do filtro e endereço logo após voltar. Nenhum código do site alterado sem causa confirmada.
