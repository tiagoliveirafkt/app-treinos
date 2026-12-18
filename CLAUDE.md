# App de treinos

PWA pessoal para registrar treinos de academia e calistenia e acompanhar a evolução. Substitui a conversa de WhatsApp usada hoje. Usuário inicial: uma pessoa, Android; precisa funcionar também na web e no iPhone.

A especificação completa está em [docs/especificacao.md](docs/especificacao.md). Ela é a fonte da verdade: em caso de dúvida sobre regra de negócio, fórmula ou tela, consulte-a antes de decidir.

## Comandos

- `npm run dev`: servidor de desenvolvimento (o service worker não roda em dev).
- `npm run build`: checa tipos (`tsc -b`) e gera `dist/` com o service worker.
- `npm run preview`: serve o build; use para testar PWA e offline.
- `npm run lint`: oxlint.
- `npm test`: Vitest uma vez (`npm run test:watch` para modo contínuo). O IndexedDB dos testes vem do `fake-indexeddb` (`src/test/setup.ts`).
- `npm run icons`: regenera os ícones PNG a partir de `public/favicon.svg`.

Antes de dar uma fase por concluída: `npm test`, `npm run lint` e `npm run build` sem erros.

## Stack (decidida, não trocar sem pedir)

| Camada | Escolha |
| --- | --- |
| Interface | React 19 + TypeScript + Vite |
| Rotas | React Router (modo data: `createBrowserRouter`) |
| Estilo | Tailwind CSS v4 (plugin `@tailwindcss/vite`, sem arquivo de config) |
| PWA e offline | vite-plugin-pwa (`generateSW`, `registerType: 'prompt'`) |
| Banco local | IndexedDB via Dexie (fase 2) |
| Nuvem | Supabase, Postgres + auth + RLS por usuário (fase 7) |
| Sincronização | Módulo próprio: envia linhas alteradas, baixa as remotas, vence o `updatedAt` mais recente |
| Gráficos | Recharts; calendário estilo GitHub desenhado à mão |
| Cálculos | `src/metrics/`: funções puras testadas com Vitest |
| Hospedagem | Vercel (SPA com rewrite para `index.html`) |

## Princípios que guiam todas as decisões

1. **Offline primeiro.** O Dexie é a fonte da verdade no aparelho. A tela nunca espera a rede. Fluxo: tela → Dexie (gravação imediata) → fila de sync → Supabase quando online. Leituras e indicadores vêm sempre do Dexie.
2. **Registro em segundos.** Cada série é salva na hora em que o usuário toca em salvar (nada se perde se o app fechar). Valores da última vez já vêm preenchidos; repetir uma série custa no máximo 2 toques. Botões grandes, uso com uma mão, teclado numérico.
3. **Dados brutos, indicadores calculados.** Nunca salvar um indicador. Tudo é derivado das séries na hora, para que fórmulas novas valham para todo o histórico. A camada `metrics/` é isolada e fácil de trocar.
4. **Flexível como o WhatsApp.** Fichas fixas, mas qualquer exercício pode ser trocado, adicionado, reordenado ou pulado durante a sessão; existe treino livre sem ficha.

## Modelo de dados (resumo)

Sete entidades: `Exercise`, `WorkoutTemplate`, `TemplateExercise`, `Session`, `SessionExercise`, `SetEntry`, `BodyMeasurement`. Os tipos completos estão na especificação.

- Toda linha tem `id` (UUID gerado no aparelho), `createdAt`, `updatedAt`, `deletedAt`. Exclusão é sempre lógica (`deletedAt`), nunca apagar linhas.
- `loadKg` é sempre a **carga total**. Se o usuário digita só anilhas, somar `barWeightKg` e marcar `loadEnteredAsPlates`.
- Exercício com peso corporal: `loadKg` é a carga extra (ou null); os cálculos somam o peso corporal mais recente.
- `reps` null em `load_reps` significa `defaultReps` (12).
- `SetEntry.loggedAt` guarda o horário exato em que a série foi salva (usado para duração, ritmo e, no futuro, descanso automático).
- Data de nascimento fica em settings; idade é calculada.
- Bloco de core (fase 3b): `Exercise` tem `coreCategory`, `demands`, `isSkill`, `minDaysBetween`, `maxPerWeek`; `WorkoutTemplate` tem `coreFocus` e `coreAvoidDemands`; `SessionExercise` tem `block` (`skill` | `main` | `core_finisher`), `supersetGroup` e `suggested`.

