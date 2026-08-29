import React, { useState } from 'react';
import { 
  X, 
  Sparkles, 
  CalendarDays, 
  TrendingDown, 
  AlertCircle, 
  CheckCircle2, 
  Compass, 
  Quote, 
  RefreshCw,
  Copy,
  Check,
  Share2
} from 'lucide-react';
import { JournalEntry, WeeklyReflectionSummary } from '../types';
import { generateWeeklySummary } from '../services/geminiService';

interface WeeklyReflectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  entries: JournalEntry[];
  currentSummary: WeeklyReflectionSummary | null;
  onSaveSummary: (summary: WeeklyReflectionSummary) => void;
}

export const WeeklyReflectionModal: React.FC<WeeklyReflectionModalProps> = ({
  isOpen,
  onClose,
  entries,
  currentSummary,
  onSaveSummary,
}) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleGenerateLive = async () => {
    setIsGenerating(true);
    try {
      // Filter entries from past 7 days
      const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
      const recent = entries.filter((e) => new Date(e.createdAt).getTime() >= sevenDaysAgo);
      const targetEntries = recent.length > 0 ? recent : entries;

      const newSummary = await generateWeeklySummary(targetEntries);
      onSaveSummary(newSummary);
    } catch (err) {
      console.error('Error generating weekly summary:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = () => {
    if (!currentSummary) return;
    const text = `MindfulEcho 7-Day Reflection Synthesis\n\nWeekly Mantra: "${currentSummary.mindfulMantra}"\n\nNarrative:\n${currentSummary.weeklyNarrative}\n\nStress Triggers:\n${currentSummary.stressTriggers?.join('\n- ')}\n\nRecurring Themes:\n${currentSummary.recurringThemes?.join('\n- ')}\n\nBreakthrough Moments:\n${currentSummary.breakthroughMoments?.join('\n- ')}\n\nMindful Advice:\n${currentSummary.mindfulAdvice}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        
        {/* Modal Header */}
        <div className="p-5 sm:p-6 border-b border-stone-200 flex items-center justify-between bg-gradient-to-r from-teal-50/70 to-emerald-50/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center shadow-xs">
              <CalendarDays className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif-display text-lg sm:text-xl font-bold text-stone-900">
                7-Day Mindful Synthesis & Weekly Report
              </h2>
              <p className="text-xs text-stone-500">
                Gemini 3.6 Flash aggregated analysis of your emotional patterns & stress triggers
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              id="btn-refresh-weekly-summary"
              type="button"
              onClick={handleGenerateLive}
              disabled={isGenerating}
              className="px-3 py-1.5 bg-white border border-stone-300 hover:bg-stone-50 text-stone-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin text-teal-600' : ''}`} />
              <span>{isGenerating ? 'Synthesizing...' : 'Regenerate'}</span>
            </button>

            <button
              onClick={onClose}
              className="p-2 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6">
          
          {currentSummary ? (
            <>
              {/* Mantra Banner */}
              <div className="p-4 rounded-xl bg-gradient-to-r from-teal-900 via-stone-900 to-emerald-950 text-white shadow-sm relative overflow-hidden">
                <div className="relative z-10 flex items-start gap-3">
                  <Quote className="w-6 h-6 text-teal-300 shrink-0 opacity-80" />
                  <div>
                    <span className="text-[10px] uppercase font-bold tracking-widest text-teal-300">
                      Your Weekly Mindful Mantra
                    </span>
                    <p className="font-serif-display text-base sm:text-lg font-medium text-stone-100 mt-1 italic">
                      "{currentSummary.mindfulMantra}"
                    </p>
                  </div>
                </div>
              </div>

              {/* Weekly Narrative Arc */}
              <div className="space-y-2">
                <h3 className="font-serif-display font-bold text-base text-stone-900 flex items-center gap-2">
                  <Compass className="w-4 h-4 text-teal-600" />
                  <span>The Rhythm of Your Week</span>
                </h3>
                <p className="text-sm leading-relaxed text-stone-700 bg-stone-50 p-4 rounded-xl border border-stone-100 whitespace-pre-line font-sans">
                  {currentSummary.weeklyNarrative}
                </p>
              </div>

              {/* Grid: Stress Triggers vs Recurring Themes */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Stress Triggers */}
                <div className="p-4 rounded-xl bg-red-50/70 border border-red-200/80 space-y-2.5">
                  <h4 className="font-serif-display font-bold text-xs uppercase tracking-wider text-red-900 flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 text-red-600" />
                    <span>Identified Stress Triggers</span>
                  </h4>
                  <ul className="space-y-2 text-xs text-red-950">
                    {currentSummary.stressTriggers?.map((trigger, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" />
                        <span>{trigger}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Recurring Themes */}
                <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200/80 space-y-2.5">
                  <h4 className="font-serif-display font-bold text-xs uppercase tracking-wider text-indigo-900 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-indigo-600" />
                    <span>Recurring Thought Themes</span>
                  </h4>
                  <ul className="space-y-2 text-xs text-indigo-950">
                    {currentSummary.recurringThemes?.map((theme, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
                        <span>{theme}</span>
                      </li>
                    ))}
                  </ul>
                </div>

              </div>

              {/* Breakthrough Moments */}
              <div className="p-4 rounded-xl bg-emerald-50/80 border border-emerald-200 space-y-2.5">
                <h4 className="font-serif-display font-bold text-xs uppercase tracking-wider text-emerald-900 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Breakthrough Moments & Resilience Wins</span>
                </h4>
                <ul className="space-y-2 text-xs text-emerald-950">
                  {currentSummary.breakthroughMoments?.map((win, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                      <span>{win}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Tailored Mindful Advice for Next Week */}
              <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200 space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-900">
                  Guidance for the Upcoming Week
                </span>
                <p className="text-xs text-amber-950 leading-relaxed">
                  {currentSummary.mindfulAdvice}
                </p>
              </div>
            </>
          ) : (
            <div className="text-center py-12 space-y-4">
              <Sparkles className="w-10 h-10 text-teal-600 mx-auto animate-bounce" />
              <div>
                <h3 className="font-serif-display text-lg font-bold text-stone-800">
                  Generate Your First 7-Day Synthesis
                </h3>
                <p className="text-xs text-stone-500 max-w-sm mx-auto mt-1">
                  Gemini will read through your recent journal reflections to distill emotional patterns, triggers, and weekly wisdom.
                </p>
              </div>
              <button
                type="button"
                onClick={handleGenerateLive}
                disabled={isGenerating}
                className="px-6 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl shadow-md transition-all"
              >
                {isGenerating ? 'Generating...' : 'Synthesize Week Now'}
              </button>
            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-stone-200 bg-stone-50 flex items-center justify-between">
          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3 py-1.5 text-stone-600 hover:text-stone-900 text-xs font-semibold rounded-lg hover:bg-stone-200/60 transition-colors"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copied to Clipboard' : 'Copy Synthesis'}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold rounded-xl shadow-xs transition-colors"
          >
            Close Report
          </button>
        </div>

      </div>
    </div>
  );
};
