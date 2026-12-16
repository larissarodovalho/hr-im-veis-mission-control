# Preservar o bairro ao voltar pela seta do navegador

## Resultado esperado
Ao selecionar um bairro, abrir um imóvel e voltar pela seta do Chrome, Safari ou celular, a página deve mostrar o mesmo bairro selecionado e somente os imóveis correspondentes. A faixa de valor e o tipo selecionados também devem continuar iguais.

## Situação verificada
- As categorias já leem os filtros do endereço e atualizam a seleção substituindo a entrada atual do histórico.
- Os cartões abrem a página do imóvel por um link interno.
- Os testes existentes de filtros verificam a transformação dos parâmetros, mas não exercitam o histórico real do navegador.
- A Larissa confirmou que usa a seta do navegador. A causa da falha nesse uso ainda não foi confirmada; não tratar uma nova publicação como solução.

## Etapas
1. **Reproduzir o retorno exato.** Testar seleção de bairro seguida da abertura imediata de um imóvel, além da abertura após a atualização da lista. Conferir endereço, seleção e imóveis antes e depois de voltar. Repetir em tela de celular e, quando disponível, em outro motor de navegador. Comparar a versão oficial com a prévia e verificar erros registrados.
2. **Corrigir o ponto confirmado da navegação.** Se a abertura do imóvel ocorrer antes de o histórico registrar o filtro, garantir que o endereço filtrado seja consolidado antes da abertura. Se o endereço voltar correto, mas a tela não acompanhar, ajustar a leitura e restauração dos filtros no retorno. Manter a alteração restrita às páginas públicas; não modificar a navegação do CRM nem criar uma lembrança permanente que reaplique filtros depois de limpar.
3. **Cobrir todas as categorias que compartilham o comportamento.** Casas, Apartamentos, Oportunidades, GI e listagens de Lançamentos; respeitar os filtros próprios de região em Invista Fora e empreendimento em Terrenos. Trocar de categoria pelo menu continua abrindo a nova categoria normalmente.
4. **Verificar a correção.** Manter testes que exercitem a causa encontrada. No navegador, conferir bairro sozinho, bairro com valor/tipo, abertura imediata, seta de voltar, avançar e voltar novamente, recarga e limpeza dos filtros. Os mesmos imóveis devem reaparecer, não apenas o nome do bairro.

## Detalhes técnicos
- Revisar `CategoriaImoveisPage`, `TerrenosPage`, `CartaoImovel`, `siteFiltrosUrl` e o uso de `router-compat` no site.
- Preferir a leitura e atualização nativas do estado de busca do TanStack nas páginas públicas se a reprodução apontar a camada de compatibilidade como causa.
- Não alterar critérios de seleção dos imóveis, dados, fotos, preços ou identidade visual.
- Validar a compilação e os testes após a alteração. A confirmação no domínio oficial depende de publicar a correção e repetir o teste lá; não declarar resolvido nesse domínio antes dessa conferência.