## Regras de negócio que não são óbvias

- **Próximo treino:** ficha com `rotationOrder` seguinte à do último treino feito. Fichas com o mesmo `rotationGroup` (Perna A e Perna B) dividem um slot (mesmo `rotationOrder`) e se alternam a cada rodada. A rotação é manipulada como lista de slots em `domain/rotation.ts`; posições ficam sempre contíguas a partir de 1, e `rotationGroup` é guardado normalizado (minúsculo, sem espaços nas pontas).
- **Último registro** de um exercício: a sessão mais recente, anterior à atual, em que ele não foi pulado e tem séries (`domain/lastRecord.ts`).
- **Pré-preenchimento** (`prefillNextSet` em `domain/sets.ts`): enquanto as séries de hoje repetem as da última vez, segue a série seguinte da última vez (respeita pirâmides); se o usuário mudou algo hoje, repete a última série de hoje; sem histórico, reps padrão e carga vazia. Aquecimento não entra.
- **Treino em andamento** = sessão viva com `finishedAt` null; só um por vez. Treino livre e fichas fora da rotação não mexem na rotação.
- Exercício da sessão com séries não pode ser trocado nem removido (só pulado); registrar uma série desfaz o "pulado". Trocar = mudar o `exerciseId` da linha (os desvios da ficha são calculados comparando com a ficha).
- Textos digitados durante o treino (nota do dia, regulagem) gravam sozinhos com `useAutosave` (pausa na digitação, app em segundo plano ou tela fechada), nunca só no `onBlur`.
- **Cálculos excluem** séries de aquecimento e exercícios pulados, sempre.
- **1RM estimado** (Epley) só com reps de 1 a 12: `C_ef × (1 + reps/30)`.
- **Sugestão de meta:** se `increaseNext`, ou se todas as séries atingiram as reps com esforço fácil: +2,5 kg; em reps +1, em tempo +5 s.
- **Sequência** nunca zera o histórico: mostra a atual e a recorde.
- **Grupo muscular:** músculos secundários contam 0,5 série.
- **Core do dia** (`domain/coreSuggestion.ts`, regras da seção "Bloco de core" da spec): candidatos são exercícios com grupo principal `core` possíveis no local; saem os do treino anterior (qualquer ficha) e os que ferem `minDaysBetween`/`maxPerWeek`; no finalizador saem os que exigem algo de `coreAvoidDemands` da ficha. Habilidade (`isSkill`) vai para o início: até `maxSkill` vagas, desde que o finalizador fique com pelo menos 2, preferindo a que está no foco ou usa o que a ficha treina (L-sit no Peito). O finalizador começa pelo `coreFocus`, completa com outras categorias alternando, até `targetCount`, e forma um biset/triset (`supersetGroup` 1).
- **As regras do core ficam em dados, nunca em código:** categoria, exigências e intervalos no exercício; foco e "evitar" na ficha; quantidades (`targetCount`, `maxSkill`) em `settings` (`coreRules`, editável no Perfil). Nada de nome de exercício no código da sugestão.
- O core é sugerido ao iniciar qualquer treino (ficha ou livre), marcado `suggested`, e é editável: outra sugestão, trocar, remover, adicionar, mover de bloco. Sessão sem core mostra o cartão "Core do dia". A ordem muda arrastando (toque longo de ~0,4 s no exercício, `SortableList`), sem atravessar blocos; a lista da sessão é ordenada por bloco e depois `order`.
- **Cronômetros** calculam o tempo pelo horário de início (não por contagem de ticks), para ficarem certos depois de a tela bloquear. A lógica pura está em `domain/timers.ts`.
- **Descanso** é manual (botão na tela do exercício), um por vez, e aparece numa barra fixa acima das abas em qualquer tela. O alvo vem de `restTargetSec` do exercício e pode ser ajustado só para aquele descanso. O estado em andamento fica no `localStorage` (`app/restTimer.ts`): é estado de tela, não dado. A próxima série salva na sessão grava o tempo em `restSec` e encerra o descanso; um descanso encerrado há mais de 10 min não vale. Finalizar ou descartar o treino apaga o descanso.
- **Aviso de alvo** (descanso e série por tempo): vibração + bipe pelo Web Audio (destravado no toque que inicia o cronômetro) + mudança de cor. Toca uma vez; se o app volta mais de 10 s depois do alvo, só marca, sem tocar. Com cronômetro correndo, a tela fica acesa (`useWakeLock`).
- **Série por tempo:** "Cronometrar série" abre um cronômetro de tela cheia (contagem 3, 2, 1; meta = segundos do formulário); "Parar" preenche os segundos e o usuário salva.
- **Indicadores (fase 5)** são calculados em `src/metrics/` a partir de `SessionBundle` (sessão + itens com exercício e séries), montados por `db/history.ts` (`useHistory` lê tudo uma vez; hooks menores para a hora do treino). Nada é salvo.
  - Semana vai de segunda a domingo; dia é a chave local `AAAA-MM-DD`.
  - Peso corporal numa data: a medição mais recente até aquele dia (ou a mais antiga, se todas forem depois).
  - Duração = última série válida − início. Ritmo usa só séries válidas.
  - Intensidade compara o volume com a média das 5 sessões anteriores da mesma ficha: abaixo de 0,9 leve, até 1,1 normal, acima intenso. Treino livre não tem intensidade.
  - Recorde só existe com histórico anterior (a primeira vez não é recorde). Na hora do treino o aviso conta carga, reps numa carga, 1RM e tempo; volume da sessão só no resumo.
  - Meta de hoje (`metrics/goal.ts`): +2,5 kg na série mais pesada se há carga, +1 rep sem carga, +5 s em tempo.
  - Calendário colore o dia pelo grupo principal dominante, sem contar o core (cores em `MUSCLE_COLORS`, `catalog.ts`).

