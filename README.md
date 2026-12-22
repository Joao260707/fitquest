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

## Instalar no Android (APK)

**[⬇️ Baixar o APK pronto (FitQuest 1.0.0)](https://github.com/Joao260707/fitquest/raw/apk/FitQuest-1.0.0.apk)**: abra no celular, baixe e instale (permita "instalar apps desconhecidos" se o Android pedir).

Para gerar um APK novo depois de mudar o código:

O APK é gerado na nuvem pelo EAS, o serviço de build da Expo (o plano grátis basta). Não precisa de Android Studio.

1. Crie uma conta grátis em https://expo.dev/signup
2. Na pasta do projeto:

   ```bash
   npx eas-cli@latest login
   npx eas-cli@latest build --platform android --profile preview
   ```

   Na primeira vez ele pergunta se pode criar o projeto na sua conta e gerar a chave de assinatura do Android: responda **sim** às duas.
3. O build leva de 10 a 20 minutos (na fila grátis pode demorar mais). No fim aparecem um **link e um QR code**.
4. Abra o link no celular, baixe o `.apk` e toque nele para instalar. O Android vai pedir para **permitir instalar apps desta fonte** (o navegador ou o gerenciador de arquivos): permita.

Para atualizar, rode o mesmo comando de build e instale o novo APK por cima: os dados do app ficam.
Seus dados ficam só no celular. Para trazer o que fez no navegador, use Perfil → Fazer backup e depois Restaurar backup no celular.

Perfis do `eas.json`: `preview` gera o APK para instalar direto; `production` gera o pacote para a Play Store; `development` é para desenvolvimento com o app de testes.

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
