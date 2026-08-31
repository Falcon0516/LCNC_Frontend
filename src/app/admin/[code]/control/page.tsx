'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useSocket, useSocketEvent } from '@/hooks/useSocket';
import Countdown from '@/components/Countdown';
import Leaderboard from '@/components/Leaderboard';
import StatusBanner from '@/components/StatusBanner';
import type {
  QuizPhase,
  QuestionShowPayload,
  QuestionRevealPayload,
  LobbyUpdatePayload,
  LeaderboardEntry,
  SessionStatePayload,
} from '@/lib/types';

export default function AdminControlPage() {
  const params = useParams();
  const router = useRouter();
  const code = (params.code as string).toUpperCase();
  const { socket, connected, emit } = useSocket();

  const [phase, setPhase] = useState<QuizPhase>('lobby');
  const [questionIndex, setQuestionIndex] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [title, setTitle] = useState('');
  const [currentQuestion, setCurrentQuestion] = useState<any>(null);
  const [correctIndex, setCorrectIndex] = useState<number | null>(null);
  const [questionEndsAt, setQuestionEndsAt] = useState<number | null>(null);
  const [timeLimitSeconds, setTimeLimitSeconds] = useState(20);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [totalParticipants, setTotalParticipants] = useState(0);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [participants, setParticipants] = useState<LobbyUpdatePayload['participants']>([]);
  const [showParticipants, setShowParticipants] = useState(false);
  const joinedRef = useRef(false);

  // Join as admin on mount
  useEffect(() => {
    if (socket && connected && !joinedRef.current) {
      emit('admin:join_session', { code });
      joinedRef.current = true;
    }
  }, [socket, connected, code, emit]);

  // Session state (for reconnect)
  useSocketEvent<SessionStatePayload>(socket, 'session:state', useCallback((data) => {
    setPhase(data.phase);
    setQuestionIndex(data.currentQuestionIndex);
    setTotalQuestions(data.totalQuestions);
    setTitle(data.title);
    if (data.questionEndsAt) setQuestionEndsAt(data.questionEndsAt);
    if (data.currentQuestionFull) {
      setCurrentQuestion(data.currentQuestionFull);
      setCorrectIndex(data.currentQuestionFull.correctIndex);
      setTimeLimitSeconds(data.currentQuestionFull.timeLimitSeconds);
    }
    if (data.answeredCount !== undefined) setAnsweredCount(data.answeredCount);
    setTotalParticipants(data.participants.length);
  }, []));

  // Question show (with admin extras)
  useSocketEvent(socket, 'question:show:admin', useCallback((data: any) => {
    setPhase('question_active');
    setCurrentQuestion({ ...data.question, correctIndex: data.correctIndex });
    setCorrectIndex(data.correctIndex);
    setQuestionIndex(data.questionIndex);
    setTotalQuestions(data.totalQuestions);
    setQuestionEndsAt(data.questionEndsAt);
    setTimeLimitSeconds(data.question.timeLimitSeconds);
    setAnsweredCount(0);
  }, []));

  // Also listen for standard question:show as fallback
  useSocketEvent<QuestionShowPayload>(socket, 'question:show', useCallback((data) => {
    setQuestionIndex(data.questionIndex);
    setTotalQuestions(data.totalQuestions);
    setQuestionEndsAt(data.questionEndsAt);
    if (!currentQuestion) {
      setCurrentQuestion(data.question);
      setTimeLimitSeconds(data.question.timeLimitSeconds);
    }
  }, [currentQuestion]));

  // Answer count updates
  useSocketEvent(socket, 'question:answer_count', useCallback((data: any) => {
    setAnsweredCount(data.answeredCount);
    setTotalParticipants(data.totalParticipants);
  }, []));

  // Question reveal
  useSocketEvent<QuestionRevealPayload>(socket, 'question:reveal', useCallback((data) => {
    setPhase('question_locked');
    setCorrectIndex(data.correctIndex);
    setLeaderboard(data.leaderboard);
  }, []));

  // Lobby updates
  useSocketEvent<LobbyUpdatePayload>(socket, 'lobby:update', useCallback((data) => {
    setParticipants(data.participants);
    setTotalParticipants(data.count);
  }, []));

  // Question ready (between questions)
  useSocketEvent(socket, 'question:ready', useCallback((data: any) => {
    setQuestionIndex(data.questionIndex);
    setTotalQuestions(data.totalQuestions);
    setPhase('question_locked');
    setCurrentQuestion(null);
    setCorrectIndex(null);
    setQuestionEndsAt(null);
    setAnsweredCount(0);
  }, []));

  // Quiz finished
  useSocketEvent(socket, 'quiz:finished', useCallback((data: any) => {
    setPhase('finished');
    setLeaderboard(data.finalLeaderboard);
  }, []));

  // ─── Actions ────────────────────────────────────────────────────────

  const handleStartQuestion = () => emit('admin:start_question', { code });
  const handleEndEarly = () => emit('admin:end_question_early', { code });
  const handleNextQuestion = () => emit('admin:next_question', { code });
  const handleEndQuiz = () => emit('admin:end_quiz', { code });
  const handleKick = (participantId: string) => emit('admin:kick_participant', { code, participantId });

  const isLastQuestion = questionIndex >= totalQuestions - 1;

  // ─── Finished → Results Page ────────────────────────────────────────

  if (phase === 'finished') {
    router.push(`/admin/${code}/results`);
  }

  return (
    <main className="min-h-screen p-4 md:p-6">
      <StatusBanner connected={connected} />

      <div className="max-w-5xl mx-auto space-y-6 pt-2">
        {/* Top Bar */}
        <div className="flex items-center justify-between">
          <div>
            <p className="text-white/40 text-xs">{title}</p>
            <h1 className="text-xl font-bold">
              Question <span className="text-violet-400">{questionIndex + 1}</span>
              <span className="text-white/40">/{totalQuestions}</span>
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-sm text-white/50">
              <div className="w-2 h-2 rounded-full bg-emerald-400 live-dot" />
              {totalParticipants} players
            </div>
            <button
              onClick={() => setShowParticipants(!showParticipants)}
              className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-xs transition-all"
            >
              {showParticipants ? 'Hide' : 'Players'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content (2/3) */}
          <div className="lg:col-span-2 space-y-4">
            {/* Question Card */}
            {currentQuestion && (
              <motion.div
                key={questionIndex}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-card p-6"
              >
                {currentQuestion.imageUrl && (
                  <img
                    src={currentQuestion.imageUrl}
                    alt="Question"
                    className="w-full max-h-48 object-contain rounded-xl mb-4"
                  />
                )}
                <h2 className="text-xl font-semibold mb-4">{currentQuestion.question}</h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {currentQuestion.options.map((opt: string, i: number) => {
                    const isCorrect = i === correctIndex;
                    const revealed = phase === 'question_locked';
                    return (
                      <div
                        key={i}
                        className={`px-4 py-3 rounded-xl border text-sm font-medium transition-all
                          ${revealed && isCorrect
                            ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                            : revealed && !isCorrect
                              ? 'bg-white/[0.02] border-white/5 text-white/30'
                              : isCorrect
                                ? 'bg-violet-500/10 border-violet-500/30 text-violet-300'
                                : 'bg-white/5 border-white/10 text-white/70'
                          }`}
                      >
                        <span className="text-white/30 mr-2">{String.fromCharCode(65 + i)}.</span>
                        {opt}
                        {phase !== 'question_locked' && isCorrect && (
                          <span className="ml-2 text-xs text-violet-400">✓ correct</span>
                        )}
                        {revealed && isCorrect && (
                          <span className="ml-2 text-xs text-emerald-400">✓ correct</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {/* Waiting to start next question */}
            {!currentQuestion && phase === 'question_locked' && (
              <div className="glass-card p-8 text-center">
                <p className="text-white/50 mb-4">Ready for question {questionIndex + 1}</p>
                <button
                  id="start-question-btn"
                  onClick={handleStartQuestion}
                  className="px-8 py-3 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 rounded-xl font-bold transition-all hover:shadow-lg hover:shadow-violet-500/25"
                >
                  ▶ Start Question
                </button>
              </div>
            )}

            {/* Controls */}
            <div className="flex flex-wrap gap-3">
              {phase === 'question_active' && (
                <>
                  <div className="flex items-center gap-3 flex-1">
                    {questionEndsAt && (
                      <Countdown
                        endsAt={questionEndsAt}
                        totalSeconds={timeLimitSeconds}
                        size="sm"
                      />
                    )}
                    <div className="text-sm">
                      <span className="text-violet-400 font-bold">{answeredCount}</span>
                      <span className="text-white/40"> / {totalParticipants} answered</span>
                    </div>
                  </div>
                  <button
                    id="end-early-btn"
                    onClick={handleEndEarly}
                    className="px-6 py-2.5 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/30 rounded-xl text-amber-300 font-medium text-sm transition-all"
                  >
                    ⏩ End Early
                  </button>
                </>
              )}

              {phase === 'question_locked' && currentQuestion && (
                <button
                  id="next-question-btn"
                  onClick={isLastQuestion ? handleEndQuiz : handleNextQuestion}
                  className="flex-1 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 rounded-xl font-bold transition-all hover:shadow-lg hover:shadow-emerald-500/25"
                >
                  {isLastQuestion ? '🏁 Finish Quiz' : 'Next Question →'}
                </button>
              )}
            </div>

            {/* Leaderboard after reveal */}
            {phase === 'question_locked' && leaderboard.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-card p-6"
              >
                <h3 className="text-lg font-semibold mb-4">Leaderboard</h3>
                <Leaderboard entries={leaderboard} showDelta={true} />
              </motion.div>
            )}
          </div>

          {/* Sidebar — Participant List */}
          <AnimatePresence>
            {(showParticipants || typeof window !== 'undefined' && window.innerWidth >= 1024) && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="glass-card p-4 h-fit max-h-[70vh] overflow-y-auto"
              >
                <h3 className="text-sm font-semibold text-white/60 mb-3">
                  Players ({participants.length})
                </h3>
                <div className="space-y-1">
                  {participants.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-white/5 group"
                    >
                      <div className={`w-1.5 h-1.5 rounded-full ${p.connected ? 'bg-emerald-400' : 'bg-gray-500'}`} />
                      <span className="text-xs flex-1 truncate">{p.name}</span>
                      <button
                        onClick={() => handleKick(p.id)}
                        className="text-xs text-red-400/0 group-hover:text-red-400/70 hover:!text-red-400 transition-all"
                        title="Kick player"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </main>
  );
}
