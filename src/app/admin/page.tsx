'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';

export default function AdminPage() {
  const router = useRouter();
  const [passcode, setPasscode] = useState('');
  const [authenticated, setAuthenticated] = useState(false);
  const [adminToken, setAdminToken] = useState('');
  const [error, setError] = useState('');
  const [quizJson, setQuizJson] = useState('');
  const [jsonError, setJsonError] = useState('');
  const [loading, setLoading] = useState(false);

  const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:4000';

  // ─── Passcode Auth ──────────────────────────────────────────────────

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch(`${SOCKET_URL}/api/admin/auth`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = await res.json();
      if (data.success) {
        setAdminToken(data.token);
        setAuthenticated(true);
        localStorage.setItem('adminToken', data.token);
      } else {
        setError(data.message || 'Invalid passcode');
      }
    } catch {
      setError('Cannot connect to server');
    }
  };

  // ─── Create Quiz ────────────────────────────────────────────────────

  const handleCreateQuiz = async () => {
    setJsonError('');
    setLoading(true);

    let parsed;
    try {
      parsed = JSON.parse(quizJson);
    } catch {
      setJsonError('Invalid JSON format. Please check your syntax.');
      setLoading(false);
      return;
    }

    try {
      const token = adminToken || localStorage.getItem('adminToken') || '';
      const res = await fetch(`${SOCKET_URL}/api/quizzes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(parsed),
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem('quizCode', data.code);
        router.push(`/admin/${data.code}/lobby`);
      } else {
        const errors = data.errors?.map((e: any) => `${e.path}: ${e.message}`).join('\n') || data.message;
        setJsonError(errors);
      }
    } catch {
      setJsonError('Cannot connect to server');
    }
    setLoading(false);
  };

  const loadSampleQuiz = async () => {
    const sample = {
      title: "Sample Quiz — General Knowledge",
      questions: [
        {
          id: "q1",
          question: "What is the capital of France?",
          options: ["London", "Berlin", "Paris", "Madrid"],
          correctIndex: 2,
          timeLimitSeconds: 15,
          points: 100
        },
        {
          id: "q2",
          question: "Which planet is known as the Red Planet?",
          options: ["Venus", "Mars", "Jupiter"],
          correctIndex: 1,
          timeLimitSeconds: 15,
          points: 100
        },
        {
          id: "q3",
          question: "What is 12 × 12?",
          options: ["124", "144"],
          correctIndex: 1,
          timeLimitSeconds: 10,
          points: 150
        },
        {
          id: "q4",
          question: "Who painted the Mona Lisa?",
          options: ["Michelangelo", "Leonardo da Vinci", "Raphael", "Donatello"],
          correctIndex: 1,
          timeLimitSeconds: 20,
          points: 100
        },
        {
          id: "q5",
          question: "What is the largest ocean on Earth?",
          options: ["Atlantic", "Indian", "Pacific", "Arctic", "Southern"],
          correctIndex: 2,
          timeLimitSeconds: 15,
          points: 100
        }
      ]
    };
    setQuizJson(JSON.stringify(sample, null, 2));
  };

  // ─── Passcode Gate ──────────────────────────────────────────────────

  if (!authenticated) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-8 w-full max-w-md"
        >
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold mb-2">
              <span className="bg-gradient-to-r from-violet-400 to-indigo-400 bg-clip-text text-transparent">Admin</span> Access
            </h1>
            <p className="text-white/50 text-sm">Enter the admin passcode to continue</p>
          </div>

          <form onSubmit={handleAuth} className="space-y-4">
            <input
              id="admin-passcode-input"
              type="password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Enter passcode"
              className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500/50 transition-all"
              autoFocus
            />
            {error && (
              <p className="text-red-400 text-sm text-center">{error}</p>
            )}
            <button
              id="admin-login-btn"
              type="submit"
              className="w-full py-3 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 rounded-xl font-semibold transition-all duration-300 hover:shadow-lg hover:shadow-violet-500/25"
            >
              Enter Admin Console
            </button>
          </form>
        </motion.div>
      </main>
    );
  }

  // ─── Quiz Create/Load Screen ────────────────────────────────────────

  return (
    <main className="min-h-screen p-6">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center pt-8"
        >
          <h1 className="text-4xl font-bold mb-2">
            <span className="bg-gradient-to-r from-violet-400 to-indigo-400 bg-clip-text text-transparent">Create</span> Quiz
          </h1>
          <p className="text-white/50">Paste your questions.json or load a sample quiz</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-card p-6 space-y-4"
        >
          {/* Preset Buttons */}
          <div className="flex gap-3 flex-wrap">
            <button
              id="load-sample-btn"
              onClick={loadSampleQuiz}
              className="px-4 py-2 bg-violet-500/20 hover:bg-violet-500/30 border border-violet-500/30 rounded-lg text-sm font-medium text-violet-300 transition-all"
            >
              📋 Load Sample Quiz
            </button>
            <label className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-sm font-medium text-white/70 cursor-pointer transition-all">
              📁 Upload JSON File
              <input
                type="file"
                accept=".json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const reader = new FileReader();
                    reader.onload = (ev) => {
                      setQuizJson(ev.target?.result as string);
                    };
                    reader.readAsText(file);
                  }
                }}
              />
            </label>
          </div>

          {/* JSON Editor */}
          <textarea
            id="quiz-json-input"
            value={quizJson}
            onChange={(e) => { setQuizJson(e.target.value); setJsonError(''); }}
            placeholder='Paste your questions.json here...'
            className="w-full h-80 px-4 py-3 bg-slate-900/60 border border-white/10 rounded-xl text-white font-mono text-sm placeholder:text-white/20 focus:outline-none focus:ring-2 focus:ring-violet-500/50 resize-none"
            spellCheck={false}
          />

          {/* Errors */}
          {jsonError && (
            <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl">
              <p className="text-red-400 text-sm font-mono whitespace-pre-wrap">{jsonError}</p>
            </div>
          )}

          {/* Create Button */}
          <button
            id="create-quiz-btn"
            onClick={handleCreateQuiz}
            disabled={!quizJson.trim() || loading}
            className="w-full py-4 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:from-gray-600 disabled:to-gray-700 disabled:cursor-not-allowed rounded-xl font-bold text-lg transition-all duration-300 hover:shadow-lg hover:shadow-violet-500/25"
          >
            {loading ? 'Creating…' : '🚀 Create Quiz'}
          </button>
        </motion.div>
      </div>
    </main>
  );
}
