# Acrescentar texto ao "sobre nós" da página inicial

## O que muda

Na seção "sobre nós" da página inicial, entra um novo parágrafo com o texto enviado:

> A HR Imóveis nasceu há 14 anos, o primeiro escritório especialista em vender imóveis de Alto Padrão em Sinop-MT.

Ele fica logo abaixo da frase "Você é único e merece um atendimento exclusivo." e antes dos dois parágrafos que já existem, que continuam como estão:

```text
sobre nós
Você é único e merece um atendimento exclusivo.

A HR Imóveis nasceu há 14 anos, o primeiro escritório
especialista em vender imóveis de Alto Padrão em Sinop-MT.   <- novo

A HR Imóveis, de Hans Rodovalho, é especializada em imóveis
de alto padrão em Sinop, Mato Grosso. [...]

Com a Gestão Inteligente, a venda é conduzida por uma única
empresa [...]
```

O texto entra exatamente como foi enviado, com a mesma letra e espaçamento dos outros parágrafos. Foto, números e o restante da seção não mudam.

## Observação

"Há 14 anos" é um número fixo: no ano que vem ele precisará ser atualizado para 15. Se preferir, posso escrever "desde 2012", que não envelhece.

## Detalhes técnicos

- `src/pages/site/HomePage.tsx`: adicionar um `<p>` após o `<blockquote>` da seção `#sobre`. Nenhum estilo novo.
- Registrar o texto na memória do site público.
- Conferir na prévia (computador e celular) que o parágrafo aparece na ordem acima.
