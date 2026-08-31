'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams } from 'next/navigation';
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

export default function DisplayPage() {
  const params = useParams();
  const code = (params.code as string).toUpperCase();
  const { socket, connected, emit } = useSocket();

  const [phase, setPhase] = useState<QuizPhase>('lobby');
  const [title, setTitle] = useState('');
  const [participants, setParticipants] = useState<LobbyUpdatePayload['participants']>([]);
  const [currentQuestion, setCurrentQuestion] = useState<any>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [questionEndsAt, setQuestionEndsAt] = useState<number | null>(null);
  const [timeLimitSeconds, setTimeLimitSeconds] = useState(20);
  const [correctIndex, setCorrectIndex] = useState<number | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [totalParticipants, setTotalParticipants] = useState(0);
  const [finalLeaderboard, setFinalLeaderboard] = useState<LeaderboardEntry[]>([]);

  const joinedRef = useRef(false);

  useEffect(() => {
    if (socket && connected && !joinedRef.current) {
      emit('display:join', { code });
      joinedRef.current = true;
    }
  }, [socket, connected, code, emit]);

  useSocketEvent<SessionStatePayload>(socket, 'session:state', useCallback((data) => {
    setPhase(data.phase);
    setTitle(data.title);
    setQuestionIndex(data.currentQuestionIndex);
    setTotalQuestions(data.totalQuestions);
    if (data.questionEndsAt) setQuestionEndsAt(data.questionEndsAt);
    if (data.currentQuestion) {
      setCurrentQuestion(data.currentQuestion);
      setTimeLimitSeconds(data.currentQuestion.timeLimitSeconds);
    }
    setTotalParticipants(data.participants.length);
  }, []));

  useSocketEvent<LobbyUpdatePayload>(socket, 'lobby:update', useCallback((data) => {
    setParticipants(data.participants);
    setTotalParticipants(data.count);
  }, []));

  useSocketEvent<QuestionShowPayload>(socket, 'question:show', useCallback((data) => {
    setPhase('question_active');
    setCurrentQuestion(data.question);
    setQuestionIndex(data.questionIndex);
    setTotalQuestions(data.totalQuestions);
    setQuestionEndsAt(data.questionEndsAt);
    setTimeLimitSeconds(data.question.timeLimitSeconds);
    setCorrectIndex(null);
    setAnsweredCount(0);
  }, []));

  useSocketEvent(socket, 'question:answer_count', useCallback((data: any) => {
    setAnsweredCount(data.answeredCount);
    setTotalParticipants(data.totalParticipants);
  }, []));

  useSocketEvent<QuestionRevealPayload>(socket, 'question:reveal', useCallback((data) => {
    setPhase('question_locked');
    setCorrectIndex(data.correctIndex);
    setLeaderboard(data.leaderboard);
  }, []));

  useSocketEvent(socket, 'question:ready', useCallback((data: any) => {
    setQuestionIndex(data.questionIndex);
    setTotalQuestions(data.totalQuestions);
    setCurrentQuestion(null);
    setCorrectIndex(null);
  }, []));

  useSocketEvent(socket, 'quiz:finished', useCallback((data: any) => {
    setPhase('finished');
    setFinalLeaderboard(data.finalLeaderboard);
  }, []));

  const displayOptionColors = [
    'bg-rose-500/30 border-rose-400/40',
    'bg-blue-500/30 border-blue-400/40',
    'bg-amber-500/30 border-amber-400/40',
    'bg-emerald-500/30 border-emerald-400/40',
    'bg-purple-500/30 border-purple-400/40',
    'bg-orange-500/30 border-orange-400/40',
  ];

  return (
    <main className="min-h-screen p-8 flex flex-col">
      <StatusBanner connected={connected} />

      {/* Top bar */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-violet-400 to-indigo-400 bg-clip-text text-transparent">
            {title || 'QuizLive'}
          </h1>
        </div>
        <div className="flex items-center gap-4">
          {phase === 'question_active' && (
            <span className="text-lg text-white/50">
              <span className="text-violet-400 font-bold">{answeredCount}</span>/{totalParticipants} answered
            </span>
          )}
          <span className="text-white/40 text-sm">
            {totalParticipants} players
          </span>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center">
        <AnimatePresence mode="wait">
          {/* ─── LOBBY ───────────────────────────────────────────── */}
          {phase === 'lobby' && (
            <motion.div
              key="display-lobby"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-center space-y-8 w-full max-w-4xl"
            >
              <div>
                <p className="text-white/40 text-lg mb-4">Join with code</p>
                <h2 className="text-8xl md:text-9xl font-black tracking-[0.3em] bg-gradient-to-r from-violet-400 via-purple-400 to-indigo-400 bg-clip-text text-transparent">
                  {code}
                </h2>
              </div>

              <div className="flex flex-wrap justify-center gap-2 max-w-2xl mx-auto">
                <AnimatePresence mode="popLayout">
                  {participants.map((p) => (
                    <motion.span
                      key={p.id}
                      layout
                      initial={{ opacity: 0, scale: 0 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0 }}
                      className="px-4 py-2 bg-white/5 border border-white/10 rounded-full text-sm font-medium"
                    >
                      {p.name}
                    </motion.span>
                  ))}
                </AnimatePresence>
              </div>

              <div className="flex items-center justify-center gap-2">
                <div className="w-3 h-3 rounded-full bg-emerald-400 live-dot" />
                <span className="text-xl text-white/60">
                  <span className="text-white font-bold">{participants.filter(p => p.connected).length}</span> players joined
                </span>
              </div>
            </motion.div>
          )}

          {/* ─── QUESTION ACTIVE ─────────────────────────────────── */}
          {phase === 'question_active' && currentQuestion && (
            <motion.div
              key={`display-q-${questionIndex}`}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="w-full max-w-5xl space-y-8"
            >
              {/* Question number + countdown */}
              <div className="flex items-center justify-between">
                <span className="text-2xl text-white/40 font-bold">
                  Question {questionIndex + 1} <span className="text-white/20">/ {totalQuestions}</span>
                </span>
                {questionEndsAt && (
                  <Countdown
                    endsAt={questionEndsAt}
                    totalSeconds={timeLimitSeconds}
                    size="lg"
                  />
                )}
              </div>

              {/* Question text */}
              {currentQuestion.imageUrl && (
                <img
                  src={currentQuestion.imageUrl}
                  alt="Question"
                  className="w-full max-h-64 object-contain rounded-2xl"
                />
              )}
              <h2 className="text-4xl md:text-5xl font-bold text-center leading-tight">
                {currentQuestion.question}
              </h2>

              {/* Options grid */}
              <div className={`grid gap-4 ${currentQuestion.options.length <= 4 ? 'grid-cols-2' : 'grid-cols-3'}`}>
                {currentQuestion.options.map((opt: string, i: number) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 * i }}
                    className={`p-6 rounded-2xl border-2 ${displayOptionColors[i % displayOptionColors.length]}`}
                  >
                    <span className="text-white/40 text-lg mr-3">{String.fromCharCode(65 + i)}.</span>
                    <span className="text-2xl font-semibold">{opt}</span>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {/* ─── QUESTION REVEAL ──────────────────────────────────── */}
          {phase === 'question_locked' && (
            <motion.div
              key="display-reveal"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="w-full max-w-5xl space-y-8"
            >
              {/* Show correct answer */}
              {currentQuestion && correctIndex !== null && (
                <div>
                  <h2 className="text-3xl font-bold text-center mb-6">{currentQuestion.question}</h2>
                  <div className={`grid gap-4 ${currentQuestion.options.length <= 4 ? 'grid-cols-2' : 'grid-cols-3'}`}>
                    {currentQuestion.options.map((opt: string, i: number) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0.5 }}
                        animate={{
                          opacity: i === correctIndex ? 1 : 0.3,
                          scale: i === correctIndex ? 1.05 : 0.95,
                        }}
                        transition={{ duration: 0.5 }}
                        className={`p-6 rounded-2xl border-2 ${
                          i === correctIndex
                            ? 'bg-emerald-500/30 border-emerald-400/60'
                            : 'bg-white/5 border-white/5'
                        }`}
                      >
                        <span className="text-white/40 text-lg mr-3">{String.fromCharCode(65 + i)}.</span>
                        <span className="text-2xl font-semibold">{opt}</span>
                        {i === correctIndex && (
                          <span className="ml-3 text-emerald-400 text-xl">✓</span>
                        )}
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}

              {/* Leaderboard */}
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="glass-card p-8"
              >
                <h3 className="text-2xl font-bold text-center mb-6">Leaderboard</h3>
                <Leaderboard entries={leaderboard} showDelta={true} />
              </motion.div>
            </motion.div>
          )}

          {/* ─── FINISHED ────────────────────────────────────────── */}
          {phase === 'finished' && (
            <motion.div
              key="display-finished"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="w-full max-w-4xl space-y-8 text-center"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 200 }}
              >
                <h1 className="text-6xl md:text-7xl font-black mb-4">
                  🏆{' '}
                  <span className="bg-gradient-to-r from-yellow-400 via-amber-400 to-orange-400 bg-clip-text text-transparent">
                    Final Results
                  </span>
                </h1>
              </motion.div>

              {/* Podium */}
              {finalLeaderboard.length >= 3 && (
                <div className="flex items-end justify-center gap-6 py-8">
                  {/* 2nd */}
                  <motion.div
                    initial={{ y: 100, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.8, type: 'spring' }}
                    className="text-center"
                  >
                    <p className="text-5xl mb-2">🥈</p>
                    <div className="glass-card p-6 w-36">
                      <p className="font-bold text-lg truncate">{finalLeaderboard[1]?.name}</p>
                      <p className="text-gray-300 font-bold text-2xl">{finalLeaderboard[1]?.score}</p>
                    </div>
                    <div className="h-24 bg-gradient-to-t from-gray-400/20 to-transparent rounded-b-xl mt-1 w-36" />
                  </motion.div>

                  {/* 1st */}
                  <motion.div
                    initial={{ y: 100, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.5, type: 'spring' }}
                    className="text-center -mt-12"
                  >
                    <motion.p
                      animate={{ scale: [1, 1.2, 1] }}
                      transition={{ repeat: Infinity, duration: 2 }}
                      className="text-7xl mb-2"
                    >
                      🥇
                    </motion.p>
                    <div className="glass-card p-8 w-44 border-yellow-400/40">
                      <p className="font-bold text-xl truncate">{finalLeaderboard[0]?.name}</p>
                      <p className="text-yellow-400 font-black text-4xl">{finalLeaderboard[0]?.score}</p>
                    </div>
                    <div className="h-36 bg-gradient-to-t from-yellow-500/20 to-transparent rounded-b-xl mt-1 w-44" />
                  </motion.div>

                  {/* 3rd */}
                  <motion.div
                    initial={{ y: 100, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 1.1, type: 'spring' }}
                    className="text-center"
                  >
                    <p className="text-5xl mb-2">🥉</p>
                    <div className="glass-card p-6 w-36">
                      <p className="font-bold text-lg truncate">{finalLeaderboard[2]?.name}</p>
                      <p className="text-orange-400 font-bold text-2xl">{finalLeaderboard[2]?.score}</p>
                    </div>
                    <div className="h-16 bg-gradient-to-t from-orange-400/20 to-transparent rounded-b-xl mt-1 w-36" />
                  </motion.div>
                </div>
              )}

              {/* Full list */}
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.5 }}
                className="glass-card p-8"
              >
                <Leaderboard entries={finalLeaderboard} showDelta={false} />
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  );
}
