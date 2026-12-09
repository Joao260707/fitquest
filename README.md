# FitQuest 🏋️🤸🏃🚴🏊

App de treino **gamificado, estilo RPG**, para montar a semana de treinos de **musculação, calistenia, corrida, ciclismo e natação** e acompanhar a evolução. Cada treino dá XP, você sobe de nível, evolui o avatar, ganha moedas e mantém uma sequência semanal 🔥.

<p>
  <img src="prints/home.png" width="230" alt="Tela inicial">
  <img src="prints/semana.png" width="230" alt="Semana">
  <img src="prints/resultado.png" width="230" alt="Treino concluído">
</p>

## Como rodar

Precisa do [Node.js](https://nodejs.org) (versão 20 ou mais nova).

```bash
npm install
npx expo start        # escaneie o QR code com o app Expo Go no celular
npx expo start --web  # ou abra no navegador
```

## Stack

Expo (SDK 58) · Expo Router · TypeScript · Zustand + AsyncStorage (funciona offline)

## Plano

O app é construído em etapas. Veja o andamento, as regras de XP e a estrutura do código em [PLANO.md](PLANO.md).

- [x] Etapa 1: estrutura, XP, níveis e sequência
- [x] Etapa 2: planejador semanal, editor de treinos e biblioteca de exercícios
- [x] Etapa 3: treino ativo (cronômetro, timer de descanso, séries, recordes)
- [x] Etapa 4: bônus de XP, baú semanal, escudos de sequência e animação de nível
- [x] Etapa 5: missões, chefão do mês, medalhas, árvore de habilidades e títulos
- [x] Etapa 6: gráficos, radar de atributos, mural de recordes, mapa de calor, medidas e fotos
- [x] Etapa 7: treinador com personalidade, contrato da semana, só 10 minutos, clima, recuperação, loja do avatar, CSV e backup
