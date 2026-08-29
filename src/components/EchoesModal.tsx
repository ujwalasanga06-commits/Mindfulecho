import React, { useState, useEffect } from 'react';
import { 
  X, 
  History, 
  Sparkles, 
  ArrowRight, 
  Calendar, 
  CheckCircle2, 
  Lightbulb, 
  Layers,
  HeartHandshake
} from 'lucide-react';
import { JournalEntry } from '../types';
import { findEchoesOfPast } from '../services/geminiService';

interface EchoesModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentEntry: JournalEntry | null;
  allEntries: JournalEntry[];
  onSelectHistoricalEntry?: (entry: JournalEntry) => void;
}

export const EchoesModal: React.FC<EchoesModalProps> = ({
  isOpen,
  onClose,
  currentEntry,
  allEntries,
  onSelectHistoricalEntry,
}) => {
  const [echoes, setEchoes] = useState<{
    matchedEntryId: string;
    similarityExplanation: string;
    pastWisdomApplied: string;
  }[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen && currentEntry) {
      setIsLoading(true);
      findEchoesOfPast(currentEntry, allEntries)
        .then((res) => setEchoes(res))
        .catch((err) => console.error('Echoes fetch error:', err))
        .finally(() => setIsLoading(false));
    }
  }, [isOpen, currentEntry, allEntries]);

  if (!isOpen || !currentEntry) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-stone-200 flex items-center justify-between bg-gradient-to-r from-indigo-50/80 to-purple-50/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif-display text-lg sm:text-xl font-bold text-stone-900">
                Echoes of the Past
              </h2>
              <p className="text-xs text-stone-500">
                Contextual retrieval connecting today's challenge to past breakthroughs
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6">
          
          {/* Current Entry Summary Card */}
          <div className="p-4 rounded-xl bg-stone-50 border border-stone-200/80 space-y-2">
            <div className="flex items-center justify-between text-xs text-stone-400 font-medium">
              <span>Today's Reflection</span>
              <span className="px-2 py-0.5 rounded-full bg-stone-200 text-stone-700 font-bold">
                {currentEntry.analysis?.primaryMood} (Stress: {currentEntry.analysis?.stressLevel}%)
              </span>
            </div>
            <h3 className="font-serif-display font-bold text-base text-stone-900">
              {currentEntry.title}
            </h3>
            <p className="text-xs text-stone-600 line-clamp-2 italic">
              "{currentEntry.content}"
            </p>
          </div>

          {/* Loading or Echoes List */}
          {isLoading ? (
            <div className="text-center py-10 space-y-3">
              <Sparkles className="w-8 h-8 text-indigo-600 mx-auto animate-spin" />
              <p className="text-xs text-stone-500 font-medium">
                Weaving through your historical journal entries to find resonant hurdles...
              </p>
            </div>
          ) : echoes.length > 0 ? (
            <div className="space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-900 flex items-center gap-1.5">
                <HeartHandshake className="w-4 h-4 text-indigo-600" />
                <span>Historical Resonance & Wisdom Found</span>
              </h4>

              {echoes.map((echo, index) => {
                const pastEntry = allEntries.find((e) => e.id === echo.matchedEntryId);
                return (
                  <div
                    key={index}
                    className="p-4 rounded-xl bg-indigo-50/60 border border-indigo-200/80 space-y-3"
                  >
                    {/* Past Entry Info */}
                    {pastEntry && (
                      <div className="flex items-center justify-between text-xs pb-2 border-b border-indigo-200/60">
                        <div className="flex items-center gap-2 text-indigo-950 font-semibold">
                          <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                          <span>{new Date(pastEntry.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                          <span>•</span>
                          <span>{pastEntry.title}</span>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[10px] font-bold">
                          {pastEntry.analysis?.primaryMood}
                        </span>
                      </div>
                    )}

                    {/* Similarity & Lesson */}
                    <div className="space-y-2 text-xs">
                      <div>
                        <span className="font-bold text-stone-800 block mb-0.5">
                          Why this echoes today:
                        </span>
                        <p className="text-stone-700 leading-relaxed">
                          {echo.similarityExplanation}
                        </p>
                      </div>

                      <div className="p-3 bg-white rounded-lg border border-indigo-100 space-y-1">
                        <div className="flex items-center gap-1.5 font-bold text-indigo-900 text-xs">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Past Wisdom to Anchor Now:</span>
                        </div>
                        <p className="text-indigo-950 leading-relaxed font-serif-display italic">
                          "{echo.pastWisdomApplied}"
                        </p>
                      </div>
                    </div>

                    {pastEntry && onSelectHistoricalEntry && (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectHistoricalEntry(pastEntry);
                          onClose();
                        }}
                        className="text-[11px] font-bold text-indigo-700 hover:text-indigo-900 flex items-center gap-1 mt-1"
                      >
                        <span>Read full historical entry</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-6 text-center text-stone-500 text-xs space-y-2">
              <p>No directly matching emotional hurdles found in historical entries yet.</p>
              <p className="text-stone-400">As you log more reflections, Gemini will automatically weave threads across months and years.</p>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-stone-200 bg-stone-50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold rounded-xl shadow-xs transition-colors"
          >
            Close Echoes
          </button>
        </div>

      </div>
    </div>
  );
};
