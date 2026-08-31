import Link from 'next/link';

export default function Home() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="text-center max-w-2xl mx-auto space-y-10">
        {/* Logo / Title */}
        <div className="space-y-4">
          <h1 className="text-6xl md:text-7xl font-black tracking-tight">
            <span className="bg-gradient-to-r from-violet-400 via-purple-400 to-indigo-400 bg-clip-text text-transparent">
              Quiz
            </span>
            <span className="text-white">Live</span>
          </h1>
          <p className="text-lg text-white/60 max-w-md mx-auto">
            Real-time classroom quizzes with instant scoring, live leaderboards, and engaging competitions.
          </p>
        </div>

        {/* Action Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-lg mx-auto">
          <Link href="/play" id="join-quiz-btn">
            <div className="glass-card p-6 hover:bg-white/10 transition-all duration-300 group cursor-pointer hover:scale-[1.02] hover:border-violet-400/30">
              <div className="text-4xl mb-3">🎮</div>
              <h2 className="text-xl font-bold text-white mb-1">Join Quiz</h2>
              <p className="text-sm text-white/50">Enter a code to join a live quiz</p>
            </div>
          </Link>

          <Link href="/admin" id="host-quiz-btn">
            <div className="glass-card p-6 hover:bg-white/10 transition-all duration-300 group cursor-pointer hover:scale-[1.02] hover:border-indigo-400/30">
              <div className="text-4xl mb-3">🎯</div>
              <h2 className="text-xl font-bold text-white mb-1">Host Quiz</h2>
              <p className="text-sm text-white/50">Create and run a quiz for your class</p>
            </div>
          </Link>
        </div>

        <p className="text-xs text-white/30">
          Supports 60–80 concurrent participants with real-time sync
        </p>
      </div>
    </main>
  );
}
