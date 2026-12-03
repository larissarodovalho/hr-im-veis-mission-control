# Como montar o site da HR no Lovable

Guia baseado na versão que está na pasta `Site HR`. Informações sobre o Lovable conferidas na documentação oficial (docs.lovable.dev) em 30/11/2026; menus e limites podem mudar.

**Arquivos deste kit**

| Arquivo | Para que serve |
|---|---|
| 1 - Direcionamento | Este guia |
| 2 - Instruções do projeto | Colar inteiro nas instruções do Lovable |
| 3 - Textos das páginas | Textos prontos das casas e da Gestão Inteligente |
| 4 - imoveis.csv | Lista de imóveis para importar |
| 5 - logo-hr.svg | Logo |

---

## Passo a passo

1. Crie um projeto novo no Lovable.
2. Abra **Project settings → Instructions** (antes chamado de Knowledge) e cole o arquivo 2 inteiro. O limite é de 10.000 caracteres.
3. Para cada etapa abaixo, escolha **Plan** no seletor de modo ao lado do chat. O Lovable escreve o plano sem mexer no código. Revise e só então aprove.
4. Faça **uma etapa por vez**. Teste no computador e no celular antes da próxima.
5. Anexe os arquivos pedidos em cada etapa. Limites do chat: 10 arquivos por mensagem, 15 MB de imagens por mensagem e 20 MB por arquivo no plano gratuito.

---

## Mapa do site (abas)

| Menu | Endereço | Conteúdo |
|---|---|---|
| (logo) | `/` | Home |
| casas | `/casas` | Grade com filtro todos / casa / sobrado |
| gi | `/gestao-inteligente` | Página da Gestão Inteligente |
| apartamentos | `/apartamentos` | Grade |
| oportunidades | `/oportunidades` | Grade ou aviso de vazio |
| lotes | `/lotes` | Grade ou aviso de vazio |
| venda conosco | `/venda-conosco` | 6 etapas + formulário |
| (card) | `/imoveis/casa-ricardo-tuim` | Página completa do imóvel |
| (card) | `/imoveis/casa-tuim` | Página completa do imóvel |

---

## Identidade

### Cores

| Nome | Hex | Uso |
|---|---|---|
| bege | `#E5E1DD` | Fundo principal |
| branco | `#FFFFFF` | Blocos alternados |
| marrom | `#48332A` | Títulos, preços, menu, tours, rodapé |
| texto | `#696159` | Corpo |
| texto suave | `#8C857C` | Placeholders de formulário |
| texto claro | `#C3BEB6` | Texto sobre marrom |
| linha | `#C4BEB6` | Divisórias |
| fundo do menu | `#D6D1CB` | Menu lateral e foto vazia |
| faixa | `rgba(219,219,219,.55)` | Faixa sobre fotos |

### Fonte: Kanit (Google Fonts), pesos 100, 200 e 300

| Elemento | Peso | Tamanho | Espaçamento entre letras |
|---|---|---|---|
| Nome na capa do imóvel | 100 | 36 a 88px | 8px |
| Rótulo sobre faixa | 100 | 40 a 88px | 4,5px |
| Título de seção | 100 | 38 a 78px | 4,5px |
| Frase de destaque (sobre nós) | 100 | 22 a 30px | 2px |
| Corpo | 200 | 20px (celular 18px) | 1px |
| Nome no card | 200 | 19px, maiúsculas | 4px |
| Preço | 200 | 21px | 1,5px |
| Detalhes do card | 300 | 16px | 1,5px |
| Menu lateral | 200 | 22px | 1,5px |
| Filtros | 300 | 16px, maiúsculas | 3px |
| Rodapé | 200 | 17px | 1,5px |

### Medidas gerais

| Item | Computador | Celular |
|---|---|---|
| Padding de seção | 110px 6vw | 80px 20px |
| Cabeçalho | 24px 40px | 18px 20px |
| Topo de página interna | 170px | 130px |
| Menu lateral | 340px | até 85% da tela |
| Logo no topo / rodapé | 44px / 76px | igual |
| Colunas de imóveis | 3 (2 até 1100px) | 1 |
| Largura máxima de grades | 1500px | tela |
| Largura máxima de texto + imagem | 1300px | tela |
| Largura máxima do formulário | 820px | tela |

---

## Fotos, vídeo e placeholders

