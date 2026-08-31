'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { useSocket, useSocketEvent } from '@/hooks/useSocket';
import Leaderboard from '@/components/Leaderboard';
import StatusBanner from '@/components/StatusBanner';
import type { LeaderboardEntry } from '@/lib/types';

export default function AdminResultsPage() {
  const params = useParams();
  const code = (params.code as string).toUpperCase();
  const { socket, connected, emit } = useSocket();

  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [title, setTitle] = useState('');
  const joinedRef = useRef(false);

  useEffect(() => {
    if (socket && connected && !joinedRef.current) {
      emit('admin:join_session', { code });
      joinedRef.current = true;
    }
  }, [socket, connected, code, emit]);

  useSocketEvent(socket, 'session:state', useCallback((data: any) => {
    setTitle(data.title);
  }, []));

  useSocketEvent(socket, 'quiz:finished', useCallback((data: any) => {
    setLeaderboard(data.finalLeaderboard);
  }, []));

  useSocketEvent(socket, 'question:reveal', useCallback((data: any) => {
    setLeaderboard(data.leaderboard);
  }, []));

  // Export CSV
  const exportCSV = () => {
    if (leaderboard.length === 0) return;

    const headers = ['Rank', 'Name', 'Score'];
    const rows = leaderboard.map((e) => [e.rank, e.name, e.score]);
    const csv = [headers, ...rows].map((row) => row.join(',')).join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `quiz-results-${code}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const top3 = leaderboard.slice(0, 3);

  return (
    <main className="min-h-screen p-6">
      <StatusBanner connected={connected} />

      <div className="max-w-3xl mx-auto space-y-8 pt-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          <p className="text-white/40 text-sm mb-1">{title}</p>
          <h1 className="text-4xl font-black mb-2">
            🏆 <span className="bg-gradient-to-r from-yellow-400 to-amber-400 bg-clip-text text-transparent">Final Results</span>
          </h1>
        </motion.div>

        {/* Podium Top 3 */}
        {top3.length >= 3 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="flex items-end justify-center gap-4 pb-4"
          >
            {/* 2nd Place */}
            <div className="text-center">
              <motion.div
                initial={{ y: 50, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.5, type: 'spring' }}
                className="glass-card p-4 w-28"
              >
                <p className="text-3xl mb-1">🥈</p>
                <p className="font-bold text-sm truncate">{top3[1]?.name}</p>
                <p className="text-gray-300 font-bold text-lg">{top3[1]?.score}</p>
              </motion.div>
              <div className="h-20 bg-gradient-to-t from-gray-500/20 to-gray-400/10 rounded-b-xl mt-1 w-28" />
            </div>

            {/* 1st Place */}
            <div className="text-center -mt-8">
              <motion.div
                initial={{ y: 50, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3, type: 'spring' }}
                className="glass-card p-5 w-32 border-yellow-400/30"
              >
                <p className="text-4xl mb-1">🥇</p>
                <p className="font-bold truncate">{top3[0]?.name}</p>
                <p className="text-yellow-400 font-black text-2xl">{top3[0]?.score}</p>
              </motion.div>
              <div className="h-28 bg-gradient-to-t from-yellow-500/20 to-yellow-400/10 rounded-b-xl mt-1 w-32" />
            </div>

            {/* 3rd Place */}
            <div className="text-center">
              <motion.div
                initial={{ y: 50, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.7, type: 'spring' }}
                className="glass-card p-4 w-28"
              >
                <p className="text-3xl mb-1">🥉</p>
                <p className="font-bold text-sm truncate">{top3[2]?.name}</p>
                <p className="text-orange-400 font-bold text-lg">{top3[2]?.score}</p>
              </motion.div>
              <div className="h-14 bg-gradient-to-t from-orange-500/20 to-orange-400/10 rounded-b-xl mt-1 w-28" />
            </div>
          </motion.div>
        )}

        {/* Full Leaderboard */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="glass-card p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Full Rankings</h2>
            <button
              id="export-csv-btn"
              onClick={exportCSV}
              className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-sm font-medium transition-all"
            >
              📥 Export CSV
            </button>
          </div>
          <Leaderboard entries={leaderboard} showDelta={false} />
        </motion.div>
      </div>
    </main>
  );
}
