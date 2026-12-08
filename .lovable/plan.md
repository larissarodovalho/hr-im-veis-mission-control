# Registrar no CRM o contato vindo do site

## Por que não cadastrou

As mensagens de teste chegaram ao CRM, mas vieram de números que já tinham cadastro:

- (66) 9610-1732 já é o lead "Larissa", criado em 03/12, com o Jorge.
- (66) 9678-0263 já é o lead "Gabriel Faganelo", criado em 03/12, com o Douglas.

Pela regra atual, quem já tem cadastro aberto com corretor continua com ele e não gera um segundo cadastro. O problema é que, nesse caso, o CRM hoje não anota nada: o lead antigo fica igual, sem a nova mensagem, sem a origem e sem o imóvel, e por isso parece que nada aconteceu. Um número que nunca escreveu para o WhatsApp da empresa cria cadastro novo normalmente.

## O que vai mudar

1. Cadastro novo (número que nunca escreveu): além do nome e do telefone, o lead já nasce com a origem ("site HR Imóveis, página …") nas observações e, quando o clique veio de um imóvel, com o código e o nome do imóvel no campo de imóvel de interesse.
2. Cliente que já tem cadastro aberto: continua com o mesmo corretor e sem duplicar, mas o cadastro passa a ser atualizado a cada novo contato pelo site:
   - a origem e o imóvel entram nas observações, com data e hora, sem apagar o que já estava escrito;
   - o imóvel de interesse é preenchido quando ainda estava vazio;
   - a data do último contato é atualizada, para o lead voltar a aparecer como movimentado.
3. O nome de um cadastro já existente não é trocado.

## O que não muda

- Rodízio só entre corretores ativos da fila; cliente com corretor continua com ele.
- A mensagem do WhatsApp, a caixinha de nome e o número do chatbot.

## Como conferir depois

- Enviar uma mensagem pelo site de um número que nunca falou com o WhatsApp da empresa: deve aparecer um lead novo em "Novo Lead", com nome, origem e imóvel.
- Enviar de novo do seu número: o lead "Larissa" deve mostrar a nova origem nas observações.

## Etapas

1. Ler a origem e o imóvel da mensagem recebida.
2. Gravar esses dados no cadastro novo e atualizar o cadastro existente.
3. Testar com mensagens simuladas (número novo e número já cadastrado) e conferir os dois leads no CRM.

## Detalhes técnicos

- `_shared/chatwoot-payload.ts`: nova função pura `origemDoSite(conteudo)` que lê a linha `Origem: site HR Imóveis, …` e, dela, o imóvel (`página do imóvel CÓDIGO · NOME`); `lerEventoChatwoot` devolve `origem` e `imovel`. Testes em `src/test`.
- Migração: `chatwoot_receber_conversa` ganha `p_origem text default null` e `p_imovel text default null`. No INSERT preenche `observacoes` e `imovel_interesse`; no ramo de lead reaproveitado e no retorno antecipado de conversa já ligada (`ja_processado`), quando `p_origem` vem preenchido, acrescenta a linha datada (fuso America/Cuiaba) a `observacoes`, preenche `imovel_interesse` se vazio e atualiza `ultima_interacao`. Sem `p_origem` (mensagens comuns da conversa), o retorno antecipado continua sem escrever nada. Trava, rodízio, permissões e idempotência ficam como estão; a mesma mensagem repetida não duplica a linha (compara com o fim de `observacoes`).
- Primeiro passo: conferir como a tela de Leads usa `imovel_interesse` (texto livre ou id do imóvel) para gravar no formato que ela mostra.
- `chatwoot-webhook` passa os dois parâmetros novos e é reimplantado. Não se cria registro em `interacoes`, porque essa tabela conta tentativas do corretor para o prazo de atendimento.

## Ideias opcionais

- Avisar o corretor responsável, pelas notificações do CRM, quando um cliente dele voltar a chamar pelo site.