**Regra do placeholder:** enquanto não houver foto, mostrar um bloco em degradê bege (`#D6D1CB` → `#C4BEB7`) com o nome do espaço centralizado, em maiúsculas, 15px, letras espaçadas 4px, marrom a 45%. Sobre fundo escuro (capa e divisores), usar degradê marrom (`#5B4638` → `#3A2A22`) com texto branco a 40%.

**Formato:** JPG, qualidade 80 a 85 (plantas: 90 a 93). Nomes em minúsculas com hífen.

### Home e listas

| Espaço | Nome do placeholder | Proporção | Enviar em | Como aparece |
|---|---|---|---|---|
| Vídeo da capa (computador) | `home-1080.mp4` | 16:9 | 1920×1080, até 20 MB | Tela inteira (mín. 520px de altura) |
| Vídeo da capa (celular) | `home-720.mp4` | 16:9 | 1280×720, até 8 MB | Corta as laterais |
| Imagem de espera do vídeo | `home-capa.jpg` | 16:9 | 1920×1080 | Antes de o vídeo carregar |
| Card de imóvel | `slug-do-imovel.jpg` | 4:3 | 1200×900 | cerca de 400×300 |
| Miniatura de tour | automática do YouTube | 16:9 | 1280×720 | até 1100px com 1 vídeo |
| Foto do sobre nós | `sobre-escritorio.jpg` | 4:5 | 1200×1500 | metade da largura |

### Página de imóvel

| Espaço | Placeholder | Proporção | Enviar em | Como aparece |
|---|---|---|---|---|
| Capa (3 fotos) | `foto-hero-1` a `3` | 16:9 | 2400×1350 | Tela inteira |
| Mosaico 1 | `mosaico-1` | vertical | 1100×1300 | colunas 1–5, linhas 1–9 |
| Mosaico 2 | `mosaico-2` | 1:1 | 1000×1000 | colunas 6–9, linhas 2–7 |
| Mosaico 3 | `mosaico-3` | 3:4 | 900×1200 | colunas 10–12, linhas 1–6 |
| Mosaico 4 | `mosaico-4` | 4:3 | 1300×1000 | colunas 7–11, linhas 8–13 |
| Mosaico 5 | `mosaico-5` | 3:2 | 1300×870 | colunas 2–6, linhas 10–14 |
| Divisores | `divisor-interiores`, `-quartos`, `-externa` | 16:9 | 2400×1350 | 78% da altura da tela |
| Galerias | `interior-1…`, `quarto-1…`, `externa-1…` | 1:1, assunto no centro | 1600×1600 | 2 colunas, 74% da altura |
| Diferencial largo | `dif-arquitetura` | 16:9 | 1600×900 | largura da coluna |
| Diferencial em dupla | `dif-chuveiro`, `dif-lounge` | 3:2 | 1200×800 | duas lado a lado |
| Destaque de material | `madeira` | vertical | 1200×1400 | metade da largura |
| Plantas | `planta-baixa`, `paisagismo` | original | 2600px no maior lado | clicar amplia |

**Grade do mosaico:** 12 colunas, linhas de 52px, espaço de 18px, padding 110px 6vw 90px. No celular: 6 colunas, linhas de 38px, e o mosaico 5 some.

### Onde estão os arquivos de hoje

- Vídeo e capa: `Site HR/assets/video/`
- Fotos da Casa Ricardo Tuim: `Site HR/imoveis/casa-ricardo-tuim/img/`
- Fotos da Gestão Inteligente: `Site HR/gi/img/`
- Fotos da Casa Tuim: estão embutidas dentro do HTML e **ainda precisam ser separadas**.
- Fotos dos outros imóveis e do escritório: são links do site atual (estão no CSV). **Precisam ser copiadas** antes de o site antigo sair do ar.

**Sobre o vídeo:** a documentação não lista vídeo entre os anexos do chat, e arquivos salvos no código têm limite de 10 MB. Envie pelo armazenamento do projeto (**More → Storage**). Baldes públicos vêm bloqueados por padrão, então peça ao Lovable para liberar a leitura pública apenas do vídeo e das fotos do site.

---

## Estrutura de cada página

### Home
1. **Capa:** vídeo em tela inteira, automático, sem som, em repetição, sem texto por cima. Degradê preto 40% no topo para o logo aparecer. Quem usa "reduzir movimento" vê só a imagem de espera.
2. **imóveis em destaque** (bege): subtítulo, grade com 6 cards, link "ver todas as casas".
3. **tours no youtube** (marrom): subtítulo, vídeo grande com botão de play em círculo (58px). O player abre em janela escura e só carrega no clique. Link "ver o canal completo". Com mais vídeos: 4 colunas, o primeiro ocupando 2×2.
4. **sobre nós** (branco): foto à esquerda; à direita título, frase, 2 parágrafos, 3 destaques (Sinop · Alto padrão · J-18050) e links para Gestão Inteligente e Instagram.
5. **fale conosco** (bege): formulário.
6. Faixa diagonal e rodapé.

