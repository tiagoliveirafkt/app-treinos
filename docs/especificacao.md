# App de treinos: especificação para o Claude Code

Dec 17, 2026 · @Tiago

## Visão geral e princípios

Um app pessoal (PWA) para registrar treinos de academia e calistenia, que substitui a conversa de WhatsApp usada hoje e mostra a evolução ao longo do tempo. Usuário inicial: uma pessoa só, com celular Android; deve funcionar também na web e no iPhone.

**Princípios de produto**

- **Offline primeiro:** tudo funciona sem internet durante o treino. A nuvem serve para backup e para acessar pelo computador.
- **Registro em segundos:** o usuário preenche cada série logo depois de executá-la, com o último treino já preenchido. Nada de marcar início de série.
- **Dados brutos, indicadores calculados:** o app guarda tudo que acontece (incluindo o horário em que cada série foi salva) e calcula os indicadores na hora. Nenhum indicador é armazenado, para que fórmulas novas valham para todo o histórico.
- **Flexível como o WhatsApp:** fichas fixas, mas qualquer exercício pode ser trocado, adicionado ou pulado na hora; treinos livres fora da academia.

**Contexto do usuário**

- Rotação fixa: Peito e tríceps, Ombro, Costas e bíceps, Perna (alternando Perna A e Perna B a cada rodada).
- Mistura musculação (carga e repetições) com calistenia (repetições, tempo, progressões como tuck, L-sit, dragon flag).
- Quando só anota a carga, fez 12 repetições. “t.” significa carga total (anilhas mais barra).
- Faz séries de aquecimento em alguns exercícios. Faz core (abdominal) em todo treino, 2 ou 3 exercícios que mudam de um dia para o outro (seção Bloco de core).
- Marcadores usados hoje: 🆙 subir carga na próxima vez; ☠️ ou 💀 muito difícil.

## Funcionalidades

A v1 substitui o WhatsApp no treino e já entrega os primeiros indicadores de evolução. O resto fica registrado para versões seguintes.

**v1**

1. **Próximo treino sugerido:** segue a rotação (Peito e tríceps, Ombro, Costas e bíceps, Perna A ou B alternando) a partir do último treino feito. O usuário pode escolher outro.
2. **Fichas de treino:** cada ficha tem uma lista ordenada de exercícios padrão. Na sessão, qualquer exercício pode ser trocado, adicionado, reordenado ou pulado.
3. **Treino livre:** sessão sem ficha, para treinos fora da academia.
4. **Biblioteca de exercícios:** nome, grupo muscular principal e secundários, equipamento, local (academia, casa, rua), tipo de medida, reps padrão, se usa peso corporal, peso da barra, dica de execução e regulagem do aparelho. Filtros por grupo, local e equipamento (“o que posso fazer hoje”).
5. **Registro de séries pré-preenchido:** ao abrir um exercício, os valores da última vez aparecem prontos; o usuário confirma ou ajusta. Reps padrão 12 quando não informado. Carga pode mudar por série. Opção de carga total (o app soma anilhas e barra).
6. **Séries de aquecimento:** marcadas e excluídas dos cálculos.
7. **Marcadores e notas:** por exercício na sessão, marcador de esforço (fácil, ok, difícil) e de “subir carga na próxima”; nota do dia (sensações, dores). A dica fixa de execução fica no exercício.
8. **Cronômetro de descanso manual:** botão para iniciar; descanso alvo opcional por exercício com aviso (vibração no Android).
9. **Séries por tempo:** cronômetro para prancha, L-sit, etc., em segundos.
10. **Indicadores na hora do treino e tela de evolução** (detalhes em Indicadores e fórmulas).
11. **Histórico e calendário estilo GitHub:** dias treinados coloridos, contagem de sequência sem zerar, e a lista de todas as sessões. Ao tocar numa sessão, vê tudo o que foi feito e as estatísticas daquele treino.
12. **Perfil corporal:** altura, peso e idade, com histórico de medições.
13. **Offline completo e sincronização com a nuvem** quando houver internet.

**Futuro**

- Descanso automático: iniciar ao salvar a série, fechar ao salvar a próxima, e estimar o tempo de execução com base no histórico de horários das séries.
- Índice de intensidade refinado (fórmulas com base no histórico pessoal, com apoio de literatura de fisiologia).
- Importar o histórico do WhatsApp.
- Histórico de dores por região do corpo.
- Uso por outras pessoas (contas, compartilhamento).
- Análise temporal por ficha e por grupo muscular: cada estatística da sessão vira uma série no tempo (volume, fadiga, ritmo, densidade, força), com tendências, platôs e comparação entre períodos. Não exige dados novos: tudo sai das sessões já registradas.

