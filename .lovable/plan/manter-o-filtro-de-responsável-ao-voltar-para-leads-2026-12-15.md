# Manter o filtro de responsável ao voltar para Leads

## O que muda

- Ao escolher um corretor em **Leads › Responsável**, a escolha será registrada no endereço da página.
- Ao abrir um lead e clicar em **Voltar** — ou usar o botão de voltar do navegador — a aba Leads continuará mostrando somente os leads daquele responsável, sem voltar para “Todos os responsáveis”.
- O filtro continuará valendo no quadro, na lista e no acompanhamento. As opções “Todos os responsáveis” e “Sem responsável” também serão preservadas.
- A permissão permanece como está: somente gestores e administradores veem o filtro; corretores continuam vendo apenas os próprios leads.

## Detalhes técnicos

- Em `src/pages/Leads.tsx`, substituir o estado exclusivamente local do responsável pelo parâmetro de consulta `responsavel`, usando `useSearchParams` de `src/lib/router-compat.tsx`.
- Atualizar o parâmetro ao trocar a seleção, sem criar uma etapa extra desnecessária no histórico. Assim, o retorno já existente de `LeadDetail` recupera o endereço filtrado.
- Acrescentar teste para leitura e atualização do parâmetro e verificar no navegador o fluxo completo: selecionar responsável, abrir lead, voltar e confirmar que a seleção e os resultados continuam filtrados.