**Textos da home**
- Destaques: "Uma seleção dos principais imóveis da HR em Sinop."
- Tours: "Conheça as casas por dentro, em vídeo, antes mesmo da visita."
- Vídeo: `tZC5HfiYYkg` · "Tour pela casa de 23 milhões em Sinop · living, cozinha, cinema e closet"
- Frase: "Você é único e merece um atendimento exclusivo."
- Parágrafo 1: "A HR Imóveis, de Hans Rodovalho, é especializada em imóveis de alto padrão em Sinop, Mato Grosso. O atendimento é personalizado, da primeira conversa à negociação."
- Parágrafo 2: "Com a Gestão Inteligente, a venda é conduzida por uma única empresa: filtragem de compradores, apresentação controlada e visitas qualificadas."
- Contato: "Conte o que você procura. Nossa equipe responde pelo WhatsApp."

### Páginas de categoria
Título centralizado, subtítulo, filtros (só em casas), grade de cards e formulário em fundo branco.

| Página | Subtítulo | Aviso quando vazia |
|---|---|---|
| casas | Casas e sobrados em Sinop. | |
| apartamentos | Apartamentos em Sinop. | |
| oportunidades | Imóveis com condições especiais de negociação. | Novas oportunidades serão publicadas aqui. Fale com a HR para receber as opções em primeira mão. |
| lotes | Lotes para construir ou investir. | Os lotes disponíveis serão publicados aqui. Fale com a HR para saber o que temos hoje. |

**Card:** foto 4:3, nome, local, "X m² de terreno · Y m² construídos" e preço. Sem preço: "Consulte o valor". Imóvel sem página própria abre o link externo em nova aba.

### Página de imóvel (modelo)
Mesma ordem para todos. Seção sem conteúdo não aparece.

1. Capa com carrossel de 3 fotos (troca a cada 6s), setas finas, nome em minúsculas e linha de localização.
2. Mosaico com faixa e rótulo "a casa".
3. Apresentação (branco): nome em maiúsculas, textos e ficha em números grandes (42px): terreno, construída, suítes, vagas.
4. Diferenciais (bege): linhas numeradas, título à esquerda e itens em 2 colunas à direita, texto escuro.
5. Material em destaque (branco): foto + texto + 3 números + 4 etapas.
6. Divisor "interiores" → galeria com legendas.
7. Divisor "quartos" → galeria.
8. Divisor "área externa" → galeria.
9. Paisagismo (branco): planta ampliável e lista de espécies.
10. Planta baixa: planta ampliável e tabela de ambientes com áreas.
11. Formulário "fale conosco".

O menu lateral mostra os 6 itens do site e, abaixo de uma linha, o título "nesta casa" com os atalhos das seções.

Nas páginas de imóvel os pontos de quebra atuais são 1000px e 820px (galerias em 1 coluna até 820px).

### Gestão Inteligente
1. Capa com 3 fotos: "gestão inteligente" + "A forma mais precisa de vender um imóvel de alto padrão".
2. Mosaico "o que é" + texto de abertura.
3. Divisor "como funciona" → 6 etapas em 2 colunas (1 a 3 à esquerda, 4 a 6 à direita).
4. Dois blocos lado a lado: gestão do imóvel e filtragem.
5. Divisor "proteção" → número grande "10% a 20%".
6. "etapas": 120 dias e lista de 7 itens.
7. "check-in": 4 indicadores.
8. Contrato e compromisso.

### Venda conosco
Título, frase "Um imóvel de alto padrão não se vende pela quantidade de visitas, e sim pela qualidade de cada uma delas.", 6 etapas em 3 colunas, link para a Gestão Inteligente e formulário "anuncie seu imóvel".

---

## Prompts prontos (um por vez, no modo Plan)

### Etapa 1 · Base
> Crie a base do site seguindo as instruções do projeto: tokens de cor, fonte Kanit, cabeçalho, menu lateral, faixa diagonal, rodapé e as páginas vazias /, /casas, /gestao-inteligente, /apartamentos, /oportunidades, /lotes e /venda-conosco. Use o logo anexado. Não crie conteúdo ainda.