## Bloco de core (abdominal em todo treino)

Toda sessão tem 2 ou 3 exercícios de core, que mudam de um treino para o outro. O app sugere o core do dia a partir do que foi feito no treino anterior e da ficha de hoje; o usuário aceita, troca ou edita. Objetivo de longo prazo: front lever.

**Categorias de core**

| Categoria | Exercícios | Exige |
| --- | --- | --- |
| Isometria e anti-extensão | Tuck front lever (hold e negativas), L na barra, L-sit, canoinha (hollow hold), prancha RKC, prancha padrão | Pegada e ombros (front lever, L na barra); tríceps (L-sit) |
| Alavanca longa e excêntricos | Dragon flag, leg raises no banco romano, tesoura (flutter kicks), estrela | Flexores do quadril; dragon flag é muito pesado |
| Oblíquos e rotação | Mão no tornozelo (toes to toes), rotação com peso (russian twist) | Pouca demanda dos braços |
| Clássicos e sobrecarga | Máquina de abdominal deitado (Gym80 3034), abdômen infra (elevação de quadril), curtinho, abdominal normal | Pouca demanda dos braços |

**Posição no treino**

- **Habilidade (início, logo após o aquecimento):** exercícios que exigem sistema nervoso descansado, pegada ou tríceps (tuck front lever, L-sit).
- **Finalizador (fim do treino):** biset ou triset de alta intensidade para esgotar o core sem roubar força dos exercícios principais.

**Foco por ficha**

| Ficha | Foco do core | Evitar no fim |
| --- | --- | --- |
| Costas e bíceps | Força e sobrecarga central: máquina Gym80 3034 + isometria no solo (prancha RKC, tesoura) | Tudo que exige pegada: leg raises, L na barra |
| Peito e tríceps | Oblíquos e rotação, para descansar o reto abdominal; L-sit vai para o início | Tudo que exige tríceps |
| Ombro | Alavanca longa e excêntricos | Exercícios que pesam nos ombros |
| Perna A | Compressão inferior e quadril; braços descansados, bom dia para L na barra, dragon flag, leg raises | Nada |
| Perna B | Porção superior + anti-extensão | Nada |

**Regras da sugestão (core do dia)**

1. Candidatos: exercícios da biblioteca com grupo principal “core” e local compatível.
2. Excluir os exercícios de core feitos na sessão anterior (qualquer ficha).
3. Respeitar o intervalo mínimo de cada exercício: dragon flag com pelo menos 2 dias de intervalo e no máximo 2 vezes por semana.
4. No finalizador, excluir exercícios que exigem o que a ficha já cansou (coluna “Evitar no fim”).
5. Priorizar a categoria do foco da ficha; completar com outras categorias até 2 ou 3 exercícios.
6. Exercícios de habilidade vão para o bloco de início; os demais formam o biset ou triset final.
7. É só sugestão: o usuário pode trocar, remover ou adicionar, como em qualquer exercício.

As regras ficam em dados (categoria, exigências, intervalo mínimo, foco por ficha), não fixas no código, para o usuário ajustar sem programar.

## Telas e fluxos

Cinco abas na barra inferior: Hoje, Evolução, Histórico, Biblioteca e Perfil. O fluxo principal é Hoje → Sessão → Exercício → salvar série, repetido até finalizar.

| Tela | O que mostra | Ações principais |
| --- | --- | --- |
| Hoje (início) | Próximo treino da rotação, dias desde o último treino de cada ficha, atalho para treino livre | Iniciar treino sugerido, escolher outra ficha, treino livre |
| Sessão em andamento | Lista de exercícios da sessão com status (feito, pendente, pulado), tempo de treino, volume de hoje vs última vez | Abrir exercício, adicionar, trocar, reordenar, pular, finalizar |
| Exercício na sessão | Último registro (séries, cargas, reps, há quantos dias, esforço, notas), dica de execução, regulagem, sugestão de meta | Salvar série (pré-preenchida), marcar aquecimento, carga total, esforço, subir carga, nota do dia, iniciar descanso |
| Cronômetro | Descanso ou série por tempo, descanso alvo | Iniciar, pausar, encerrar; vibração ao atingir o alvo |
| Resumo e detalhe da sessão | Abre ao finalizar o treino e ao tocar numa sessão do Histórico: exercícios e séries feitos, notas e as estatísticas da sessão (Indicadores e fórmulas, Por sessão) | Nota geral, concluir, corrigir séries depois |
| Evolução | Indicadores gerais e por exercício, gráficos | Filtrar por período, grupo muscular, exercício |
| Detalhe do exercício | Histórico completo, gráfico de força e volume, recordes | Editar exercício (dica, regulagem, descanso alvo) |
| Histórico | Calendário estilo GitHub no topo, frequência e sequência; abaixo, lista de sessões (mais recente primeiro) com ficha, data, duração, volume e selo de intensidade | Filtrar por ficha ou grupo muscular; tocar num dia ou sessão abre o detalhe da sessão |
| Biblioteca | Lista de exercícios com filtros por grupo, local e equipamento | Criar e editar exercício |
| Fichas | Fichas e ordem da rotação | Criar e editar fichas, reordenar exercícios |
| Perfil | Altura, idade, histórico de peso | Nova medição, exportar dados, status de sincronização |

