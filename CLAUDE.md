# App de treinos

PWA pessoal para registrar treinos de academia e calistenia e acompanhar a evolução. Substitui a conversa de WhatsApp usada hoje. Usuário inicial: uma pessoa, Android; precisa funcionar também na web e no iPhone.

A especificação completa está em [docs/especificacao.md](docs/especificacao.md). Ela é a fonte da verdade: em caso de dúvida sobre regra de negócio, fórmula ou tela, consulte-a antes de decidir.

## Comandos

- `npm run dev`: servidor de desenvolvimento (o service worker não roda em dev).
- `npm run build`: checa tipos (`tsc -b`) e gera `dist/` com o service worker.
- `npm run preview`: serve o build; use para testar PWA e offline.
- `npm run lint`: oxlint.
- `npm run icons`: regenera os ícones PNG a partir de `public/favicon.svg`.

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

## Regras de negócio que não são óbvias

- **Próximo treino:** ficha com `rotationOrder` seguinte à do último treino feito. Fichas com o mesmo `rotationGroup` (Perna A e Perna B) dividem um slot e se alternam a cada rodada.
- **Último registro** de um exercício: a sessão mais recente em que ele não foi pulado.
- **Cálculos excluem** séries de aquecimento e exercícios pulados, sempre.
- **1RM estimado** (Epley) só com reps de 1 a 12: `C_ef × (1 + reps/30)`.
- **Sugestão de meta:** se `increaseNext`, ou se todas as séries atingiram as reps com esforço fácil: +2,5 kg; em reps +1, em tempo +5 s.
- **Sequência** nunca zera o histórico: mostra a atual e a recorde.
- **Grupo muscular:** músculos secundários contam 0,5 série.
- **Cronômetros** calculam o tempo pelo horário de início (não por contagem de ticks), para ficarem certos depois de a tela bloquear.

## Convenções

- Interface toda em **português do Brasil**. Código (nomes de variáveis, funções, tipos) em inglês, como no modelo de dados da especificação.
- Mobile primeiro: layout pensado para celular em pé, respeitando `env(safe-area-inset-*)` no iPhone.
- Tema escuro, cor de destaque `emerald`.
- Telas em `src/screens/`, componentes reutilizáveis em `src/components/`, estrutura do app (layout e rotas) em `src/app/`.
- Nada de lógica de cálculo dentro de componentes: vai para `src/metrics/` com teste.

## Limitações conhecidas

- iPhone (Safari) não vibra em PWA: o aviso de fim de descanso é visual e sonoro.
- Navegadores podem apagar dados locais: pedir `navigator.storage.persist()` e manter a sync com o Supabase.
- Supabase com Row Level Security desde o início, mesmo com um usuário só.

## Fases de desenvolvimento

Implementar uma fase por vez e testar no celular ao fim de cada uma.

1. **Base do projeto** ✅ Vite + React + TS + Tailwind, PWA instalável offline, cinco abas (Hoje, Evolução, Histórico, Biblioteca, Perfil), configuração de deploy na Vercel.
2. **Dados locais:** esquema Dexie das sete entidades, biblioteca de exercícios (criar, editar, filtrar), fichas e ordem da rotação.
3. **Registro do treino:** tela Hoje com próximo treino, sessão em andamento, exercício com séries pré-preenchidas, aquecimento, carga total, esforço, subir carga, notas, pular e trocar exercício, treino livre.
4. **Cronômetros:** descanso manual com alvo e aviso, séries por tempo.
5. **Indicadores:** `metrics/` com testes; indicadores da hora do treino, resumo da sessão, tela Evolução, detalhe do exercício, calendário.
6. **Perfil e corpo:** medições, IMC, força relativa, exportar dados em JSON.
7. **Nuvem:** Supabase com auth e RLS, sincronização em segundo plano, indicador de status.

Fora da v1 (não implementar sem pedir): descanso automático, índice de intensidade refinado, importação do WhatsApp, histórico de dores, multiusuário, análise temporal por ficha.
