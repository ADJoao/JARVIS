export type Schedule =
  | { kind: 'daily' }
  | { kind: 'weekdays'; days: number[] } // 0 = domingo ... 6 = sábado
  | { kind: 'once'; date: string } // AAAA-MM-DD
  | { kind: 'free' }; // sem agenda: só registro (ex.: "quanto tempo sem...")

/** Tipo (ramo) de uma atividade ou nota; cada tipo vale uma quantidade de XP. */
export type CategoryId = 'cuidado' | 'saude' | 'estudo' | 'trabalho' | 'financas' | 'casa' | 'lazer' | 'outro';

export interface Activity {
  id: string;
  name: string;
  emoji: string;
  color: string;
  schedule: Schedule;
  /** Primeiro horário no formato HH:MM (opcional). */
  time?: string;
  /** Todos os horários do dia, em ordem (ex.: remédio 06:20, 14:20, 22:20). Inclui `time`. */
  times?: string[];
  /** Meta do dia: quantas vezes (ex.: 8 copos de água) ou, se goalKind = 'minutes', quantos minutos (ex.: 120 de estudo). */
  goal: number;
  /** "times" (padrão) = meta em vezes; "minutes" = meta em tempo. */
  goalKind?: 'times' | 'minutes';
  unit?: string;
  /** Mostrar alerta se passar X horas sem registrar (ex.: banheiro). */
  alertHours?: number;
  /** Se o alerta de "X horas sem" também vira notificação no celular (padrão: sim). */
  alertNotify?: boolean;
  reminder: boolean;
  /** Tipo da atividade (define quantos pontos vale). Sem tipo = deduzido pelo ícone. */
  category?: CategoryId;
  notes?: string;
  createdAt: number;
  archivedAt?: number;
}

export interface LogEntry {
  id: string;
  activityId: string;
  at: number;
  /** Duração registrada (só em atividades com meta em tempo). */
  minutes?: number;
  /** Quando o registro foi feito de fato (para saber se foi marcado "na hora" ou depois). */
  rec?: number;
}

/** Fechamento do dia: humor e um comentário. */
export interface DayReview {
  id: string;
  /** Dia (AAAA-MM-DD). */
  day: string;
  /** 1 (péssimo) a 5 (ótimo). */
  mood: number;
  note?: string;
  at: number;
}

export interface SleepEntry {
  id: string;
  /** Quando foi dormir (timestamp). */
  start: number;
  /** Quando acordou (timestamp). */
  end: number;
  /** Como acordou: 1 (péssimo) a 5 (ótimo). */
  quality?: number;
}

/** Movimentação de dinheiro. Valores em centavos (inteiros) para não ter erro de arredondamento. */
export interface MoneyTx {
  id: string;
  /** in = entrada, out = saída, adjust = correção de saldo (não conta como faturamento). */
  type: 'in' | 'out' | 'adjust';
  amount: number;
  note?: string;
  at: number;
  /** Categoria (criada pelo usuário). */
  category?: string;
}

/** Categoria de dinheiro criada pelo usuário (ex.: 🍔 Lanche), com limite opcional por mês. */
export interface MoneyCategory {
  id: string;
  name: string;
  emoji: string;
  /** Limite de gasto por mês em centavos (0/undefined = sem limite). */
  limit?: number;
}

/** Dinheiro previsto para entrar (ex.: "vou vender um site, acima de R$ 1.000"). */
export interface ExpectedIncome {
  id: string;
  name: string;
  /** Valor em centavos (para faixas, o mínimo da faixa). */
  amount: number;
  /** Texto da faixa escolhida, ex.: "acima de R$ 1.000". */
  label?: string;
  createdAt: number;
}

export interface Finance {
  txs: MoneyTx[];
  categories?: MoneyCategory[];
  expected?: ExpectedIncome[];
  /** Meta em centavos (0 = sem meta). */
  goal: number;
  goalName: string;
  /** Prazo opcional da meta (AAAA-MM-DD). */
  goalDeadline?: string;
  /** A meta conta o saldo atual ou o total que entrou desde `goalSince`. */
  goalBasis: 'balance' | 'income';
  goalSince: number;
  /** Como mostrar o progresso da meta. */
  display: 'percent' | 'money' | 'both';
  hideValues: boolean;
  /** Frases motivacionais (sorteadas nas notificações). */
  phrases: string[];
  motivationFreq: 'off' | 'daily' | 'weekly';
  /** 0 = domingo ... 6 = sábado */
  motivationWeekday: number;
  motivationTime: string;
  notifyOnIncome: boolean;
  /** Título da notificação de entrada (ex.: "💸 Venda aprovada!"). */
  incomeTitle: string;
}

// ---- notas (bloco de notas com quadradinhos) ----
export type NoteBlock =
  | { id: string; type: 'heading'; text: string }
  | { id: string; type: 'check'; text: string; doneAt?: number }
  | { id: string; type: 'text'; text: string }
  | { id: string; type: 'grade'; subject: string; need?: number; got?: number; want?: number };

export interface Note {
  id: string;
  title: string;
  emoji: string;
  category: CategoryId;
  blocks: NoteBlock[];
  createdAt: number;
  updatedAt: number;
  pinned?: boolean;
  /** Lembrete no dia (AAAA-MM-DD) e horário opcional (HH:MM). */
  remindDate?: string;
  remindTime?: string;
}

