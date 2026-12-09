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
components/progress.tsx  missões, chefão, medalhas, árvore de habilidades, títulos
components/charts.tsx linha, barras, radar e mapa de calor (react-native-svg)
components/body.tsx   medidas corporais e fotos
lib/stats.ts          séries dos gráficos, mapa de calor, mural de recordes
lib/photo.ts          escolher foto e reduzir para 480 px
app/dez-minutos.tsx   modo "só 10 minutos" (circuito guiado)
components/extras.tsx cards da Início: treinador, recuperação, contrato, clima, 10 minutos
components/avatar.tsx avatar com itens da loja
hooks/useCoach.ts     recado do treinador e agendamento dos lembretes
lib/coach.ts          personalidades e recados do treinador
lib/contract.ts       contrato da semana (aposta de moedas)
lib/recovery.ts       check-in de sono, energia e dor; prontidão
lib/quick.ts          circuito de 10 minutos
lib/weather.ts        previsão do tempo (Open-Meteo) e dicas
lib/shop.ts           loja do avatar
lib/backup.ts         backup (JSON) e planilha (CSV)
lib/files.ts          salvar/compartilhar e abrir arquivos
lib/reminders.ts      notificações locais (celular)
lib/metrics.ts        medidas de sessões (km, séries, tonelagem, semana/mês)
lib/missions.ts       missões diárias e semanais
lib/bosses.ts         chefão do mês
lib/skilltree.ts      árvore de habilidades de calistenia
lib/achievements.ts   medalhas e raridades
lib/titles.ts         títulos por modalidade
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
- **Missões**: 3 diárias e 3 semanais, sorteadas de forma estável pela data. Ao cumprir, aparece o botão "Resgatar" (diária: 15 a 50 XP; semanal: 120 a 150 XP, mais moedas). Algumas são marcadas à mão (ex.: alongar).
- **Chefão do mês**: 3000 de vida. Cada treino causa dano igual ao XP base; a modalidade fraqueza do chefão causa o dobro. Derrotado: +300 XP e +150 moedas.
- **Medalhas**: 24 medalhas em 4 raridades (comum 20 XP/10 🪙, rara 50/25, épica 100/50, lendária 250/120). As já conquistadas no histórico na primeira abertura são registradas sem dar recompensa.
- **Árvore de habilidades**: 4 ramos de calistenia (puxar, empurrar, pernas, core). Uma habilidade só libera quando todas as anteriores do ramo foram feitas. Cada uma dá +50 XP e +20 moedas.
- **Títulos**: ganhos pelo nível de cada atributo (3, 6, 10) e por combinações (Triatleta, Atleta Completo). Escolha o título exibido na aba Conquistas.
- **Gráficos**: carga máxima e 1RM estimado (fórmula de Epley) por exercício, repetições ou tempo na calistenia, ritmo da corrida (min/km), velocidade do pedal (km/h), ritmo da natação (min/100 m), distâncias, minutos e tonelagem por semana. Gráficos de ritmo têm o eixo invertido: a linha sobe quando você melhora.
- **Mapa de calor**: 53 semanas; a cor depende dos minutos no dia (até 30, 60, 90 ou mais).
- **Medidas e fotos**: peso, gordura, cintura, peito, braço e coxa. As fotos ficam só no aparelho, reduzidas para 480 px (cerca de 40 KB cada).
- **Treinador**: 3 personalidades (Sargento, Parceiro, Mestre Zen). O recado muda com a situação, nesta ordem: treinou hoje, cansado (prontidão < 45), sumido há 3+ dias, contrato quase no fim, treino planejado, meta batida, meta quase lá, chefão vivo, descanso. No celular, um lembrete diário no horário escolhido, reagendado para 7 dias sempre que o app abre.
- **Contrato da semana**: aposte 20, 50, 100 ou 200 moedas num número de treinos maior do que já fez. Cumpriu: recebe o dobro na hora. A semana acabou sem cumprir: perde a aposta.
- **Só 10 minutos**: 20 s de preparo + 5 exercícios × 2 voltas (40 s de exercício, 20 s de descanso). Fácil, médio ou difícil; o circuito muda a cada dia. Conta como treino de calistenia (com 2 minutos ou mais, se terminar antes).
- **Recuperação**: prontidão de 0 a 100 = sono (até 40) + energia (até 35) + pouca dor (até 25). 70+ treino forte, 45 a 69 moderado, abaixo de 45 dia leve.
- **Clima**: previsão de 3 dias do Open-Meteo (sem chave), guardada por 1 hora. Dica conforme chuva, calor, frio, vento e o que está planejado para o dia.
- **Loja do avatar**: personagens, molduras e fundos, de 40 a 500 moedas; alguns pedem nível mínimo.
- **Dados**: planilha CSV (separada por ";", vírgula decimal, abre direto no Excel) e backup completo em JSON, que pode ser restaurado por arquivo ou colando o texto.

Testes das regras: `npm test`.

## Etapas

- [x] **Etapa 1: estrutura.** Navegação em 5 abas, modelo de dados, armazenamento offline, dados de exemplo, tela inicial com avatar, nível, sequência, treino do dia e atributos, e conclusão de treino com XP.
- [x] **Etapa 2: planejador semanal.** Navegar entre semanas, meta semanal, adicionar, mover e remover treinos por dia (toque no treino e escolha o dia), "Gerar semana" (prioriza o atributo mais fraco e coloca o treino longo no sábado), copiar para a próxima semana, criar, editar e excluir treinos, e biblioteca de exercícios com exercícios próprios. Semanas sem plano repetem a última planejada.
- [x] **Etapa 3: treino ativo.** Cronômetro com pausa, marcar cada série (pré-preenchida com o planejado e editável), adicionar ou remover séries, timer de descanso automático com vibração (−15/+15/pular), "Última vez: 4×10 · 60 kg", tela sempre ligada, treino em andamento salvo no aparelho (sobrevive a fechar o app), cardio com distância e ritmo ao vivo, recordes pessoais no final e registro manual de atividades (hoje, ontem, anteontem).
- [x] **Etapa 4: gamificação principal.** Bônus de XP por recorde e por sequência (com detalhamento na tela de resultado), baú semanal com animação, escudos que protegem a sequência automaticamente, avisos na tela inicial (escudo usado, sequência perdida, escudo ganho), animação de subida de nível com confete e novo título, e contador de XP animado.
- [x] **Etapa 5: missões e conquistas.** Missões diárias e semanais, chefão do mês, medalhas por raridade, árvore de habilidades de calistenia, títulos por modalidade.
- [x] **Etapa 6: progresso.** Gráficos (carga, 1RM, ritmo, volume), radar de atributos, mural de PRs, mapa de calor anual, fotos e medidas.
- [x] **Etapa 7: motivação e extras.** Notificações com personalidade, contrato da semana, modo "só 10 minutos", previsão do tempo, recuperação (sono e energia), avatar personalizável, exportar CSV e backup.
- [ ] **Fase 2:** Strava, Apple Health, Google Fit, amigos e ranking, sincronização na nuvem.