## Estrutura do código

| Pasta | Conteúdo |
| --- | --- |
| `src/app/` | Rotas, layout com a barra de abas e hooks de app (`useGoBack`, `useNow`, `useAutosave`, `useWakeLock`), o descanso em andamento (`restTimer.ts`) e os avisos de som e vibração (`alerts.ts`) |
| `src/screens/` | Uma tela por arquivo |
| `src/components/` | Componentes reutilizáveis; `ui.tsx` tem os básicos (Button, Field, Chip, Toggle, Segmented, BackHeader…), além de `BottomSheet`, `NumberStepper`, `ExercisePicker`, `SortableList` (arrastar com toque longo), `RestTimerBar`, `SetStopwatch`, `stats.tsx` (blocos de indicador), `charts.tsx` (Recharts com o tema) e `TrainingCalendar` |
| `src/db/` | Dexie (`db.ts`), migrações (`migrations.ts`), tipos (`types.ts`), catálogos de grupos/equipamentos/locais/categorias de core (`catalog.ts`), dados iniciais (`seed.ts`), preferências (`settings.ts`) e um módulo por assunto com escritas e hooks de leitura (`exercises.ts`, `templates.ts`, `sessions.ts`, `core.ts`, `history.ts`) |
| `src/domain/` | Regras puras sem banco nem React (rotação e próximo treino, séries e pré-preenchimento, último registro, sugestão de core, cronômetros, reordenação, datas, filtros, números), cada uma com `.test.ts` ao lado |
| `src/metrics/` | Indicadores, funções puras testadas: `base` (séries válidas, carga efetiva, volume, 1RM), `records`, `goal`, `session` (resumo e intensidade), `calendar` (dias, sequência, frequência), `muscles`, `exercise` (histórico e recordes por exercício), `core`; `fixtures.ts` monta dados de teste |

## Convenções

- Interface toda em **português do Brasil**. Código (nomes de variáveis, funções, tipos) em inglês, como no modelo de dados da especificação. Rotas em português (`/biblioteca/fichas`, `/treino/:sessionId/:itemId`, `/historico/:sessionId` para o resumo, `/evolucao/exercicio/:id`). Telas com gráficos (Evolução, detalhe do exercício) carregam com `lazy` na rota.
- Mobile primeiro: layout pensado para celular em pé, respeitando `env(safe-area-inset-*)` no iPhone. Áreas de toque de pelo menos 44 px.
- Tema escuro, cor de destaque `emerald`.
- Nada de lógica de cálculo ou regra de negócio dentro de componentes: vai para `src/domain/` ou `src/metrics/` com teste.

