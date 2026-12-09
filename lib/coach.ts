import { hash } from './metrics';
import type { CoachId } from './types';

export const COACHES: { id: CoachId; name: string; emoji: string; description: string }[] = [
  { id: 'sargento', name: 'Sargento', emoji: '🪖', description: 'Durão, direto e sem desculpas.' },
  { id: 'parceiro', name: 'Parceiro', emoji: '🤙', description: 'Animado, brincalhão, sempre do seu lado.' },
  { id: 'zen', name: 'Mestre Zen', emoji: '🧘', description: 'Calmo, sábio e paciente.' },
];

/** O que está acontecendo, para o treinador escolher o recado. */
export interface CoachContext {
  name: string;
  /** Dias desde o último treino (0 = treinou hoje). null = nunca treinou. */
  daysSinceLast: number | null;
  trainedToday: boolean;
  /** Treino planejado para o dia (nome), se houver e ainda não feito. */
  plannedToday?: string;
  weekDone: number;
  weekGoal: number;
  streakWeeks: number;
  /** Prontidão do dia (0-100), se fez o check-in. */
  readiness?: number;
  /** Vida do chefão em %, se ainda vivo. */
  bossHpPct?: number;
  /** Treinos que faltam para cumprir o contrato da semana. */
  contractLeft?: number;
}

type Situation = 'treinou' | 'cansado' | 'contrato' | 'sumido' | 'planejado' | 'meta' | 'quase' | 'chefao' | 'descanso';

const LINES: Record<CoachId, Record<Situation, string[]>> = {
  sargento: {
    treinou: ['Missão cumprida, {nome}. Amanhã tem mais. Descanse como um soldado.', 'Bom trabalho. Não se acostume com elogio.'],
    cansado: ['Corpo pedindo trégua? Hoje é treino leve. Isso é estratégia, não fraqueza.', 'Recuperação também é ordem. Mobilidade e cama cedo, {nome}.'],
    contrato: ['Você assinou o contrato, {nome}. Faltam {contrato} treinos. Palavra é palavra.', 'Suas moedas estão na mesa. {contrato} treinos ou elas somem. Mexa-se!'],
    sumido: ['{dias} dias parado? O sofá não vai te dar medalha. Levante!', 'Soldado desaparecido há {dias} dias. Apresente-se no treino HOJE.'],
    planejado: ['Hoje tem {treino}. Sem negociação, {nome}.', '{treino} na agenda. Você não precisa de vontade, precisa de disciplina.'],
    meta: ['Meta da semana batida. Agora vá além, recruta.', 'Meta cumprida. Sequência de {seq} semanas. Não ouse quebrar.'],
    quase: ['Falta {falta} treino(s) para a meta. Termine o que começou!', '{feito}/{meta} na semana. Não pare no meio do caminho.'],
    chefao: ['O chefão ainda tem {vida}% de vida. Vá lá e acabe com ele.', 'Inimigo com {vida}% de vida. Cada treino é um golpe. Ataque!'],
    descanso: ['Dia de descanso autorizado. Amanhã quero ver suor.', 'Descanse hoje. É uma ordem.'],
  },
  parceiro: {
    treinou: ['Mandou bem demais, {nome}! 🎉 Hoje já tá pago!', 'Treino feito! Agora é água, comida boa e sorriso no rosto 😄'],
    cansado: ['Ei, dia meio pesado, né? Bora de algo leve hoje, sem culpa 💜', 'Seu corpo pediu calma. Um alongamento e tá ótimo, parceiro!'],
    contrato: ['Bora cumprir esse contrato! Só faltam {contrato} treinos e as moedas dobram 🤑', 'Faltam {contrato} pro contrato! Eu acredito em você 🙌'],
    sumido: ['Saudade de você, {nome}! Faz {dias} dias... bora voltar com só 10 minutinhos? 🥺', '{dias} dias sem treino! Bora quebrar esse jejum hoje? Eu vou junto 💪'],
    planejado: ['Hoje tem {treino}! Já separa a roupa que eu tô animado 🔥', 'Bora de {treino}? Vai ser incrível, confia!'],
    meta: ['META BATIDA! 🥳 {seq} semanas seguidas, que orgulho!', 'Semana completa! Bora curtir o baú 🎁'],
    quase: ['Só mais {falta} pra fechar a semana! Tá quase, bora!', '{feito}/{meta} na semana. Falta pouquinho 🏁'],
    chefao: ['O chefão tá com {vida}% de vida. Bora dar uma surra nele? 👊', 'Chefão tremendo com {vida}% de vida! Mais um treino e ele cai 😎'],
    descanso: ['Hoje é dia de descanso! Série, pipoca e recuperação 🍿', 'Dia livre! Descansa que amanhã a gente volta com tudo.'],
  },
  zen: {
    treinou: ['O treino de hoje já floresceu em você. Agora, descanse.', 'Você honrou seu corpo hoje, {nome}. Respire e agradeça.'],
    cansado: ['O rio que descansa também segue. Hoje, movimente-se com leveza.', 'Ouça o corpo: hoje ele pede suavidade.'],
    contrato: ['Você fez uma promessa a si mesmo. Faltam {contrato} passos.', 'A palavra dada a si mesmo é a mais importante. Faltam {contrato} treinos.'],
    sumido: ['{dias} dias de pausa. Todo caminho recomeça com um passo. Que tal hoje?', 'O bambu volta a crescer. Retome com calma, {nome}.'],
    planejado: ['Hoje o caminho é {treino}. Um passo de cada vez.', '{treino} espera por você. Esteja presente em cada repetição.'],
    meta: ['A meta foi alcançada. A constância é o verdadeiro troféu.', '{seq} semanas de constância. A montanha se move devagar.'],
    quase: ['Faltam {falta} treino(s). A pressa não ajuda; a constância sim.', '{feito} de {meta}. Siga, sem pressa e sem pausa.'],
    chefao: ['O desafio do mês ainda tem {vida}% de força. A paciência vence.', 'Gota a gota a pedra se desfaz: {vida}% restam ao chefão.'],
    descanso: ['O descanso é parte do treino. Hoje, apenas seja.', 'Dia de quietude. O músculo cresce no silêncio.'],
  },
};

