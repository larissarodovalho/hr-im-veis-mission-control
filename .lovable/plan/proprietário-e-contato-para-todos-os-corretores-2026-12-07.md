# Proprietário e contato para todos os corretores

## Objetivo
Permitir que todos os corretores, incluindo Douglas e Jorge, consultem o nome e o telefone do proprietário dos imóveis dentro do CRM, sem publicar esses dados no site.

## Situação verificada
- Os cartões e detalhes dos imóveis já têm espaço para o nome do proprietário.
- A consulta atual carrega apenas o nome, não o telefone.
- O acesso às contas é restrito por responsável, criador e outros vínculos autorizados; portanto, consultar a conta diretamente não garante que um corretor consiga ver o proprietário de cada imóvel.

## Alterações propostas
1. Disponibilizar consulta somente de nome e telefone do proprietário vinculado a um imóvel que o corretor tenha permissão para consultar.
2. Mostrar essas informações nos cartões e na janela de detalhes da aba Imóveis, com telefone clicável para ligação.
3. Informar quando não houver proprietário vinculado ou telefone cadastrado, sem inventar informações.
4. Manter os acessos atuais de administradores e gestores, sem liberar edição, exclusão ou acesso geral às contas dos proprietários.
5. Não incluir nome e telefone do proprietário no site, nas galerias públicas ou nos links compartilhados.

## Segurança e detalhes técnicos
- Criar consulta autenticada e restrita que valide usuário ativo, papel autorizado e acesso ao imóvel, retornando somente nome e telefone do proprietário vinculado.
- Não ampliar as políticas gerais de leitura de contas e não retornar CPF, documentos, notas ou histórico comercial.
- Reutilizar a consulta na listagem e nos detalhes, preservando as restrições da aba Vendidos.

## Verificação
- Testar acesso permitido para corretores e bloqueio para visitantes, usuários desativados e imóveis sem acesso autorizado.
- Conferir nome e telefone na tela com sessão de corretor, incluindo Douglas e Jorge quando houver sessão disponível.
- Verificar proprietário ausente, telefone ausente e comportamento do telefone clicável.
- Confirmar que a consulta pública de imóveis não passou a expor dados dos proprietários.
