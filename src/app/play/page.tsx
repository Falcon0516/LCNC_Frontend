'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { Suspense } from 'react';

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:4000';

function JoinForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [code, setCode] = useState(searchParams.get('code') || '');
  const [name, setName] = useState('');
  const [step, setStep] = useState<'code' | 'name'>(searchParams.get('code') ? 'name' : 'code');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [quizTitle, setQuizTitle] = useState('');

  // Check for existing session on mount
  useEffect(() => {
    const token = localStorage.getItem('participantToken');
    const savedCode = localStorage.getItem('quizCode');
    if (token && savedCode) {
      router.push(`/play/${savedCode}`);
    }
  }, [router]);

  // Validate code
  const handleCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const upperCode = code.toUpperCase().trim();
    if (upperCode.length !== 6) {
      setError('Join code must be 6 characters');
      setLoading(false);
      return;
    }

    try {
      const res = await fetch(`${SOCKET_URL}/api/quizzes/${upperCode}`);
      if (res.ok) {
        const data = await res.json();
        setQuizTitle(data.title);
        setCode(upperCode);
        setStep('name');
      } else {
        setError('Quiz not found. Check the code and try again.');
      }
    } catch {
      setError('Cannot connect to server. Please try again.');
    }
    setLoading(false);
  };

  // Submit name → navigate to play screen
  const handleNameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter your name');
      return;
    }
    if (name.trim().length > 30) {
      setError('Name must be 30 characters or less');
      return;
    }

    // Store name temporarily, actual join happens on the play page
    localStorage.setItem('pendingName', name.trim());
    localStorage.setItem('pendingCode', code);
    router.push(`/play/${code}`);
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card p-8 w-full max-w-md"
      >
        <div className="text-center mb-8">
          <h1 className="text-4xl font-black mb-2">
            <span className="bg-gradient-to-r from-violet-400 to-indigo-400 bg-clip-text text-transparent">
              Join
            </span>{' '}
            Quiz
          </h1>
          <p className="text-white/50 text-sm">
            {step === 'code' ? 'Enter the code shown on screen' : `Joining: ${quizTitle || code}`}
          </p>
        </div>

        {step === 'code' ? (
          <form onSubmit={handleCodeSubmit} className="space-y-4">
            <input
              id="join-code-input"
              type="text"
              value={code}
              onChange={(e) => { setCode(e.target.value.toUpperCase()); setError(''); }}
              placeholder="Enter 6-digit code"
              maxLength={6}
              className="w-full px-4 py-4 bg-white/5 border border-white/10 rounded-xl text-white text-center text-3xl font-bold tracking-[0.3em] placeholder:text-white/20 placeholder:text-lg placeholder:tracking-normal focus:outline-none focus:ring-2 focus:ring-violet-500/50 uppercase"
              autoFocus
              autoComplete="off"
            />
            {error && <p className="text-red-400 text-sm text-center">{error}</p>}
            <button
              id="check-code-btn"
              type="submit"
              disabled={code.length < 6 || loading}
              className="w-full py-4 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:from-gray-600 disabled:to-gray-700 disabled:cursor-not-allowed rounded-xl font-bold text-lg transition-all"
            >
              {loading ? 'Checking…' : 'Next →'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleNameSubmit} className="space-y-4">
            <div className="text-center mb-2">
              <span className="inline-block px-3 py-1 bg-violet-500/20 border border-violet-500/30 rounded-full text-xs text-violet-300">
                Code: {code}
              </span>
            </div>
            <input
              id="player-name-input"
              type="text"
              value={name}
              onChange={(e) => { setName(e.target.value); setError(''); }}
              placeholder="Your name"
              maxLength={30}
              className="w-full px-4 py-4 bg-white/5 border border-white/10 rounded-xl text-white text-xl font-medium text-center placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-violet-500/50"
              autoFocus
              autoComplete="off"
            />
            {error && <p className="text-red-400 text-sm text-center">{error}</p>}
            <button
              id="join-quiz-btn"
              type="submit"
              disabled={!name.trim()}
              className="w-full py-4 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 disabled:from-gray-600 disabled:to-gray-700 disabled:cursor-not-allowed rounded-xl font-bold text-lg transition-all"
            >
              🎮 Join Game
            </button>
            <button
              type="button"
              onClick={() => { setStep('code'); setError(''); }}
              className="w-full py-2 text-white/40 hover:text-white/60 text-sm transition-all"
            >
              ← Change code
            </button>
          </form>
        )}
      </motion.div>
    </main>
  );
}

export default function PlayJoinPage() {
  return (
    <Suspense fallback={
      <main className="min-h-screen flex items-center justify-center">
        <div className="text-white/50">Loading...</div>
      </main>
    }>
      <JoinForm />
    </Suspense>
  );
}
