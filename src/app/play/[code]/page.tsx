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
  YourResultPayload,
  LeaderboardEntry,
} from '@/lib/types';

const optionColors = [
  'from-rose-500/20 to-pink-500/20 border-rose-500/30 hover:border-rose-400/50',
  'from-blue-500/20 to-cyan-500/20 border-blue-500/30 hover:border-blue-400/50',
  'from-amber-500/20 to-yellow-500/20 border-amber-500/30 hover:border-amber-400/50',
  'from-emerald-500/20 to-green-500/20 border-emerald-500/30 hover:border-green-400/50',
  'from-purple-500/20 to-violet-500/20 border-purple-500/30 hover:border-violet-400/50',
  'from-orange-500/20 to-red-500/20 border-orange-500/30 hover:border-red-400/50',
];

export default function PlayGamePage() {
  const params = useParams();
  const router = useRouter();
  const code = (params.code as string).toUpperCase();
  const { socket, connected, emit } = useSocket();

  const [phase, setPhase] = useState<QuizPhase>('lobby');
  const [playerName, setPlayerName] = useState('');
  const [participantId, setParticipantId] = useState('');
  const [joined, setJoined] = useState(false);
  const [error, setError] = useState('');

  // Question state
  const [currentQuestion, setCurrentQuestion] = useState<any>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [questionEndsAt, setQuestionEndsAt] = useState<number | null>(null);
  const [timeLimitSeconds, setTimeLimitSeconds] = useState(20);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [answerLocked, setAnswerLocked] = useState(false);

  // Reveal state
  const [correctIndex, setCorrectIndex] = useState<number | null>(null);
  const [yourResult, setYourResult] = useState<YourResultPayload | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);

  // Final
  const [finalLeaderboard, setFinalLeaderboard] = useState<LeaderboardEntry[]>([]);

  const joinAttemptedRef = useRef(false);

  // ─── Join / Rejoin Logic ────────────────────────────────────────────

  useEffect(() => {
    if (!socket || !connected || joinAttemptedRef.current) return;
    joinAttemptedRef.current = true;

    const token = localStorage.getItem('participantToken');
    const savedCode = localStorage.getItem('quizCode');

    if (token && savedCode === code) {
      // Try rejoin
      emit('participant:rejoin', { code, participantToken: token }, (ack: any) => {
        if (ack && ack.participantId) {
          setPlayerName(ack.name);
          setParticipantId(ack.participantId);
          setJoined(true);
          handleSessionState(ack.sessionState);
        }
      });
    } else {
      // Fresh join
      const pendingName = localStorage.getItem('pendingName');
      const pendingCode = localStorage.getItem('pendingCode');

      if (pendingName && pendingCode === code) {
        emit('participant:join', { code, name: pendingName }, (ack: any) => {
          if (ack && ack.participantToken) {
            localStorage.setItem('participantToken', ack.participantToken);
            localStorage.setItem('quizCode', code);
            localStorage.removeItem('pendingName');
            localStorage.removeItem('pendingCode');
            setPlayerName(ack.name);
            setParticipantId(ack.participantId);
            setJoined(true);
            handleSessionState(ack.sessionState);
          }
        });
      } else {
        // No pending name — redirect to join form
        router.push(`/play?code=${code}`);
      }
    }
  }, [socket, connected, code, emit, router]);

  const handleSessionState = (state: any) => {
    if (!state) return;
    setPhase(state.phase);
    setQuestionIndex(state.currentQuestionIndex);
    setTotalQuestions(state.totalQuestions);
    if (state.questionEndsAt) setQuestionEndsAt(state.questionEndsAt);
    if (state.currentQuestion) {
      setCurrentQuestion(state.currentQuestion);
      setTimeLimitSeconds(state.currentQuestion.timeLimitSeconds);
    }
  };

  // ─── Socket Events ─────────────────────────────────────────────────

  // Join/rejoin acks from server events (not callbacks)
  useSocketEvent(socket, 'participant:joined', useCallback((data: any) => {
    if (!joined) {
      localStorage.setItem('participantToken', data.participantToken);
      localStorage.setItem('quizCode', code);
      localStorage.removeItem('pendingName');
      localStorage.removeItem('pendingCode');
      setPlayerName(data.name);
      setParticipantId(data.participantId);
      setJoined(true);
      handleSessionState(data.sessionState);
    }
  }, [joined, code]));

  useSocketEvent(socket, 'participant:rejoined', useCallback((data: any) => {
    if (!joined) {
      setPlayerName(data.name);
      setParticipantId(data.participantId);
      setJoined(true);
      handleSessionState(data.sessionState);
    }
  }, [joined]));

  useSocketEvent<QuestionShowPayload>(socket, 'question:show', useCallback((data) => {
    setPhase('question_active');
    setCurrentQuestion(data.question);
    setQuestionIndex(data.questionIndex);
    setTotalQuestions(data.totalQuestions);
    setQuestionEndsAt(data.questionEndsAt);
    setTimeLimitSeconds(data.question.timeLimitSeconds);
    setSelectedOption(null);
    setAnswerLocked(false);
    setCorrectIndex(null);
    setYourResult(null);
  }, []));

  useSocketEvent(socket, 'participant:answer_locked', useCallback((_data: any) => {
    setAnswerLocked(true);
  }, []));

  useSocketEvent<QuestionRevealPayload>(socket, 'question:reveal', useCallback((data) => {
    setPhase('question_locked');
    setCorrectIndex(data.correctIndex);
    setLeaderboard(data.leaderboard);
  }, []));

  useSocketEvent<YourResultPayload>(socket, 'question:your_result', useCallback((data) => {
    setYourResult(data);
  }, []));

  useSocketEvent(socket, 'question:ready', useCallback((_data: any) => {
    setPhase('lobby'); // "waiting for next question" state
    setCurrentQuestion(null);
    setSelectedOption(null);
    setAnswerLocked(false);
    setCorrectIndex(null);
    setYourResult(null);
  }, []));

  useSocketEvent(socket, 'quiz:finished', useCallback((data: any) => {
    setPhase('finished');
    setFinalLeaderboard(data.finalLeaderboard);
  }, []));

  useSocketEvent(socket, 'participant:kicked', useCallback(() => {
    localStorage.removeItem('participantToken');
    localStorage.removeItem('quizCode');
    router.push('/play');
  }, [router]));

  useSocketEvent(socket, 'error', useCallback((data: any) => {
    setError(data.message);
    if (data.code === 'REJOIN_FAILED' || data.code === 'NOT_FOUND') {
      localStorage.removeItem('participantToken');
      localStorage.removeItem('quizCode');
      setTimeout(() => router.push('/play'), 2000);
    }
  }, [router]));

  // ─── Submit Answer ──────────────────────────────────────────────────

  const handleSelectOption = (optionIndex: number) => {
    if (answerLocked || phase !== 'question_active' || !currentQuestion) return;

    setSelectedOption(optionIndex);
    emit('participant:submit_answer', {
      code,
      questionId: currentQuestion.id,
      optionIndex,
    });
  };

  // ─── Render ─────────────────────────────────────────────────────────

  return (
    <main className="min-h-screen p-4 flex flex-col">
      <StatusBanner connected={connected} />

      {error && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="fixed top-0 left-0 right-0 z-40 p-3 bg-red-500/90 text-white text-center text-sm"
        >
          {error}
        </motion.div>
      )}

      <div className="flex-1 flex flex-col items-center justify-center max-w-lg mx-auto w-full">
        <AnimatePresence mode="wait">
          {/* ─── LOBBY / WAITING ──────────────────────────────────── */}
          {(phase === 'lobby' && joined) && (
            <motion.div
              key="lobby"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="text-center space-y-6 w-full"
            >
              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut' }}
                className="text-6xl"
              >
                ✋
              </motion.div>
              <div>
                <h1 className="text-2xl font-bold mb-2">You&apos;re in!</h1>
                <div className="inline-block px-4 py-2 bg-violet-500/20 border border-violet-500/30 rounded-full">
                  <span className="font-bold text-violet-300">{playerName}</span>
                </div>
              </div>
              <p className="text-white/40 text-sm">Waiting for the host to start…</p>
              <div className="flex justify-center gap-1">
                {[0, 1, 2].map((i) => (
                  <motion.div
                    key={i}
                    className="w-2 h-2 rounded-full bg-violet-400"
                    animate={{ opacity: [0.3, 1, 0.3] }}
                    transition={{ repeat: Infinity, duration: 1.5, delay: i * 0.3 }}
                  />
                ))}
              </div>
            </motion.div>
          )}

          {/* ─── QUESTION ACTIVE ─────────────────────────────────── */}
          {phase === 'question_active' && currentQuestion && (
            <motion.div
              key={`q-${questionIndex}`}
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
              className="w-full space-y-4"
            >
              {/* Header with countdown */}
              <div className="flex items-center justify-between">
                <span className="text-xs text-white/40">
                  Q{questionIndex + 1}/{totalQuestions}
                </span>
                {questionEndsAt && (
                  <Countdown
                    endsAt={questionEndsAt}
                    totalSeconds={timeLimitSeconds}
                    size="sm"
                  />
                )}
              </div>

              {/* Question */}
              {currentQuestion.imageUrl && (
                <img
                  src={currentQuestion.imageUrl}
                  alt="Question"
                  className="w-full max-h-40 object-contain rounded-xl"
                />
              )}
              <h2 className="text-xl font-bold text-center py-2">
                {currentQuestion.question}
              </h2>

              {/* Options */}
              {answerLocked ? (
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="text-center py-8 space-y-3"
                >
                  <motion.div
                    animate={{ scale: [1, 1.1, 1] }}
                    transition={{ repeat: Infinity, duration: 2 }}
                    className="text-5xl"
                  >
                    ✅
                  </motion.div>
                  <p className="text-lg font-bold text-emerald-400">Answer Locked!</p>
                  <p className="text-white/40 text-sm">
                    You picked: <span className="text-white font-medium">{currentQuestion.options[selectedOption!]}</span>
                  </p>
                  <p className="text-white/30 text-xs">Waiting for time to run out…</p>
                </motion.div>
              ) : (
                <div className="space-y-3">
                  {currentQuestion.options.map((opt: string, i: number) => (
                    <motion.button
                      key={i}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => handleSelectOption(i)}
                      className={`w-full p-4 rounded-xl border text-left font-medium text-lg transition-all
                        bg-gradient-to-r ${optionColors[i % optionColors.length]}
                        ${selectedOption === i ? 'ring-2 ring-white/50 scale-[0.98]' : ''}
                        active:scale-95`}
                    >
                      <span className="text-white/40 mr-3 text-sm">{String.fromCharCode(65 + i)}</span>
                      {opt}
                    </motion.button>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {/* ─── QUESTION REVEAL ──────────────────────────────────── */}
          {phase === 'question_locked' && (
            <motion.div
              key="reveal"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="w-full space-y-6 text-center"
            >
              {yourResult ? (
                <>
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 300 }}
                    className="text-6xl"
                  >
                    {yourResult.correct ? '🎉' : '😔'}
                  </motion.div>

                  <div>
                    <h2 className={`text-2xl font-bold ${yourResult.correct ? 'text-emerald-400' : 'text-red-400'}`}>
                      {yourResult.correct ? 'Correct!' : 'Wrong!'}
                    </h2>
                    {yourResult.correct && (
                      <motion.p
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.3 }}
                        className="text-lg text-emerald-300 font-bold mt-1"
                      >
                        +{yourResult.pointsAwarded} points
                      </motion.p>
                    )}
                  </div>

                  <div className="glass-card p-4 inline-block">
                    <p className="text-white/50 text-xs mb-1">Your Score</p>
                    <p className="text-2xl font-black text-white">{yourResult.totalScore}</p>
                    <p className="text-violet-400 text-sm font-medium">Rank #{yourResult.rank}</p>
                  </div>
                </>
              ) : (
                <div className="py-8">
                  <p className="text-white/40 text-sm">No answer submitted</p>
                  <p className="text-2xl mt-2">⏰</p>
                </div>
              )}

              {/* Condensed leaderboard */}
              <div className="w-full">
                <p className="text-white/40 text-xs mb-2">Top Players</p>
                <Leaderboard
                  entries={leaderboard}
                  highlightId={participantId}
                  maxShow={5}
                  showDelta={true}
                  compact={true}
                />
              </div>

              <p className="text-white/30 text-xs">Waiting for host to continue…</p>
            </motion.div>
          )}

          {/* ─── FINISHED ────────────────────────────────────────── */}
          {phase === 'finished' && (
            <motion.div
              key="finished"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full space-y-6 text-center"
            >
              <motion.div
                animate={{ rotate: [0, 10, -10, 0] }}
                transition={{ repeat: Infinity, duration: 2 }}
                className="text-6xl"
              >
                🏆
              </motion.div>

              <h1 className="text-3xl font-black">
                <span className="bg-gradient-to-r from-yellow-400 to-amber-400 bg-clip-text text-transparent">
                  Quiz Complete!
                </span>
              </h1>

              {/* Your final result */}
              {(() => {
                const myEntry = finalLeaderboard.find((e) => e.id === participantId);
                if (myEntry) {
                  return (
                    <motion.div
                      initial={{ scale: 0.8 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', delay: 0.3 }}
                      className={`glass-card p-6 ${myEntry.rank <= 3 ? 'border-yellow-400/30' : ''}`}
                    >
                      {myEntry.rank <= 3 && (
                        <p className="text-4xl mb-2">{['🥇', '🥈', '🥉'][myEntry.rank - 1]}</p>
                      )}
                      <p className="text-white/50 text-sm">Your Final Rank</p>
                      <p className="text-4xl font-black text-white">#{myEntry.rank}</p>
                      <p className="text-xl font-bold text-violet-400 mt-1">{myEntry.score} points</p>
                    </motion.div>
                  );
                }
                return null;
              })()}

              {/* Full leaderboard */}
              <div className="w-full">
                <Leaderboard
                  entries={finalLeaderboard}
                  highlightId={participantId}
                  showDelta={false}
                />
              </div>
            </motion.div>
          )}

          {/* ─── LOADING / NOT JOINED ────────────────────────────── */}
          {!joined && !error && (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center space-y-4"
            >
              <div className="w-8 h-8 border-2 border-violet-400 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-white/40 text-sm">Joining quiz…</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  );
}