Anexe: `5 - logo-hr.svg`.

### Etapa 2 · Imóveis
> Crie no banco a tabela de imóveis com: slug, nome, tipo (casa, sobrado, apartamento, lote), categorias (lista), destaque, ordem, local, area_terreno, area_construida, preco (opcional), foto_capa, link_externo e publicado. Importe o CSV anexado. Visitantes podem apenas ler imóveis publicados; ninguém sem login de administrador pode criar, editar ou apagar. Depois crie o card e as páginas de casas (com filtro todos / casa / sobrado), apartamentos, oportunidades e lotes, com os avisos de página vazia que vou colar abaixo.

Anexe: `4 - imoveis.csv`. Cole a tabela de subtítulos e avisos.

### Etapa 3 · Home
> Monte a home nesta ordem: capa em vídeo, imóveis em destaque, tours no youtube, sobre nós e fale conosco. Siga a estrutura e use exatamente os textos que vou colar. Crie placeholders para o vídeo e para a foto do escritório.

Cole a seção "Home" deste guia. Depois envie o vídeo pelo Storage e peça para ligar à capa.

### Etapa 4 · Formulários e venda conosco
> Crie o formulário reutilizável descrito nas instruções, que abre o WhatsApp com a mensagem preenchida identificando a página de origem. Monte a página venda conosco com os textos que vou colar.

Cole a seção "Venda conosco" deste guia e as 6 etapas do arquivo 3.

### Etapa 5 · Modelo de página de imóvel
> Crie um modelo reutilizável em /imoveis/[slug] com as seções na ordem que vou colar, usando placeholders nomeados nas medidas indicadas. Seções sem conteúdo não aparecem. Preencha o modelo com a Casa Ricardo Tuim usando somente os textos anexados.

Cole a seção "Página de imóvel" e a tabela de fotos. Anexe o arquivo 3. Envie as fotos em lotes de até 10 por mensagem.

### Etapa 6 · Casa Tuim
> Use o mesmo modelo para a Casa Tuim, só com os textos anexados. Não mostre as seções para as quais não há conteúdo.

### Etapa 7 · Gestão Inteligente
> Monte a página /gestao-inteligente na ordem que vou colar, com os textos do arquivo anexado, sem reescrever nada.

### Etapa 8 · Painel de cadastro (opcional, recomendado)
> Crie uma área /admin protegida por login, só para administradores que eu autorizar, para cadastrar, editar, ordenar, destacar e despublicar imóveis, enviar fotos e editar a lista de tours do YouTube. Não permita cadastro público de usuários. Revise as regras de acesso do banco e do armazenamento.

### Etapa 9 · Revisão e publicação
> Revise o site inteiro: celular a partir de 360px, sem rolagem horizontal, peso das imagens, título e descrição de cada página, links, formulários e acessibilidade. Liste os problemas antes de corrigir.

---

## Publicar

1. Clique em **Publish** no canto superior direito. O endereço `.lovable.app` é gratuito.
2. Domínio próprio (**More → Domains**) exige plano pago. Siga os registros DNS mostrados na tela; a propagação pode levar até 72 horas.
3. **Atenção antes de usar o domínio `hansrodovalho.com.br`:** 30 imóveis do CSV abrem a página deles no site atual. Quando o domínio apontar para o novo site, esses links quebram e o site atual deixa de responder nesse endereço. Antes disso, copie as fotos e crie as páginas desses imóveis com o modelo da etapa 5. Verifique também se há e-mails no domínio, para não alterar os registros deles.
4. Os endereços das páginas antigas vão mudar. Peça ao Lovable redirecionamentos para as principais, para não perder acessos do Google.

---

## Conferir antes de publicar

- [ ] WhatsApp (66) 99671-2941 é o destino certo dos formulários?
- [ ] Tempo de mercado: o site atual diz 12 anos e o documento de estratégia diz 15. Hoje o texto não cita.
- [ ] Casa Tuim continua à venda?
- [ ] Preços do CSV estão atualizados? Vieram do site atual em 30/11/2026.
- [ ] Imóveis de oportunidades e lotes definidos?
- [ ] Imóveis da seção "Imóveis Padrão" do site atual (fora os 2 apartamentos) ainda não estão no CSV.
- [ ] Fotos copiadas do site atual.
- [ ] Nenhum card aponta mais para o site atual.
- [ ] Política de privacidade tem página no novo site (o link atual aponta para o site antigo).
