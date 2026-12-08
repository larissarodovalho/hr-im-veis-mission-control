# Trocar a foto do sobre nós

- Substituir apenas a foto da fachada na seção **sobre nós** da página inicial pela imagem enviada.
- Manter os textos e o layout atuais, ajustando o enquadramento para valorizar a entrada do escritório.
- Conferir a foto no computador e no celular.

## Detalhes técnicos
- Enviar a imagem para o CDN e guardar um novo ponteiro de asset, preservando o arquivo anterior para versões antigas.
- Atualizar a referência `fotoEscritorio` em `HomePage.tsx` e as dimensões da imagem conforme o arquivo enviado.
- Verificar a prévia antes de concluir; a alteração no site ao vivo depende de publicação.
