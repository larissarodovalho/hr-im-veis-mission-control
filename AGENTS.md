# Architecture rules

- Keep the current property price in `valor` and the optional opportunity reference in `valor_original`; share price inputs, validation and comparison display across CRM/site so existing filters and transactions always use the current price.

- Read owner name and phone through consultar_proprietarios_imoveis, keyed by property ID and restricted to active staff matching the property SELECT roles; never broaden contas RLS or return owners in public payloads, because property consultation must not expose full client records.

- Keep the development showcases on Terrenos, Lançamentos and Invista Fora (`GaleriasEmpreendimentos`, `siteCondominios.ts`; Invista Fora by `REGIOES_INVISTA_FORA` region) separate from CRM property records, with CDN asset pointers and native WhatsApp links derived from siteConfig, because informative galleries do not establish lot availability or prices.

- Share slideshow timing through `ControleFotos` for the property cover and enlarged viewer; start only on explicit play and clean up timers on pause/unmount so photos never advance without consent.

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
- Record a site contact's origin through `chatwoot_receber_conversa` (`p_origem`, `p_imovel`, parsed by `origemDoSite`): new leads get it at insert and already-linked leads get a dated `observacoes` line, never an `interacoes` row, because repeat contacts must be visible without duplicating the lead or counting as a broker attempt.
- Keep Chatwoot API calls in Edge Functions (`_shared/chatwoot.ts`) and pure webhook parsing in `_shared/chatwoot-payload.ts`, because the token must never reach the browser and the parser is unit-tested from `src/test`.
- In `chatwoot_receber_conversa`, every incoming message moves the client's existing lead back to the first stage (resetting `data_entrada`) instead of creating another lead, and the broker comes from the account's active `responsavel_id`, then the lead's active broker, then the round-robin, because returning clients restart service with their history and their broker.
- Hide a lead that has an account from lead funnels only through `leadOcultoPorConta` and count contact attempts through `tentativasDoAtendimento` (`src/lib/leads.ts`), because `leads.reaberto_em`/`leads.conta_id` bring account clients back into the funnel and attempts restart at `data_entrada`; never set `contas.lead_id_origem` for that link, because conversion reports read it.
- Style the public site only through the `.site` wrapper, `--site-*` tokens and `site-*` classes in `src/index.css`; never change the global shadcn tokens or fonts for it, because the CRM shares them.
- Keep public-site menu items, contact links and the list of pages still on the old dark layout in `src/lib/siteConfig.ts`, so header, side menu and footer stay in sync and a page leaves the legacy list when it is rebuilt.
- Render public-site contact with `ContatoWhatsapp` and native anchors derived from `SITE_CONTATOS`, never a lead form; `SiteLayout` intercepts every link to that number and shows `PedirNomeWhatsapp`, whose final button is a native anchor from `linkWhatsAppComNome` (sentence parsed by `nomeDoSite` in `chatwoot-payload.ts`) ending with the `origemContato` line from the path plus `data-origem-whatsapp` or `data-origem-whatsapp-pagina`, because all contacts must reach the chatbot queue without popup blockers; `site_receber_contato` has no UI caller.
- Keep public-site search as the `interpretarBuscaSite` server function (`src/lib/siteBusca.functions.ts`, AI text-to-filters only, no listing data) plus `filtrarBusca` over `imoveis_public` in `src/lib/siteBusca.ts`, with `interpretarBuscaLocal` as fallback, so one tested rule filters and search survives AI outages.
- Render public-site pages as children of the single `SiteLayout` layout route (`src/routes/_publico.tsx`, `<Outlet />`), because header, side menu, analytics and footer must not be duplicated per page.
- Reuse `CategoriaImoveisPage` and paginated `imoveis_public` queries for site categories; define each category once in `filtroCategoria` (`src/lib/siteImoveis.ts`), read by both the query and `pertenceCategoria`, matching recorded property types and the explicit `imoveis` classification flags independently, because editorial classifications must not override CRM type or publication choices and tests must exercise the rule the page queries.
- Request resized property photos through `imagemOtimizada` (default `resize=contain`; width-only `cover` crops the sides); fill 3:2 frames with `object-cover` in lists, thumbnails and the public property cover (`.site-capa-foto`), and use `object-contain` only in the enlarged viewer and the shared link (no side bands).
- Enter property neighbourhoods through `BairroInput` and save them with `limparBairro` (`src/lib/bairros.ts`), because the site filter lists distinct stored names and free typing created duplicate spellings.
- Store one `visitas` row per visited property and derive every visit/property count from `src/lib/visitasRelatorio.ts`, because account summary and Visitas report must agree and mirrors are keyed per visit row.
- Refresh `ContaAgendamentosList` via `refreshKey` after creating a visit; `visitas` has no realtime.
- The app runs on TanStack Start (file routes in `src/routes/`, SSR); pages stay in `src/pages/` and import routing from `@/lib/router-compat`, because the react-router call style is kept and a bare-string `navigate` on the TanStack import is a silent no-op.
- Keep `/crm` client-only (`ssr: false` in `src/routes/crm/route.tsx`) and wrap every CRM route file in `ProtectedRoute` plus its role wrapper, because the session lives in the browser and access must not depend on the layout alone.
- Build link previews in route `head()` from loader data (`src/lib/siteImovelPrevia.ts` for `/imovel/$id`, `previaLink.functions.ts` for `/l/$token`, bots only), with the cover photo at 1200x630; the root keeps the default image, because WhatsApp reads only server HTML and a temporary link must not count a preview as a visit.
- Style with Tailwind v4 in `src/styles.css` (tokens stay HSL triplets read as `hsl(var(--x))`; v3 shadow/blur/ring defaults are pinned in `@theme`), because the CRM was designed on v3 values.
- Keep `react-day-picker` on v8; `calendar.tsx` and callers use its API.
- Represent the houses subfilter for construction listings with the shared CRM property type option, included in the public houses query, so forms and public filtering share one stored value.
- Handle stale-chunk load failures through `src/lib/versaoNova.ts` (root `vite:preloadError` listener, root error component, CRM `ErrorBoundary`), reloading at most once per minute, because tabs open across an update otherwise go blank.
- Keep the Invista Fora regions in `REGIOES_INVISTA_FORA` (`src/lib/siteImoveis.ts`), read by the CRM property forms, the site region row and mirrored by the `imoveis.invista_fora_regiao` check constraint, because a region added in only one place would be unselectable or unfilterable.

- Scope launch cover fitting through `fotoPrincipalInteira` (3:2 fill; originals in the viewer), leaving land galleries unchanged.

- Load GTM only in SiteLayout; leave public paths by full navigation so tags stay out of CRM; send site_page_view without query strings.

- Store property availability reminders as `tarefas` with `imovel_id`, no `conta_id`, assigned to the saved captor (`src/lib/imovelLembretes.ts`), so owner accounts gain no funnel task badges.

- Release imported client lists only via `fila_rodizio_importar`/`fila_rodizio_liberar` (daily cron, own pointer, WhatsApp queue plus `participantes_extras`), so lists become Contas at once and reach brokers gradually; trigger `leads_fila_rodizio_conta_segue_corretor` makes the lead's broker own the released account, and its list tag (`BaseListaBadge`) is never removed.