function situation(c: CoachContext): Situation {
  if (c.trainedToday) return 'treinou';
  if (c.readiness !== undefined && c.readiness < 45) return 'cansado';
  if (c.daysSinceLast !== null && c.daysSinceLast >= 3) return 'sumido';
  if (c.contractLeft !== undefined && c.contractLeft > 0 && c.contractLeft <= 2) return 'contrato';
  if (c.plannedToday) return 'planejado';
  if (c.weekDone >= c.weekGoal) return 'meta';
  if (c.weekGoal - c.weekDone <= 2) return 'quase';
  if (c.bossHpPct !== undefined && c.bossHpPct > 0) return 'chefao';
  return 'descanso';
}

/** Recado do treinador: muda com a situação e varia de um dia para o outro. */
export function coachMessage(coach: CoachId, c: CoachContext, dateISO: string): string {
  const s = situation(c);
  const options = LINES[coach][s];
  const line = options[hash(dateISO + s) % options.length];
  return line
    .replaceAll('{nome}', c.name)
    .replaceAll('{dias}', String(c.daysSinceLast ?? 0))
    .replaceAll('{treino}', c.plannedToday ?? 'treino')
    .replaceAll('{seq}', String(c.streakWeeks))
    .replaceAll('{falta}', String(Math.max(0, c.weekGoal - c.weekDone)))
    .replaceAll('{feito}', String(c.weekDone))
    .replaceAll('{meta}', String(c.weekGoal))
    .replaceAll('{vida}', String(Math.round(c.bossHpPct ?? 0)))
    .replaceAll('{contrato}', String(c.contractLeft ?? 0));
}

/** Título curto da notificação. */
export const coachTitle = (coach: CoachId) => `${COACHES.find((x) => x.id === coach)!.emoji} ${COACHES.find((x) => x.id === coach)!.name} diz:`;
