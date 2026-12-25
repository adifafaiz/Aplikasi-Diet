import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Send,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { ChatMessage, MealEntry, NutritionAnalysis, UserProfile } from '../types';
import { askNutritionAI } from '../utils/ai';
import { createId, getCurrentTime } from '../utils/date';

interface AIViewProps {
  analysis: NutritionAnalysis;
  todayMeals: MealEntry[];
  profile: UserProfile;
  messages: ChatMessage[];
  onAddMessages: (msgs: ChatMessage[]) => void;
  onOpenProfile: () => void;
}

const QUICK_PROMPTS = [
  'Apa yang berlebihan hari ini?',
  'Apa yang kurang dari makanku?',
  'Rekomendasi makan malam sehat',
  'Boleh minum es kopi susu?',
];

export function AIView({
  analysis,
  todayMeals,
  profile,
  messages,
  onAddMessages,
  onOpenProfile,
}: AIViewProps) {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<'analisis' | 'chat'>('analisis');
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (mode === 'chat') {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, loading, mode]);

  async function sendQuestion(text: string) {
    const clean = text.trim();
    if (!clean || loading) return;
    setMode('chat');
    setInput('');
    const userMsg: ChatMessage = {
      id: createId('msg'),
      role: 'user',
      text: clean,
      timestamp: getCurrentTime(),
    };
    onAddMessages([userMsg]);
    setLoading(true);
    try {
      const reply = await askNutritionAI(
        clean,
        analysis,
        todayMeals,
        profile,
        [...messages, userMsg]
      );
      onAddMessages([
        {
          id: createId('msg'),
          role: 'assistant',
          text: reply.text,
          timestamp: getCurrentTime(),
          mode: reply.mode,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4 pb-6 animate-fade-in">
      <header className="pt-2">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-[#15221b] flex items-center gap-1.5">
              <Sparkles className="w-5 h-5 text-[#1f8a5b]" /> Asisten Gizi AI
            </h1>
            <p className="text-xs text-[#5b6d62] mt-0.5">
              {profile.geminiApiKey.trim()
                ? 'Terhubung ke Gemini AI Live'
                : 'Mode Analisis Pintar Lokal (offline siap pakai)'}
            </p>
          </div>
          {!profile.geminiApiKey.trim() && (
            <button
              onClick={onOpenProfile}
              className="rounded-full bg-[#e6f4ec] text-[#166a45] px-2.5 py-1 text-[10px] font-bold"
            >
              + Key Gemini
            </button>
          )}
        </div>

        <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-2xl bg-[#e7ede5] p-1">
          <button
            onClick={() => setMode('analisis')}
            className={`rounded-xl py-2 text-xs font-bold transition ${
              mode === 'analisis' ? 'bg-white text-[#1f8a5b] shadow-sm' : 'text-[#5b6d62]'
            }`}
          >
            Laporan Hari Ini
          </button>
          <button
            onClick={() => setMode('chat')}
            className={`rounded-xl py-2 text-xs font-bold transition ${
              mode === 'chat' ? 'bg-white text-[#1f8a5b] shadow-sm' : 'text-[#5b6d62]'
            }`}
          >
            Tanya AI ({messages.length})
          </button>
        </div>
      </header>

      {mode === 'analisis' ? (
        <div className="space-y-3">
          {/* Score Hero */}
          <section className="rounded-3xl bg-gradient-to-br from-[#1f8a5b] to-[#166a45] text-white p-5 shadow-sm flex items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-white/75">
                Skor Keseimbangan Gizi
              </p>
              <p className="text-sm font-semibold leading-snug">{analysis.headline}</p>
            </div>
            <div className="w-16 h-16 rounded-2xl bg-white/15 flex flex-col items-center justify-center shrink-0">
              <span className="text-2xl font-extrabold leading-none">{analysis.score}</span>
              <span className="text-[10px] text-white/75">/100</span>
            </div>
          </section>

          {/* Excesses */}
          <section className="rounded-3xl bg-white border border-[#e2e8e0] p-4 shadow-sm space-y-2.5">
            <h2 className="text-sm font-bold text-[#15221b] flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-[#d14343]" /> Yang Berlebihan
            </h2>
            {analysis.excesses.length > 0 ? (
              <div className="space-y-2">
                {analysis.excesses.map((ex) => (
                  <div
                    key={ex.nutrient}
                    className={`rounded-2xl p-3 text-xs leading-relaxed ${
                      ex.severity === 'high'
                        ? 'bg-[#fbeaea] text-[#8d2424]'
                        : 'bg-[#fdf0e7] text-[#9e471a]'
                    }`}
                  >
                    <p className="font-bold flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" /> {ex.nutrient}
                    </p>
                    <p className="mt-0.5">{ex.detail}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#166a45] bg-[#e6f4ec] rounded-2xl p-3">
                ✓ Bagus! Tidak ada zat gizi (kalori, gula, natrium, lemak) yang berlebihan saat ini.
              </p>
            )}
          </section>

          {/* Deficiencies */}
          <section className="rounded-3xl bg-white border border-[#e2e8e0] p-4 shadow-sm space-y-2.5">
            <h2 className="text-sm font-bold text-[#15221b] flex items-center gap-1.5">
              <TrendingDown className="w-4 h-4 text-[#2584c4]" /> Yang Masih Kurang
            </h2>
            {analysis.deficiencies.length > 0 ? (
              <div className="space-y-2">
                {analysis.deficiencies.map((df) => (
                  <div
                    key={df.nutrient}
                    className="rounded-2xl bg-[#e6f2fa] text-[#175580] p-3 text-xs leading-relaxed"
                  >
                    <p className="font-bold">{df.nutrient}</p>
                    <p className="mt-0.5">{df.detail}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#166a45] bg-[#e6f4ec] rounded-2xl p-3">
                ✓ Protein, serat, dan cairan tubuhmu sudah terpenuhi dengan baik!
              </p>
            )}
          </section>

          {/* Positives */}
          {analysis.positives.length > 0 && (
            <section className="rounded-3xl bg-white border border-[#e2e8e0] p-4 shadow-sm space-y-2">
              <h2 className="text-sm font-bold text-[#15221b] flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#1f8a5b]" /> Sudah Baik
              </h2>
              <ul className="space-y-1.5">
                {analysis.positives.map((p, i) => (
                  <li key={i} className="text-xs text-[#3b5144] flex gap-2">
                    <span className="text-[#1f8a5b] font-bold">•</span>
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Suggestions */}
          <section className="rounded-3xl bg-white border border-[#e2e8e0] p-4 shadow-sm space-y-2.5">
            <h2 className="text-sm font-bold text-[#15221b]">Rekomendasi Pelengkap</h2>
            <div className="space-y-2">
              {analysis.suggestions.map((s) => (
                <div
                  key={s.name}
                  className="flex items-center justify-between gap-2 rounded-2xl bg-[#f4f7f3] p-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-2xl">{s.emoji}</span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#15221b] truncate">{s.name}</p>
                      <p className="text-[11px] text-[#5b6d62]">{s.reason}</p>
                    </div>
                  </div>
                  <span className="text-[11px] font-extrabold text-[#1f8a5b] shrink-0">
                    ~{s.calories} kkal
                  </span>
                </div>
              ))}
            </div>
            <button
              onClick={() => void sendQuestion('Apa yang kurang dari makanku hari ini?')}
              className="w-full rounded-2xl bg-[#1f8a5b] text-white py-2.5 text-xs font-bold mt-1"
            >
              Diskusikan dengan Asisten AI
            </button>
          </section>
        </div>
      ) : (
        <div className="flex flex-col space-y-3">
          {/* Quick Prompts */}
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                onClick={() => void sendQuestion(q)}
                className="shrink-0 rounded-full bg-white border border-[#e2e8e0] px-3 py-1.5 text-[11px] font-semibold text-[#166a45] active:scale-95 transition"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Messages */}
          <div className="space-y-2.5 min-h-[260px]">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line shadow-sm ${
                    msg.role === 'user'
                      ? 'bg-[#1f8a5b] text-white rounded-br-sm'
                      : 'bg-white border border-[#e2e8e0] text-[#15221b] rounded-bl-sm'
                  }`}
                >
                  {msg.text}
                  <p
                    className={`text-[9px] mt-1 ${
                      msg.role === 'user' ? 'text-white/70 text-right' : 'text-[#8c9d92]'
                    }`}
                  >
                    {msg.timestamp}
                    {msg.role === 'assistant' && msg.mode ? ` · ${msg.mode === 'gemini' ? 'Gemini' : 'AI Lokal'}` : ''}
                  </p>
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="rounded-2xl bg-white border border-[#e2e8e0] px-3.5 py-2.5 text-xs text-[#5b6d62] flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1f8a5b]" /> Menganalisis data gizi...
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendQuestion(input);
            }}
            className="flex items-center gap-2 bg-white border border-[#e2e8e0] rounded-2xl p-1.5 shadow-sm"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Tanya soal makanan, kalori, diet..."
              className="flex-1 bg-transparent px-3 py-2 text-sm outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              aria-label="Kirim pesan"
              className="w-10 h-10 rounded-xl bg-[#1f8a5b] disabled:opacity-40 text-white flex items-center justify-center shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