**Regras de usabilidade no treino:** botões grandes para uso com uma mão; salvar uma série em no máximo 2 toques quando repetir os valores da última vez; teclado numérico; nada se perde se o app fechar no meio do treino (cada série é salva na hora).

## Modelo de dados

Sete entidades guardam só dados brutos. Toda linha tem `id` (UUID gerado no aparelho), `createdAt`, `updatedAt` e `deletedAt` (exclusão lógica), necessários para sincronizar sem conflito.

```ts
type MeasureType = 'reps' | 'time' | 'load_reps';
type Effort = 'easy' | 'ok' | 'hard';
type CoreCategory = 'isometric' | 'long_lever' | 'obliques' | 'classic';
type Demand = 'grip' | 'triceps' | 'shoulders' | 'hip_flexors';

interface Exercise {            // biblioteca
  name: string;
  primaryMuscle: string;        // ex.: 'peito'
  secondaryMuscles: string[];
  equipment: string | null;     // 'barra', 'halter', 'maquina', 'polia', 'nenhum'
  locations: ('gym' | 'home' | 'outdoor')[];
  measureType: MeasureType;
  defaultReps: number;          // 12
  usesBodyweight: boolean;      // barras, dips, flexões
  barWeightKg: number | null;   // ex.: 20 no agachamento
  techniqueNote: string | null; // dica fixa: 'descer até o fim'
  machineSetting: string | null;// regulagem: 'M/-1'
  restTargetSec: number | null;
  coreCategory: CoreCategory | null; // só para exercícios de core
  demands: Demand[];            // o que o exercício exige além do core
  isSkill: boolean;             // vai para o início do treino
  minDaysBetween: number | null;// ex.: 2 no dragon flag
  maxPerWeek: number | null;    // ex.: 2 no dragon flag
  archived: boolean;
}

interface WorkoutTemplate {     // ficha
  name: string;                 // 'Peito e tríceps', 'Perna A'
  rotationOrder: number | null; // posição na rotação
  rotationGroup: string | null; // 'perna' para A/B alternarem no mesmo slot
  coreFocus: CoreCategory[];    // categorias priorizadas no core do dia
  coreAvoidDemands: Demand[];   // exigências a evitar no finalizador
}

interface TemplateExercise {
  templateId: string;
  exerciseId: string;
  order: number;
  plannedSets: number;          // ex.: 3
}

interface Session {             // treino realizado
  templateId: string | null;    // null = treino livre
  name: string;                 // cópia do nome, ex.: 'Peito improvisado'
  startedAt: string;            // ISO
  finishedAt: string | null;
  location: 'gym' | 'home' | 'outdoor';
  note: string | null;
}

interface SessionExercise {
  sessionId: string;
  exerciseId: string;
  order: number;
  skipped: boolean;
  block: 'skill' | 'main' | 'core_finisher';
  supersetGroup: number | null; // biset/triset: mesmo número = mesmo grupo
  suggested: boolean;           // veio da sugestão de core do dia
  effort: Effort | null;
  increaseNext: boolean;        // 🆙
  note: string | null;          // sensações e dores do dia
  machineSetting: string | null;// regulagem usada hoje
}

interface SetEntry {
  sessionExerciseId: string;
  order: number;
  isWarmup: boolean;
  reps: number | null;          // null + load_reps => defaultReps
  loadKg: number | null;        // sempre a carga TOTAL
  loadEnteredAsPlates: boolean; // true se digitou só anilhas e o app somou a barra
  durationSec: number | null;   // séries por tempo
  restSec: number | null;       // descanso cronometrado antes desta série
  loggedAt: string;             // ISO, horário exato em que foi salva
}

interface BodyMeasurement {
  date: string;
  weightKg: number | null;
  heightCm: number | null;
  extras: Record<string, number>; // outras medidas futuras
}
// Perfil: birthDate guardado em settings, idade calculada.
```

**Regras importantes**

