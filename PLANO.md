# FitQuest: plano de construção

App mobile gamificado (estilo RPG) para planejar treinos semanais de **musculação, calistenia, corrida, ciclismo e natação** e acompanhar a evolução.

Stack: Expo (SDK 58) + Expo Router + TypeScript · Zustand + AsyncStorage (offline) · tema escuro.

## Como rodar

```bash
npm install
npx expo start        # escaneie o QR code com o app Expo Go no celular
npx expo start --web  # ou veja no navegador
npx tsc --noEmit      # checagem de tipos
```

## Estrutura

```
app/                  telas (cada arquivo é uma rota)
  (tabs)/             abas: index (Início), semana, progresso, conquistas, perfil
  treino/[id].tsx     tela de um treino (modal)
  treinos/            lista de treinos e editor (treinos/editar?id=…)
  exercicios.tsx      biblioteca de exercícios
components/ui.tsx     componentes visuais (Card, ProgressBar, BigButton…)
components/forms.tsx  formulários (Sheet, campos, Stepper, Segmented…)
lib/planner.ts        gerador de semana sugerida
lib/types.ts          modelo de dados (Exercise, Workout, WeekPlan, Session…)
lib/gamification.ts   XP, níveis, atributos, títulos, avatar, sequência
lib/seed.ts           dados de exemplo (exercícios, treinos, 6 semanas de histórico)
lib/theme.ts          cores e info de cada modalidade
store/useStore.ts     estado global salvo no aparelho
```

## Regras de jogo (versão atual)

- **XP por sessão** = 20 + 1,5 × minutos + bônus da modalidade (5 por série, 4 por km corrido, 1,2 por km pedalado + subida, 3 por 100 m nadados).
- **Nível**: XP total para o nível N = 100 × (N − 1)². Chegar a "Lenda" (nível 22) leva cerca de um ano treinando 5x por semana.
- **Atributos**: um por modalidade (Força, Domínio Corporal, Resistência, Velocidade, Fôlego), com a mesma curva pela metade.
- **Sequência**: semanas seguidas batendo a meta de treinos. A semana atual só conta quando a meta é batida e nunca quebra a sequência antes de acabar.
- **Moedas**: XP ÷ 10 por sessão.

## Etapas

- [x] **Etapa 1: estrutura.** Navegação em 5 abas, modelo de dados, armazenamento offline, dados de exemplo, tela inicial com avatar, nível, sequência, treino do dia e atributos, e conclusão de treino com XP.
- [x] **Etapa 2: planejador semanal.** Navegar entre semanas, meta semanal, adicionar, mover e remover treinos por dia (toque no treino e escolha o dia), "Gerar semana" (prioriza o atributo mais fraco e coloca o treino longo no sábado), copiar para a próxima semana, criar, editar e excluir treinos, e biblioteca de exercícios com exercícios próprios. Semanas sem plano repetem a última planejada.
- [ ] **Etapa 3: treino ativo.** Cronômetro, timer de descanso com vibração, marcar séries, ajustar carga e repetições, "última vez você fez…", registro manual de atividade externa.
- [ ] **Etapa 4: gamificação core.** Refinar XP (bônus de recorde e sequência), escudos de sequência, animação de level-up, baú semanal.
- [ ] **Etapa 5: missões e conquistas.** Missões diárias e semanais, chefão do mês, medalhas por raridade, árvore de habilidades de calistenia, títulos por modalidade.
- [ ] **Etapa 6: progresso.** Gráficos (carga, 1RM, ritmo, volume), radar de atributos, mural de PRs, mapa de calor anual, fotos e medidas.
- [ ] **Etapa 7: motivação e extras.** Notificações com personalidade, contrato da semana, modo "só 10 minutos", previsão do tempo, recuperação (sono e energia), avatar personalizável, exportar CSV e backup.
- [ ] **Fase 2:** Strava, Apple Health, Google Fit, amigos e ranking, sincronização na nuvem.
