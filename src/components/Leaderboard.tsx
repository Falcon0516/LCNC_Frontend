'use client';

import { motion, AnimatePresence } from 'framer-motion';
import type { LeaderboardEntry } from '@/lib/types';

interface LeaderboardProps {
  entries: LeaderboardEntry[];
  highlightId?: string;
  maxShow?: number;
  showDelta?: boolean;
  compact?: boolean;
}

const medalColors = ['', 'from-yellow-400 to-amber-500', 'from-gray-300 to-slate-400', 'from-orange-400 to-amber-600'];
const medalEmoji = ['', '🥇', '🥈', '🥉'];

export default function Leaderboard({
  entries,
  highlightId,
  maxShow,
  showDelta = true,
  compact = false,
}: LeaderboardProps) {
  let displayed = entries;
  let userEntry: LeaderboardEntry | undefined;

  if (maxShow && highlightId) {
    const userIdx = entries.findIndex((e) => e.id === highlightId);
    displayed = entries.slice(0, maxShow);
    if (userIdx >= maxShow) {
      userEntry = entries[userIdx];
    }
  } else if (maxShow) {
    displayed = entries.slice(0, maxShow);
  }

  return (
    <div className={`w-full ${compact ? 'space-y-1' : 'space-y-2'}`}>
      <AnimatePresence mode="popLayout">
        {displayed.map((entry, i) => (
          <motion.div
            key={entry.id}
            layout
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3, delay: i * 0.05 }}
            className={`flex items-center gap-3 rounded-xl px-4 ${compact ? 'py-2' : 'py-3'} transition-all
              ${entry.id === highlightId
                ? 'bg-violet-500/30 ring-2 ring-violet-400/60'
                : entry.rank <= 3
                  ? 'bg-white/10'
                  : 'bg-white/5'
              }`}
          >
            {/* Rank */}
            <div className={`flex-shrink-0 ${compact ? 'w-8 text-sm' : 'w-10 text-lg'} font-bold text-center`}>
              {entry.rank <= 3 ? (
                <span className="text-2xl">{medalEmoji[entry.rank]}</span>
              ) : (
                <span className="text-white/50">#{entry.rank}</span>
              )}
            </div>

            {/* Name */}
            <div className={`flex-1 truncate ${compact ? 'text-sm' : 'text-base'} font-medium text-white`}>
              {entry.name}
              {entry.id === highlightId && (
                <span className="ml-2 text-xs text-violet-300">(you)</span>
              )}
            </div>

            {/* Delta */}
            {showDelta && entry.delta > 0 && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="text-xs font-bold text-emerald-400 bg-emerald-400/10 px-2 py-0.5 rounded-full"
              >
                +{entry.delta}
              </motion.span>
            )}

            {/* Score */}
            <div className={`flex-shrink-0 ${compact ? 'text-sm' : 'text-lg'} font-bold tabular-nums
              ${entry.rank === 1 ? 'text-yellow-400' : entry.rank === 2 ? 'text-gray-300' : entry.rank === 3 ? 'text-orange-400' : 'text-white/70'}`}>
              {entry.score.toLocaleString()}
            </div>
          </motion.div>
        ))}
      </AnimatePresence>

      {/* Show user's position if outside maxShow */}
      {userEntry && (
        <>
          <div className="text-center text-white/30 text-sm py-1">• • •</div>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex items-center gap-3 rounded-xl px-4 py-3 bg-violet-500/30 ring-2 ring-violet-400/60"
          >
            <div className="w-10 text-lg font-bold text-center text-white/50">#{userEntry.rank}</div>
            <div className="flex-1 truncate font-medium text-white">
              {userEntry.name}
              <span className="ml-2 text-xs text-violet-300">(you)</span>
            </div>
            {showDelta && userEntry.delta > 0 && (
              <span className="text-xs font-bold text-emerald-400 bg-emerald-400/10 px-2 py-0.5 rounded-full">
                +{userEntry.delta}
              </span>
            )}
            <div className="text-lg font-bold tabular-nums text-white/70">
              {userEntry.score.toLocaleString()}
            </div>
          </motion.div>
        </>
      )}
    </div>
  );
}