- A carga é sempre guardada como total. Se o usuário digita só as anilhas, o app soma `barWeightKg` e marca `loadEnteredAsPlates`.
- Exercícios de peso corporal guardam `loadKg` como carga extra (ou null); o cálculo usa o peso corporal mais recente.
- “Último registro” de um exercício = a sessão mais recente em que ele não foi pulado.
- Próximo treino = ficha com `rotationOrder` seguinte à do último treino feito; no slot de perna, alterna entre as fichas do mesmo `rotationGroup`.

## Indicadores e fórmulas

Os indicadores se dividem em dois momentos: o que ajuda a decidir durante o treino e o que mostra a evolução depois. Todos são calculados a partir das séries, sempre excluindo aquecimento e exercícios pulados.

**Fórmulas base**

Carga efetiva de uma série (soma o peso corporal mais recente quando o exercício usa peso corporal):

```latex
C_{ef} = loadKg + (usesBodyweight \; ? \; pesoCorporal : 0)
```

Volume de uma série, de um exercício ou de uma sessão (soma das séries):

```latex
V = \sum_{s} C_{ef,s} \times reps_s
```

Carga máxima estimada para 1 repetição (fórmula de Epley, usada só com reps de 1 a 12):

```latex
1RM_{est} = C_{ef} \times \left(1 + \frac{reps}{30}\right)
```

**Na hora do treino**

| Indicador | Cálculo |
| --- | --- |
| Último registro | Séries da sessão mais recente do exercício, com data (“há N dias”), esforço, “subir carga” e nota |
| Sugestão de meta | Se `increaseNext` ou (todas as séries atingiram as reps e esforço fácil): carga +2,5 kg; em reps ou tempo: +1 rep ou +5 s |
| Aviso de recorde | Série salva supera a maior carga, as maiores reps com a mesma carga ou o maior 1RM estimado do exercício |
| Progresso ao vivo | Volume da sessão atual ÷ volume da última sessão da mesma ficha, em % |
| Próximo treino | Regra de rotação (Modelo de dados) |
| Dias desde o último | Hoje menos a data da última sessão da ficha ou do grupo muscular |

**Para análise (telas Evolução e Histórico)**

| Indicador | Cálculo |
| --- | --- |
| Calendário | Um quadrado por dia; colorido se houve sessão (cor pelo grupo muscular da ficha) |
| Sequência | Dias treinados na semana atual e semanas seguidas com treino; nunca zera um histórico, só mostra a atual e a recorde |
| Frequência | Sessões por semana e por mês; média móvel de 4 semanas |
| Força por exercício | Maior 1RM estimado por sessão, em gráfico de linha |
| Volume por exercício e por sessão | V por sessão, em gráfico de linha |
| Séries por grupo muscular | Séries válidas por semana por grupo principal (secundários contam 0,5) |
| Calistenia | Máximo de reps numa série, total de reps por sessão, maior tempo em isometria |
| Recordes pessoais | Maior carga, mais reps a uma mesma carga, maior 1RM estimado, maior volume numa sessão |
| Intensidade da sessão (v1 simples) | Volume da sessão ÷ média das últimas 5 sessões da mesma ficha: abaixo de 0,9 leve, até 1,1 normal, acima intenso; dificuldade marcada exibida ao lado |
| Duração e densidade | Duração = último `loggedAt` menos `startedAt`; densidade = volume ÷ minutos |
| Corpo | Peso ao longo do tempo; IMC = peso ÷ altura²; força relativa = 1RM estimado ÷ peso corporal |

**Por sessão (detalhe da sessão no Histórico)**

| Indicador | Cálculo |
| --- | --- |
| Volume total | Soma de V das séries válidas, em kg |
| Séries e repetições | Séries válidas, séries de aquecimento, total de reps |
| Duração e densidade | Duração = último `loggedAt` menos `startedAt`; densidade = volume ÷ minutos |
| Volume por grupo muscular | V por grupo principal, em barras horizontais |
| Comparação com a última vez | Variação em % de volume, séries, reps e maior 1RM estimado por exercício, contra a última sessão da mesma ficha |
| Intensidade | Selo leve, normal ou intenso (regra da tabela acima) |
| Recordes batidos | Exercícios em que a sessão bateu algum recorde pessoal |
| Queda entre séries (fadiga) | Por exercício com a mesma carga: reps da última série ÷ reps da primeira − 1; média da sessão |
| Ritmo | Intervalo médio entre séries (diferença entre `loggedAt` seguidos) e descanso médio cronometrado |
| Desvios da ficha | Exercícios pulados, trocados ou adicionados em relação à ficha |
| Marcadores e notas | Exercícios marcados difíceis, com subir carga, e notas do dia |
| Carga relativa | Volume ÷ peso corporal mais recente na data da sessão |

