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
  registrar.tsx       registro manual de atividade
components/ui.tsx     componentes visuais (Card, ProgressBar, BigButton…)
components/forms.tsx  formulários (Sheet, campos, Stepper, Segmented…)
components/workout/   treino ativo: séries, cardio, timer de descanso, tela de resultado
lib/history.ts        "última vez", recordes pessoais, 1RM estimado
lib/rewards.ts        bônus de XP, baú, escudos e fechamento de semanas
components/rewards/   animações: subida de nível, baú, contador de XP
tests/                testes das regras (npm test)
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
- **Bônus de XP**: +25 por recorde pessoal; sequência dá +5% por semana (máximo +50%).
- **Baú semanal**: ao bater a meta da semana. Dá 30 a 80 moedas (+5 por semana de sequência, até +50) e 15% de chance de escudo.
- **Escudos**: 1 a cada 4 semanas seguidas (máximo 3). Numa semana sem a meta, um escudo é usado automaticamente e a sequência continua.

Testes das regras de recompensa: `npm test`.

## Etapas

- [x] **Etapa 1: estrutura.** Navegação em 5 abas, modelo de dados, armazenamento offline, dados de exemplo, tela inicial com avatar, nível, sequência, treino do dia e atributos, e conclusão de treino com XP.
- [x] **Etapa 2: planejador semanal.** Navegar entre semanas, meta semanal, adicionar, mover e remover treinos por dia (toque no treino e escolha o dia), "Gerar semana" (prioriza o atributo mais fraco e coloca o treino longo no sábado), copiar para a próxima semana, criar, editar e excluir treinos, e biblioteca de exercícios com exercícios próprios. Semanas sem plano repetem a última planejada.
- [x] **Etapa 3: treino ativo.** Cronômetro com pausa, marcar cada série (pré-preenchida com o planejado e editável), adicionar ou remover séries, timer de descanso automático com vibração (−15/+15/pular), "Última vez: 4×10 · 60 kg", tela sempre ligada, treino em andamento salvo no aparelho (sobrevive a fechar o app), cardio com distância e ritmo ao vivo, recordes pessoais no final e registro manual de atividades (hoje, ontem, anteontem).
- [x] **Etapa 4: gamificação principal.** Bônus de XP por recorde e por sequência (com detalhamento na tela de resultado), baú semanal com animação, escudos que protegem a sequência automaticamente, avisos na tela inicial (escudo usado, sequência perdida, escudo ganho), animação de subida de nível com confete e novo título, e contador de XP animado.
- [ ] **Etapa 5: missões e conquistas.** Missões diárias e semanais, chefão do mês, medalhas por raridade, árvore de habilidades de calistenia, títulos por modalidade.
- [ ] **Etapa 6: progresso.** Gráficos (carga, 1RM, ritmo, volume), radar de atributos, mural de PRs, mapa de calor anual, fotos e medidas.
- [ ] **Etapa 7: motivação e extras.** Notificações com personalidade, contrato da semana, modo "só 10 minutos", previsão do tempo, recuperação (sono e energia), avatar personalizável, exportar CSV e backup.
- [ ] **Fase 2:** Strava, Apple Health, Google Fit, amigos e ranking, sincronização na nuvem.