**Banco local (Dexie)**

- Telas nunca escrevem direto no `db`: usam as funções de `src/db/<assunto>.ts`, que preenchem `id`, `createdAt`, `updatedAt` (via `newRow` e `nowIso` de `rows.ts`) e só atualizam linhas que mudaram.
- Toda escrita atualiza `updatedAt`; exclusão é `deletedAt` preenchido. Leituras filtram com `isAlive`.
- Leitura reativa com `useLiveQuery` (retorna `undefined` enquanto carrega: tratar como "carregando", não como vazio).
- Mudança de esquema = nova `db.version(n)` com `.upgrade()` em `migrations.ts` que preenche os campos novos com padrão, marca `updatedAt` e nunca apaga nada; nunca editar uma versão já publicada. Atualizar também `seed.ts` (o `populate` cria o banco já na versão mais nova) e cobrir a migração com teste (abrir um banco antigo de verdade). Versão atual: 2.
- Grupos musculares, equipamentos e locais são guardados como chave (`'triceps'`, `'barra_fixa'`, `'gym'`); o rótulo vem de `catalog.ts`. O grupo de abdômen é `core` (era `abdomen` na versão 1).
- Os dados iniciais (32 exercícios comuns, 18 de core da spec com categoria e exigências, e as 5 fichas da rotação com foco de core, sem exercícios) entram só quando o banco é criado (`db.on('populate')`). Em banco existente, a migração da versão 2 acrescenta o core e junta com exercícios de mesmo nome (ou nome antigo, via `aliases`).
- Números digitados aceitam vírgula: usar `parseDecimal`/`formatDecimal` de `domain/numbers.ts`.
- Exercícios não são excluídos, só arquivados (o histórico aponta para eles). Fichas podem ser excluídas (lógico).

## Limitações conhecidas

- iPhone (Safari) não vibra em PWA: o aviso de fim de descanso é visual e sonoro (o bipe não toca com o iPhone no silencioso).
- Com o app em segundo plano ou a tela desligada, o navegador congela os cronômetros: o aviso só toca se o app estiver aberto (por isso a tela fica acesa durante o cronômetro). O tempo continua certo ao voltar.
- Navegadores podem apagar dados locais: pedir `navigator.storage.persist()` e manter a sync com o Supabase.
- Supabase com Row Level Security desde o início, mesmo com um usuário só.

## Fases de desenvolvimento

Implementar uma fase por vez e testar no celular ao fim de cada uma.

1. **Base do projeto** ✅ Vite + React + TS + Tailwind, PWA instalável offline, cinco abas (Hoje, Evolução, Histórico, Biblioteca, Perfil), configuração de deploy na Vercel.
2. **Dados locais** ✅ esquema Dexie das sete entidades, biblioteca de exercícios (criar, editar, filtrar), fichas e ordem da rotação.
3. **Registro do treino** ✅ tela Hoje com próximo treino, sessão em andamento, exercício com séries pré-preenchidas, aquecimento, carga total, esforço, subir carga, notas, pular e trocar exercício, treino livre.
3b. **Bloco de core** ✅ campos novos (esquema versão 2 com migração), exercícios de core com categoria e exigências, foco de core por ficha, core do dia sugerido e editável na sessão (habilidade no início, biset/triset no fim).
4. **Cronômetros** ✅ descanso manual com alvo e aviso (barra fixa, `restSec` na série seguinte), séries por tempo com cronômetro de tela cheia, e reordenar exercícios da sessão arrastando.
5. **Indicadores** ✅ `metrics/` com testes; indicadores da hora do treino, resumo da sessão, tela Evolução, detalhe do exercício, calendário.
6. **Perfil e corpo:** medições, IMC, força relativa, exportar dados em JSON.
7. **Nuvem:** Supabase com auth e RLS, sincronização em segundo plano, indicador de status.

Fora da v1 (não implementar sem pedir): descanso automático, índice de intensidade refinado, importação do WhatsApp, histórico de dores, multiusuário, análise temporal por ficha.