**Core**

| Indicador | Cálculo |
| --- | --- |
| Core do dia (na hora do treino) | Sugestão pelas regras da seção Bloco de core, com o último registro de cada exercício sugerido |
| Dias desde cada exercício de core | Hoje menos a data da última sessão em que foi feito |
| Distribuição por categoria | Séries de core por categoria nas últimas 2 semanas, para ver se o rodízio está equilibrado |
| Progressão rumo ao front lever | Maior tempo de hold e total de negativas por sessão no tuck front lever, em gráfico de linha |

**Para evoluir depois:** o índice de intensidade será refinado com base nos dados acumulados (combinação de volume, carga relativa, queda de reps entre séries e esforço marcado). Por isso a camada de cálculo deve ficar isolada em funções puras e testadas, fáceis de trocar.

## Arquitetura e armazenamento

O app é um PWA (aplicativo web instalável): um código só para Android, iPhone e computador. Os dados vivem primeiro no banco local do navegador e são sincronizados com o Supabase quando há internet. A tela nunca espera a rede.

| Camada | Escolha | Papel |
| --- | --- | --- |
| Interface | React + TypeScript + Vite | Telas e componentes |
| Estilo | Tailwind CSS | Layout mobile, botões grandes |
| PWA e offline | vite-plugin-pwa (service worker) | Instalar na tela inicial, abrir sem internet |
| Banco local | IndexedDB via Dexie | Fonte da verdade no aparelho; cada série salva na hora |
| Nuvem | Supabase (Postgres + autenticação) | Backup, acesso pelo computador, base para multiusuário no futuro |
| Sincronização | Módulo próprio | Envia linhas alteradas desde a última sincronização e baixa as remotas; vence o `updatedAt` mais recente |
| Gráficos | Recharts | Linhas de evolução; calendário desenhado à mão |
| Cálculos | Módulo `metrics/` de funções puras com testes (Vitest) | Todos os indicadores; nada calculado é salvo |
| Hospedagem | Vercel ou Netlify (gratuito) | Servir o PWA com HTTPS |

**Fluxo dos dados:** tela → Dexie (gravação imediata) → fila de sincronização → Supabase quando online. Leitura e indicadores sempre a partir do Dexie.

**Limitações conhecidas**

- No iPhone, o Safari não suporta vibração em apps web; o aviso de fim de descanso será visual e sonoro ([caniuse](https://caniuse.com/mdn-api_navigator_vibrate)).
- Navegadores podem apagar dados locais de sites pouco usados; a sincronização com o Supabase e o pedido de armazenamento persistente (`navigator.storage.persist()`) protegem contra isso.
- Cronômetro com a tela bloqueada é limitado em PWA; o tempo é calculado pelo horário de início, então fica correto ao voltar para o app.
- Segurança: tabelas no Supabase com Row Level Security por usuário desde o início, mesmo com um usuário só.

## Ordem de desenvolvimento

Sete fases, cada uma entregando algo usável no celular. A partir da fase 3 o app já pode substituir o WhatsApp na academia.

1. **Base do projeto:** Vite + React + TypeScript + Tailwind, PWA instalável funcionando offline, navegação com as cinco abas, deploy na Vercel.
2. **Dados locais:** esquema Dexie das sete entidades, biblioteca de exercícios (criar, editar, filtrar), fichas e ordem da rotação.
3. **Registro do treino:** tela Hoje com próximo treino, sessão em andamento, exercício com séries pré-preenchidas, aquecimento, carga total, esforço, subir carga, notas, pular e trocar exercício, treino livre. Logo em seguida, a fase 3b: bloco de core (seção Bloco de core), só acrescentando campos e a sugestão do core do dia, sem refazer o registro.
4. **Cronômetros:** descanso manual com alvo e aviso, séries por tempo.
5. **Indicadores:** módulo `metrics/` com testes; indicadores da hora do treino, resumo da sessão, tela Evolução, detalhe do exercício, calendário.
6. **Perfil e corpo:** medições, IMC, força relativa; exportar dados em JSON.
7. **Nuvem:** Supabase com autenticação e RLS, sincronização em segundo plano, indicador de status.

**Como usar este documento no Claude Code:** criar um repositório novo, salvar este documento como `docs/especificacao.md`, pedir ao Claude Code que crie um `CLAUDE.md` a partir dele e implementar uma fase por vez, testando no celular ao fim de cada uma.

**Para evoluir depois:** descanso automático, índice de intensidade refinado, importação do WhatsApp, histórico de dores, uso por outras pessoas.
