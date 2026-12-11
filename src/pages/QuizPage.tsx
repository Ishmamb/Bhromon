import React, { useState, useEffect } from 'react';
import { Award, Clock, Trophy, CheckCircle2, XCircle } from 'lucide-react';
import { QuizQuestion, Language, User } from '../types';
import { SafeImage } from '../components/SafeImage';
import { LeafletMap } from '../components/LeafletMap';
import { calculateDistanceKm } from '../utils/tripOptimizer';

interface QuizPageProps {
  lang: Language;
  user: User | null;
}

type QuizMode = 'general' | 'guess_place' | 'guess_district' | 'map_puzzle';

export const QuizPage: React.FC<QuizPageProps> = ({ lang, user }) => {
  const [mode, setMode] = useState<QuizMode>('general');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [period, setPeriod] = useState<'today' | 'week' | 'all'>('all');
  const [leaderboard, setLeaderboard] = useState<
    Array<{ rank: number; userName: string; totalScore: number; quizzesCompleted: number }>
  >([]);

  const loadQuiz = (selectedMode: QuizMode) => {
    setMode(selectedMode);
    setCurrentIdx(0);
    setScore(0);
    setSelectedAnswer(null);
    setFinished(false);
    setSeconds(0);
    fetch(`/api/quiz/questions?mode=${selectedMode}`)
      .then((r) => r.json())
      .then(setQuestions)
      .catch(() => {});
  };

  const loadLeaderboard = (p: 'today' | 'week' | 'all') => {
    setPeriod(p);
    fetch(`/api/leaderboard?period=${p}`)
      .then((r) => r.json())
      .then(setLeaderboard)
      .catch(() => {});
  };

  useEffect(() => {
    loadQuiz('general');
    loadLeaderboard('all');
  }, []);

  useEffect(() => {
    if (finished || questions.length === 0) return;
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [finished, questions.length]);

  const currentQ = questions[currentIdx];

  const handleAnswer = (ans: string) => {
    if (selectedAnswer || !currentQ) return;
    setSelectedAnswer(ans);
    if (ans === currentQ.correctAnswer) {
      setScore((s) => s + 1);
    }
  };

  const handleMapGuess = (lat: number, lng: number) => {
    if (selectedAnswer || !currentQ || currentQ.lat === undefined || currentQ.lng === undefined) return;
    const dist = calculateDistanceKm(lat, lng, currentQ.lat, currentQ.lng);
    const isCorrect = dist <= 120;
    setSelectedAnswer(isCorrect ? currentQ.correctAnswer : `Clicked ${Math.round(dist)} km away`);
    if (isCorrect) {
      setScore((s) => s + 1);
    }
  };

  const handleNext = async () => {
    if (currentIdx + 1 < questions.length) {
      setCurrentIdx((i) => i + 1);
      setSelectedAnswer(null);
    } else {
      setFinished(true);
      await fetch('/api/quiz/attempt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          score,
          totalQuestions: questions.length,
          guestName: user?.name || 'Guest Explorer',
        }),
      });
      loadLeaderboard(period);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 pb-24 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">
            {lang === 'bn' ? 'বাংলাদেশ ভ্রমণ ও সংস্কৃতি কুইজ' : 'Bangladesh Travel & Culture Quiz'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Test your knowledge of 64 districts, heritage sites, regional foods, and geography.
          </p>
        </div>

        {/* 4 Game Modes */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
          {[
            { id: 'general' as QuizMode, label: 'General Quiz' },
            { id: 'guess_place' as QuizMode, label: 'Guess the Place' },
            { id: 'guess_district' as QuizMode, label: 'Guess the District' },
            { id: 'map_puzzle' as QuizMode, label: 'Map Puzzle' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => loadQuiz(m.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                mode === m.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Quiz Arena */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6">
          {questions.length === 0 ? (
            <p className="text-sm text-slate-500 py-12 text-center">Loading questions...</p>
          ) : finished ? (
            <div className="text-center py-10 space-y-4">
              <Award className="w-12 h-12 text-[#006A4E] mx-auto" />
              <h2 className="text-2xl font-extrabold text-slate-900">Quiz Completed!</h2>
              <p className="text-lg font-mono-tabular font-bold text-[#006A4E]">
                Score: {score} / {questions.length} ({seconds}s)
              </p>
              <button
                type="button"
                onClick={() => loadQuiz(mode)}
                className="px-5 py-2.5 bg-[#006A4E] text-white rounded-xl text-xs font-semibold cursor-pointer"
              >
                Play Again
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex items-center justify-between text-xs text-slate-500 font-mono-tabular">
                <span>
                  Question {currentIdx + 1} / {questions.length}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {seconds}s
                </span>
                <span>Score: {score}</span>
              </div>

              {currentQ.imageUrl && (
                <div className="aspect-[16/9] rounded-xl overflow-hidden bg-slate-100">
                  <SafeImage
                    src={currentQ.imageUrl}
                    alt="Quiz visual"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <h2 className="text-lg font-bold text-slate-900">
                {lang === 'bn' ? currentQ.questionBn : currentQ.question}
              </h2>

              {currentQ.mode === 'map_puzzle' ? (
                <div className="space-y-2">
                  <p className="text-xs text-slate-500">
                    Click on the map where <strong>{currentQ.districtName}</strong> is located:
                  </p>
                  <LeafletMap
                    center={[23.685, 90.3563]}
                    zoom={7}
                    heightClass="h-72"
                    onMapClick={handleMapGuess}
                    markers={
                      selectedAnswer && currentQ.lat && currentQ.lng
                        ? [{ id: 'ans', lat: currentQ.lat, lng: currentQ.lng, title: currentQ.correctAnswer, visited: true }]
                        : []
                    }
                  />
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {currentQ.options.map((opt) => {
                    const isSelected = selectedAnswer === opt;
                    const isCorrect = opt === currentQ.correctAnswer;
                    let btnClass = 'bg-white border-slate-200 text-slate-800 hover:border-[#006A4E]';
                    if (selectedAnswer) {
                      if (isCorrect) btnClass = 'bg-emerald-50 border-[#006A4E] text-[#006A4E] font-semibold';
                      else if (isSelected) btnClass = 'bg-rose-50 border-[#F42A41] text-[#F42A41]';
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => handleAnswer(opt)}
                        disabled={Boolean(selectedAnswer)}
                        className={`p-3.5 rounded-xl border text-left text-sm transition-colors cursor-pointer ${btnClass}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              )}

              {selectedAnswer && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-4">
                  <div className="flex items-start gap-2.5 text-xs">
                    {selectedAnswer === currentQ.correctAnswer ? (
                      <CheckCircle2 className="w-4 h-4 text-[#006A4E] shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 text-[#F42A41] shrink-0 mt-0.5" />
                    )}
                    <div>
                      <div className="font-bold text-slate-900">
                        {selectedAnswer === currentQ.correctAnswer
                          ? 'Correct!'
                          : `Answer: ${currentQ.correctAnswer}`}
                      </div>
                      <p className="text-slate-600 mt-0.5">{currentQ.explanation}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="px-4 py-2 bg-[#006A4E] text-white rounded-lg text-xs font-semibold shrink-0 cursor-pointer"
                  >
                    {currentIdx + 1 < questions.length ? 'Next →' : 'Finish'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Leaderboard */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Trophy className="w-5 h-5 text-[#006A4E]" />
              <span>Leaderboard</span>
            </h2>
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg text-xs">
              {(['today', 'week', 'all'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => loadLeaderboard(p)}
                  className={`px-2.5 py-1 rounded-md font-medium capitalize cursor-pointer ${
                    period === p ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {p === 'all' ? 'All Time' : p === 'week' ? 'This Week' : 'Today'}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {leaderboard.map((row) => (
              <div key={row.rank} className="py-3 flex items-center justify-between text-sm">
                <div className="flex items-center gap-3">
                  <span className="w-6 text-xs font-mono-tabular font-bold text-slate-400">
                    #{row.rank}
                  </span>
                  <span className="font-semibold text-slate-900">{row.userName}</span>
                </div>
                <div className="text-right font-mono-tabular">
                  <span className="font-bold text-[#006A4E]">{row.totalScore} pts</span>
                  <span className="text-xs text-slate-400 ml-2">({row.quizzesCompleted})</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
