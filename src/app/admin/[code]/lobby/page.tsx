'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSocket, useSocketEvent } from '@/hooks/useSocket';
import StatusBanner from '@/components/StatusBanner';
import type { LobbyUpdatePayload } from '@/lib/types';

export default function AdminLobbyPage() {
  const params = useParams();
  const router = useRouter();
  const code = (params.code as string).toUpperCase();
  const { socket, connected, emit } = useSocket();

  const [participants, setParticipants] = useState<LobbyUpdatePayload['participants']>([]);
  const [joined, setJoined] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  const joinUrl = `${APP_URL}/play?code=${code}`;

  // Join as admin
  useEffect(() => {
    if (socket && connected && !joined) {
      emit('admin:join_session', { code });
      setJoined(true);
    }
  }, [socket, connected, joined, code, emit]);

  // Listen for lobby updates
  useSocketEvent<LobbyUpdatePayload>(socket, 'lobby:update', useCallback((data) => {
    setParticipants(data.participants);
  }, []));

  const handleStartQuiz = () => {
    if (participants.length === 0) return;
    setShowConfirm(true);
  };

  const confirmStart = () => {
    emit('admin:start_quiz', { code });
    router.push(`/admin/${code}/control`);
  };

  const connectedCount = participants.filter(p => p.connected).length;

  return (
    <main className="min-h-screen p-6">
      <StatusBanner connected={connected} />

      <div className="max-w-5xl mx-auto space-y-8 pt-4">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          <p className="text-white/40 text-sm mb-2">Quiz Lobby</p>
          <h1 className="text-3xl font-bold mb-4">Waiting for Players</h1>

          {/* Join Code */}
          <div className="inline-flex items-center gap-3 bg-white/5 border border-white/10 rounded-2xl px-6 py-4">
            <span className="text-white/50 text-sm">Join Code:</span>
            <span className="text-4xl md:text-5xl font-black tracking-[0.2em] bg-gradient-to-r from-violet-400 to-indigo-400 bg-clip-text text-transparent">
              {code}
            </span>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* QR Code */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="glass-card p-8 flex flex-col items-center justify-center"
          >
            <p className="text-white/40 text-sm mb-4">Scan to Join</p>
            <div className="bg-white p-4 rounded-2xl">
              <QRCodeSVG
                value={joinUrl}
                size={200}
                level="M"
                bgColor="#ffffff"
                fgColor="#1e1b4b"
              />
            </div>
            <p className="text-white/30 text-xs mt-3 break-all text-center max-w-[250px]">{joinUrl}</p>
          </motion.div>

          {/* Participant List */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="glass-card p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Players</h2>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-400 live-dot" />
                <span className="text-sm text-white/60">
                  <span className="font-bold text-white">{connectedCount}</span> joined
                </span>
              </div>
            </div>

            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
              <AnimatePresence mode="popLayout">
                {participants.map((p, i) => (
                  <motion.div
                    key={p.id}
                    layout
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={{ duration: 0.2 }}
                    className={`flex items-center gap-3 px-4 py-2.5 rounded-xl ${
                      p.connected ? 'bg-white/5' : 'bg-white/[0.02] opacity-50'
                    }`}
                  >
                    <div className={`w-2 h-2 rounded-full ${p.connected ? 'bg-emerald-400' : 'bg-gray-500'}`} />
                    <span className="text-sm font-medium flex-1">{p.name}</span>
                    <span className="text-xs text-white/30">#{i + 1}</span>
                  </motion.div>
                ))}
              </AnimatePresence>

              {participants.length === 0 && (
                <div className="text-center py-12 text-white/30">
                  <p className="text-4xl mb-3">📱</p>
                  <p className="text-sm">Waiting for participants to join…</p>
                </div>
              )}
            </div>
          </motion.div>
        </div>

        {/* Start Button */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="text-center"
        >
          <button
            id="start-quiz-btn"
            onClick={handleStartQuiz}
            disabled={participants.length === 0}
            className="px-12 py-4 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 disabled:from-gray-600 disabled:to-gray-700 disabled:cursor-not-allowed rounded-xl font-bold text-lg transition-all duration-300 hover:shadow-lg hover:shadow-emerald-500/25 hover:scale-[1.02]"
          >
            🎬 Start Quiz ({connectedCount} players)
          </button>
        </motion.div>

        {/* Confirm Dialog */}
        <AnimatePresence>
          {showConfirm && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-6"
              onClick={() => setShowConfirm(false)}
            >
              <motion.div
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.9, y: 20 }}
                className="glass-card p-8 max-w-md w-full space-y-4"
                onClick={(e) => e.stopPropagation()}
              >
                <h2 className="text-xl font-bold text-center">Start Quiz?</h2>
                <p className="text-white/60 text-center text-sm">
                  {connectedCount} player{connectedCount !== 1 ? 's' : ''} will begin the quiz. No more players can join after starting.
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowConfirm(false)}
                    className="flex-1 py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl font-medium transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    id="confirm-start-btn"
                    onClick={confirmStart}
                    className="flex-1 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-xl font-bold transition-all hover:shadow-lg hover:shadow-emerald-500/25"
                  >
                    Start Now
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Display Link */}
        <p className="text-center text-white/30 text-xs">
          Projector view: <a href={`/display/${code}`} target="_blank" className="text-violet-400 hover:text-violet-300 underline">/display/{code}</a>
        </p>
      </div>
    </main>
  );
}
