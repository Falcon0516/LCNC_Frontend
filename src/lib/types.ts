// ─── Shared TypeScript Types ────────────────────────────────────────────────
// Mirrored from backend/src/types.ts — keep in sync

export interface Question {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  timeLimitSeconds: number;
  points: number;
  imageUrl?: string;
}

export interface QuizConfig {
  id: string;
  title: string;
  questions: Question[];
}

export interface ParticipantAnswer {
  optionIndex: number;
  correct: boolean;
  timeTakenMs: number;
  pointsAwarded: number;
}

export interface Participant {
  id: string;
  name: string;
  joinedAt: number;
  connected: boolean;
  score: number;
  answers: Record<string, ParticipantAnswer>;
}

export type QuizPhase =
  | "lobby"
  | "question_active"
  | "question_locked"
  | "finished";

export interface QuizSession {
  code: string;
  quiz: QuizConfig;
  phase: QuizPhase;
  currentQuestionIndex: number;
  questionStartedAt: number | null;
  questionEndsAt: number | null;
  participants: Record<string, Participant>;
  adminSocketId: string | null;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  score: number;
  rank: number;
  delta: number;
  lastAnswerCorrect: boolean | null;
}

export interface QuestionShowPayload {
  question: Omit<Question, 'correctIndex'>;
  questionIndex: number;
  totalQuestions: number;
  questionEndsAt: number;
}

export interface QuestionRevealPayload {
  correctIndex: number;
  leaderboard: LeaderboardEntry[];
}

export interface YourResultPayload {
  correct: boolean;
  pointsAwarded: number;
  totalScore: number;
  rank: number;
}

export interface LobbyUpdatePayload {
  participants: Array<{ id: string; name: string; connected: boolean }>;
  count: number;
}

export interface QuizFinishedPayload {
  finalLeaderboard: LeaderboardEntry[];
}

export interface SessionStatePayload {
  code: string;
  phase: QuizPhase;
  currentQuestionIndex: number;
  questionEndsAt: number | null;
  totalQuestions: number;
  title: string;
  participants: Array<{ id: string; name: string; connected: boolean; score: number }>;
  currentQuestion?: Omit<Question, 'correctIndex'>;
  currentQuestionFull?: Question;
  answeredCount?: number;
}

export interface ErrorPayload {
  message: string;
  code: string;
}