// ---- pontos, nível e lojinha ----
export interface Reward {
  id: string;
  name: string;
  emoji: string;
  cost: number;
  /** Mensagem ao trocar (ex.: "Você está liberado para comprar um jogo!"). */
  message: string;
}

export interface Redemption {
  id: string;
  rewardId: string;
  name: string;
  emoji: string;
  cost: number;
  message: string;
  at: number;
}

export interface Game {
  /** XP ganho por conclusão, por tipo. */
  xp: Record<CategoryId, number>;
  /** XP por noite de sono no ideal (7–9h). */
  sleepXp: number;
  rewards: Reward[];
  redemptions: Redemption[];
  /** Último nível já comemorado (0 = ainda não inicializado). */
  seenLevel: number;
  /** Missões sorteadas para cada dia (AAAA-MM-DD → ids). */
  missions: Record<string, string[]>;
  /** Conquistas já comemoradas. */
  seenBadges?: string[];
  /** Missões criadas pelo usuário (marcadas à mão). */
  customMissions?: CustomMission[];
  /** Missões automáticas que o usuário desligou. */
  disabledMissions?: string[];
  /** Quantas missões automáticas sortear por dia (0 a 3, padrão 3). */
  autoMissions?: number;
  /** Missões personalizadas marcadas como feitas, por dia. */
  missionChecks?: Record<string, string[]>;
}

export interface CustomMission {
  id: string;
  title: string;
  emoji: string;
  xp: number;
}

// ---- desafios, hábitos para largar e metas grandes (tudo criado pelo usuário) ----
export interface Challenge {
  id: string;
  title: string;
  emoji: string;
  /** daily = marcar 1x por dia (alvo = nº de dias); count = somar quantidades até o alvo. */
  kind: 'daily' | 'count';
  target: number;
  unit?: string;
  /** Prazo (AAAA-MM-DD), opcional. */
  end?: string;
  xp: number;
  marks: { at: number; n: number }[];
  createdAt: number;
  doneAt?: number;
  archivedAt?: number;
}

export interface QuitHabit {
  id: string;
  name: string;
  emoji: string;
  /** Por que quer largar (aparece no cartão). */
  why?: string;
  /** Desde quando está sem. */
  start: number;
  /** Recaídas (quando o contador zerou). */
  slips: number[];
  createdAt: number;
  archivedAt?: number;
}

export interface GoalStep {
  id: string;
  text: string;
  doneAt?: number;
}

export interface LongGoal {
  id: string;
  title: string;
  emoji: string;
  why?: string;
  /** Prazo (AAAA-MM-DD), opcional. */
  deadline?: string;
  steps: GoalStep[];
  stepXp: number;
  bonusXp: number;
  /** Mostrar na tela Hoje. */
  pinned?: boolean;
  createdAt: number;
  archivedAt?: number;
}

export interface ChatMsg {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  at: number;
  source?: 'local' | 'ai';
  /** O que o assistente fez no app ao responder (ex.: "Registrado: Beber água"). */
  actions?: string[];
  /** Mensagem enviada por voz. */
  voice?: boolean;
}

export type AiModel = 'claude-opus-5-5' | 'claude-sonnet-5-5' | 'claude-haiku-5-5';

export interface Settings {
  wallpaper: string;
  aiEnabled: boolean;
  apiKey: string;
  model: AiModel;
  notifications: boolean;
  /** Esconde o aviso "Ativar a conversa inteligente" no chat. */
  aiBannerHidden?: boolean;
  /** Como o JARVIS chama o usuário (ex.: "me chama de Jão"). */
  nickname?: string;
  /** O JARVIS lê as respostas em voz alta. */
  voiceReplies: boolean;
  /** Notificações sem nome/ícone da atividade (privacidade). */
  discreet: boolean;
  /** Meta de sono em horas. */
  sleepGoal: number;
  /** Horário em que pretende dormir (HH:MM). */
  bedtime: string;
  bedtimeReminder: boolean;
  // ---- aparência ----
  font: FontId;
  accent: string;
  glass: 'glass' | 'strong' | 'solid';
  corners: 'round' | 'normal' | 'square';
  textSize: 'small' | 'normal' | 'large';
  reduceMotion: boolean;
  // ---- fechar o dia ----
  closeDayReminder: boolean;
  closeDayTime: string;
}

export type FontId = 'apple' | 'inter' | 'manrope' | 'outfit' | 'nunito' | 'grotesk' | 'system';

export interface UserData {
  version: 1;
  activities: Activity[];
  logs: LogEntry[];
  chat: ChatMsg[];
  sleep: SleepEntry[];
  /** Se está dormindo agora: desde quando ("Vou dormir" foi tocado). */
  sleepingSince?: number;
  finance: Finance;
  notes: Note[];
  reviews: DayReview[];
  challenges: Challenge[];
  habits: QuitHabit[];
  goals: LongGoal[];
  game: Game;
  settings: Settings;
}

export interface UserAccount {
  id: string;
  name: string;
  salt: string;
  hash: string;
  iterations: number;
  createdAt: number;
}
