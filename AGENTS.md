# Architecture rules

- Submit public-site contacts through `site_receber_contato`, which validates fields, derives ownership from `auth.uid()`, and atomically selects only active broker-role round-robin participants under the Chatwoot queue lock; return no CRM data and deduplicate by submission UUID to prevent leaks and repeated queue turns.

- Store institutional annual VGV targets in `metas_institucionais`, separately from user-linked `metas_vgv`, because HRX Produções is not a person or operational assignee.
- Use `profiles.ativo` and a reversible Auth ban for user deactivation; preserve roles and business links because deactivation must not erase history.
- Enforce active-user access at the Data API pre-request hook, restrictive application RLS policies and Edge Function authentication; keep role lookup unchanged because reports use historical assignees' roles.
- Change account status only through the admin endpoint and emit a data-free private per-user status doorbell because clients must close existing sessions without exposing profile data.
- Build closed-deal responsible options with `listarResponsaveisFechamentos`, combining all broker roles and recorded assignees regardless of active status, so access deactivation does not change historical eligibility.
- Use `consultarPerfisRelatorios` to label inactive report assignees without filtering profiles; keep `nome_original` and stable IDs for identity and legacy name matching because display labels must not change attribution or access checks.
- Default closed-deal reporting to `vendas` with recorded seller/captor participation; keep `conta_fechamentos` as a separate source because legacy records lack reliable sale links and merging them could duplicate totals.
- Assign Chatwoot conversations only through the `chatwoot_receber_conversa` database function, which holds an advisory lock, keys on `leads.chatwoot_conversation_id`, and checks broker roles in the queue query, because distribution must stay restricted, atomic and idempotent under repeated or simultaneous webhooks.
- Match WhatsApp contacts to leads by `leads.telefone_normalizado` (`telefone_chave`: digits, 55 prefix, ninth digit dropped), because Meta delivers Brazilian numbers without the ninth digit.
- Record every `leads.corretor_id` change in `lead_atribuicoes` via the `leads_registrar_atribuicao` trigger, which also restricts reassignment to admin/gestor, so history and permission hold on every code path; client code changes the broker through `sincronizarLeadChatwoot`.
- Keep Chatwoot API calls in Edge Functions (`_shared/chatwoot.ts`) and pure webhook parsing in `_shared/chatwoot-payload.ts`, because the token must never reach the browser and the parser is unit-tested from `src/test`.
- In `chatwoot_receber_conversa`, reuse only leads with no `contas.lead_id_origem` row and pick the broker from an active account's `responsavel_id` before the round-robin, because converted leads are hidden from the Leads screen and existing clients stay with their broker.
- Style the public site only through the `.site` wrapper, `--site-*` tokens and `site-*` classes in `src/index.css`; never change the global shadcn tokens or fonts for it, because the CRM shares them.
- Keep public-site menu items, contact links and the list of pages still on the old dark layout in `src/lib/siteConfig.ts`, so header, side menu and footer stay in sync and a page leaves the legacy list when it is rebuilt.
- Derive legacy public WhatsApp helpers from `SITE_CONTATOS` and use native anchors for contact actions, because all site entry points must share one destination without popup-blocker failures.
- Render public-site contact sections with `ContatoWhatsapp` (a native anchor to the official number) instead of a lead form, because the site owner wants every contact to enter through the WhatsApp chatbot queue; `site_receber_contato` stays in the database but has no UI caller.
- Render public-site pages as children of the single `SiteLayout` route (`<Outlet />`), because header, side menu, analytics and footer must not be duplicated per page.
- Reuse `CategoriaImoveisPage` and paginated `imoveis_public` queries for site categories; match recorded property types and explicit `imoveis.oportunidade` / `imoveis.lancamento` independently, because editorial classifications must not override CRM type or publication choices.
