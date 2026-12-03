# Site HR Imóveis · regras permanentes

## Projeto
Site institucional e vitrine de imóveis da HR Imóveis (alto padrão, Sinop, MT). Todo o texto em português do Brasil. Estilo editorial de escritório de arquitetura: muito respiro, tipografia fina, paleta neutra. As fotos são o único elemento de cor.

## Regras que não mudam
- Fonte única: Kanit (Google Fonts), pesos 100, 200 e 300. Nunca usar negrito.
- Nunca colocar barra "\" ou "/" antes de nomes, títulos ou itens de menu.
- Títulos de seção e itens de menu em minúsculas.
- Cantos retos em tudo (border-radius 0), exceto o círculo do botão de play. Sem sombras, sem degradês coloridos, sem cores vibrantes, sem ícones decorativos, sem emojis.
- Fotos sempre com object-fit: cover.
- Botões são só texto com uma linha embaixo. Nada de botão preenchido.
- Não inventar imóveis, preços, números, depoimentos ou textos. Quando faltar conteúdo, usar placeholder e avisar.
- Antes de mudar algo já aprovado, explicar o que vai mudar e esperar confirmação.

## Cores (criar como tokens)
- bege #E5E1DD: fundo principal
- branco #FFFFFF: blocos alternados
- marrom #48332A: títulos, preços, menu, rodapé, seção de tours
- texto #696159: corpo
- texto-suave #8C857C: placeholders de formulário
- texto-claro #C3BEB6: texto sobre marrom
- linha #C4BEB6: divisórias e campos
- menu-fundo #D6D1CB: menu lateral e fundo de foto vazia
- faixa rgba(219,219,219,.55): faixa sobre fotos

## Tipografia
- Corpo: 20px (18px no celular), peso 200, letter-spacing 1px, line-height 1.8 em parágrafos.
- Título de seção: peso 100, clamp(38px, 6vw, 78px), letter-spacing 4.5px, line-height 1.15, centralizado, marrom.
- Nome no card: peso 200, 19px, maiúsculas, letter-spacing 4px.
- Metadados do card: peso 300, 16px, letter-spacing 1.5px.
- Preço: peso 200, 21px, marrom, números tabulares.
- Link-botão: peso 200, 20px, letter-spacing 4px, minúsculas, linha de 1px embaixo.
- Filtros: peso 300, 16px, maiúsculas, letter-spacing 3px.

## Espaçamento e grade
- Seção: padding 110px 6vw (celular 80px 20px).
- Largura máxima: grades 1500px; blocos de texto e imagem 1300px; parágrafo de abertura 720px; formulário 820px.
- Topo de página interna: padding-top 170px (celular 130px).
- Grade de imóveis: 3 colunas, espaço 64px vertical e 32px horizontal. Até 1100px: 2 colunas. Até 720px: 1 coluna.
- Pontos de quebra: 1100px e 720px.

## Cabeçalho
Fixo, padding 24px 40px (celular 18px 20px). Logo à esquerda (SVG de 44px + palavra "Imóveis" 23px). Botão hambúrguer à direita com três linhas de 30px × 1px, espaçadas 7px. Sobre o vídeo da home: transparente e branco. Depois de rolar 60px, e nas páginas internas: fundo bege 94% e texto marrom. Some ao rolar para baixo e volta ao rolar para cima.

## Menu lateral
Abre da direita, 340px (máximo 85vw), fundo #D6D1CB, padding 100px 48px, itens de 22px com 24px entre eles. Véu escuro 25% atrás. Fecha no X, no véu e com Esc. Página atual sublinhada. Hover: opacidade .55 e deslocamento de 8px.
Itens, nesta ordem: casas, gi, apartamentos, oportunidades, lotes, venda conosco. O logo leva à home.

## Rodapé
Antes dele, faixa marrom de 120px com uma linha branca diagonal (26px de altura, rotação -2.6 graus). Rodapé marrom centralizado: logo empilhado (76px), "Imóveis", "J-18050", os 6 itens do menu, links de WhatsApp, Instagram, YouTube e política de privacidade, e "© HR Imóveis · Sinop, MT · Todos os direitos reservados".

## Contatos
- WhatsApp: (66) 99671-2941 · https://wa.me/5566996712941
- Instagram: https://www.instagram.com/hansrodovalho/
- YouTube: https://www.youtube.com/@HRIm%C3%B3veis-j5q
- Política de privacidade: https://hansrodovalho.com.br/politica-de-privacidade
- CRECI: J-18050

## Formulários
Campos nome (obrigatório), e-mail, telefone (obrigatório) em uma linha e mensagem abaixo. Só linha inferior nos campos. Caixa obrigatória de aceite da política de privacidade. Botão "enviar pelo whatsapp": abre o WhatsApp com a mensagem preenchida; o visitante é quem envia.

## Movimento
Elementos surgem ao entrar na tela (opacidade 0 para 1 e subida de 24px, 1s, cubic-bezier(.22,.61,.36,1)). Zoom suave de 1.06 nas fotos no hover (1.4s). Respeitar "reduzir movimento".

## Qualidade
Responsivo a partir de 360px, sem rolagem horizontal. Foco de teclado visível, textos alternativos nas fotos, contraste legível. Imagens otimizadas e com carregamento preguiçoso abaixo da dobra. Título e descrição próprios em cada página.

## Logo (SVG, herda a cor do texto)
<svg viewBox="0 0 200 200" fill="none"><circle cx="96" cy="104" r="82" stroke="currentColor" stroke-width="5"/><text x="96" y="140" text-anchor="middle" fill="currentColor" font-family="Kanit" font-weight="200" font-size="104" letter-spacing="2">hr</text><circle cx="180" cy="30" r="15" stroke="currentColor" stroke-width="3"/><text x="180" y="37" text-anchor="middle" fill="currentColor" font-family="Kanit" font-weight="300" font-size="17">R</text></svg>
