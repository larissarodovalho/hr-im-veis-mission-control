# Mais fotos nas galerias de Terrenos e Lançamentos

## O que muda para quem visita o site

- Cada empreendimento continua mostrando 3 fotos na página (1 grande e 2 menores), como hoje.
- Quando houver mais fotos daquele empreendimento, a terceira foto ganha um sinal de "+" sobre ela.
- Ao clicar em qualquer foto, a foto ampliada abre com todas as imagens do empreendimento (as 3 visíveis e as extras), com setas, contador e play, como já funciona.
- Empreendimentos sem fotos extras ficam exatamente como estão, sem o "+".
- O "chamar no whatsapp" continua sendo o único link para o WhatsApp.

## Fotos extras

- Buscar nas mesmas páginas de origem as demais imagens de cada um dos 18 empreendimentos:
  - Terrenos: Carpe Diem, Aquarela da Mata, Aquarela dos Poemas, Alameda das Cores, Portal da Mata, Mondrian, Aquarela das Artes, Aquarela Brasil, Platini Urban Park, Oásis da Amazônia, Tuim Residencial, Premier Aero Náutico Residencial.
  - Lançamentos: Oikos Bella Suíça, Raízes, Edifício Van Gogh, Parque Sinop, Maison Monet, Duottori Residence.
- Incluir até 9 fotos extras por empreendimento, escolhendo só imagens do próprio empreendimento (fachada, lazer, áreas comuns, vistas aéreas). Ficam de fora plantas, logos, ícones, mapas, artes com texto e fotos de banco de imagens.
- As fotos extras aparecem inteiras na foto ampliada, sem corte.
- Alguns sites têm poucas imagens (por exemplo Platini e Premier); nesses, entram apenas as que existirem.

## Detalhes técnicos

- `src/lib/siteCondominios.ts`: cada item ganha `fotosExtras` (lista, vazia quando não há). As 3 fotos de capa não mudam.
- Imagens extras otimizadas em WebP (largura máxima 1600, proporção original) e enviadas com `lovable-assets create --batch` para `src/assets/condominios/` e `src/assets/lancamentos/`.
- `GaleriasEmpreendimentos.tsx`: o visualizador recebe `[...fotos, ...fotosExtras]`; o terceiro botão mostra a sobreposição "+" quando `fotosExtras.length > 0`, com rótulo acessível "Ver mais N fotos de <nome>".
- `src/styles.css`: classe `.site-condominio-mais` (véu escuro translúcido e "+" em Kanit fino, cantos retos), dentro do escopo `.site`.
- Teste em `src/test/siteCondominios.test.ts`: toda galeria mantém 3 fotos de capa e o "+" só existe quando há extras.
- Conferência no navegador em Terrenos e Lançamentos: "+" visível só onde há extras, contador da foto ampliada igual ao total, todas as imagens carregando.
- Atualizar a memória do site com essa regra.
