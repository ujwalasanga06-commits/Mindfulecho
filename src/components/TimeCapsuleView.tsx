import React, { useState } from 'react';
import { 
  Hourglass, 
  Lock, 
  Unlock, 
  Sparkles, 
  Calendar, 
  Clock, 
  CheckCircle2, 
  Quote, 
  HelpCircle,
  Play,
  Flame,
  ArrowRight
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { JournalEntry } from '../types';
import { compareTimeCapsuleMindset } from '../services/geminiService';

interface TimeCapsuleViewProps {
  entries: JournalEntry[];
  onUpdateEntry: (entry: JournalEntry) => void;
  onSelectEntry?: (entry: JournalEntry) => void;
}

export const TimeCapsuleView: React.FC<TimeCapsuleViewProps> = ({
  entries,
  onUpdateEntry,
  onSelectEntry,
}) => {
  const [activeTab, setActiveTab] = useState<'sealed' | 'unlocked'>('sealed');
  const [unlockingId, setUnlockingId] = useState<string | null>(null);

  // Filter time capsule entries
  const capsuleEntries = entries.filter((e) => !!e.timeCapsule);
  const sealedEntries = capsuleEntries.filter((e) => e.timeCapsule?.isLocked);
  const unlockedEntries = capsuleEntries.filter((e) => !e.timeCapsule?.isLocked);

  // Unlock Ceremony with Confetti & Gemini Temporal Comparison
  const handleUnlockCeremony = async (entry: JournalEntry) => {
    setUnlockingId(entry.id);

    try {
      // Fire festive mindfulness confetti
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#0d9488', '#f59e0b', '#8b5cf6', '#10b981'],
      });

      // Get current recent mindset summary
      const recentEntries = entries
        .filter((e) => e.id !== entry.id)
        .slice(0, 4)
        .map((e) => `${e.title}: ${e.content}`)
        .join('\n');

      const comparison = await compareTimeCapsuleMindset(entry, recentEntries);

      const updatedCapsule = {
        ...entry.timeCapsule!,
        isLocked: false,
        isUnlocked: true,
        unlockedAt: new Date().toISOString(),
        retrospectiveComparison: comparison,
      };

      const updatedEntry: JournalEntry = {
        ...entry,
        timeCapsule: updatedCapsule,
      };

      onUpdateEntry(updatedEntry);
    } catch (err) {
      console.error('Error unlocking time capsule:', err);
    } finally {
      setUnlockingId(null);
    }
  };

  const calculateDaysRemaining = (unlockDateStr: string) => {
    const diff = new Date(unlockDateStr).getTime() - Date.now();
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    return days > 0 ? days : 0;
  };

  return (
    <div className="space-y-6">
      
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-amber-900 via-stone-900 to-purple-950 rounded-2xl p-6 text-white shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300">
            <Hourglass className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h2 className="font-serif-display text-xl font-bold">
              Time-Capsule Reflections
            </h2>
            <p className="text-xs text-stone-300">
              Seal words to your future self. Unlock them later for deep mindset comparison & growth insights.
            </p>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center bg-stone-800/80 p-1 rounded-xl w-fit text-xs font-semibold border border-stone-700">
          <button
            onClick={() => setActiveTab('sealed')}
            className={`px-4 py-1.5 rounded-lg flex items-center gap-1.5 transition-all ${
              activeTab === 'sealed'
                ? 'bg-amber-500 text-stone-950 font-bold shadow-xs'
                : 'text-stone-300 hover:text-white'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Sealed ({sealedEntries.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('unlocked')}
            className={`px-4 py-1.5 rounded-lg flex items-center gap-1.5 transition-all ${
              activeTab === 'unlocked'
                ? 'bg-amber-500 text-stone-950 font-bold shadow-xs'
                : 'text-stone-300 hover:text-white'
            }`}
          >
            <Unlock className="w-3.5 h-3.5" />
            <span>Unlocked ({unlockedEntries.length})</span>
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      {activeTab === 'sealed' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {sealedEntries.length > 0 ? (
            sealedEntries.map((entry) => {
              const daysLeft = calculateDaysRemaining(entry.timeCapsule?.unlockDate || '');
              const isUnlocking = unlockingId === entry.id;

              return (
                <div
                  key={entry.id}
                  className="bg-white rounded-2xl border border-amber-200/90 p-5 shadow-xs space-y-4 relative overflow-hidden"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-amber-800 bg-amber-100/70 px-2.5 py-0.5 rounded-full border border-amber-200">
                      Sealed on {new Date(entry.createdAt).toLocaleDateString()}
                    </span>

                    <div className="flex items-center gap-1 text-xs font-bold font-mono text-amber-900">
                      <Clock className="w-3.5 h-3.5 text-amber-600" />
                      <span>{daysLeft} days remaining</span>
                    </div>
                  </div>

                  <div>
                    <h3 className="font-serif-display font-bold text-base text-stone-900">
                      {entry.title}
                    </h3>
                    {entry.timeCapsule?.sealNote && (
                      <p className="text-xs text-stone-600 italic mt-1 bg-stone-50 p-2.5 rounded-lg border border-stone-100">
                        Intention: "{entry.timeCapsule.sealNote}"
                      </p>
                    )}
                  </div>

                  {/* Hidden Content Preview */}
                  <div className="p-4 rounded-xl bg-amber-50/50 border border-amber-100 text-center space-y-2">
                    <Lock className="w-6 h-6 text-amber-600 mx-auto" />
                    <p className="text-xs text-amber-900 font-medium">
                      Reflection content is locked and securely stored.
                    </p>
                    <p className="text-[11px] text-stone-500">
                      Scheduled unlock date: {new Date(entry.timeCapsule?.unlockDate || '').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                    </p>
                  </div>

                  {/* Unlock Now / Simulate Button */}
                  <button
                    type="button"
                    onClick={() => handleUnlockCeremony(entry)}
                    disabled={isUnlocking}
                    className="w-full py-2.5 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white text-xs font-bold rounded-xl shadow-xs flex items-center justify-center gap-2 transition-all active:scale-98"
                  >
                    {isUnlocking ? (
                      <>
                        <Sparkles className="w-4 h-4 animate-spin text-amber-200" />
                        <span>Performing Gemini Mindset Comparison...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 text-amber-200" />
                        <span>Unlock Ceremony & Compare Mindset</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })
          ) : (
            <div className="col-span-2 py-12 text-center bg-white rounded-2xl border border-stone-200/80 p-8 space-y-3">
              <Hourglass className="w-10 h-10 text-amber-500 mx-auto opacity-70" />
              <h3 className="font-serif-display font-bold text-stone-800 text-base">
                No Sealed Time Capsules Yet
              </h3>
              <p className="text-xs text-stone-500 max-w-md mx-auto">
                When creating a written or voice reflection, toggle "Time-Capsule Reflection" to seal your words for the future.
              </p>
            </div>
          )}
        </div>
      ) : (
        /* Unlocked Capsules & Mindset Comparison View */
        <div className="space-y-6">
          {unlockedEntries.length > 0 ? (
            unlockedEntries.map((entry) => {
              const comp = entry.timeCapsule?.retrospectiveComparison;
              return (
                <article
                  key={entry.id}
                  className="bg-white rounded-2xl border border-stone-200 p-6 shadow-xs space-y-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-100">
                    <div>
                      <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full border border-emerald-200">
                        Unlocked Time Capsule
                      </span>
                      <h3 className="font-serif-display font-bold text-lg text-stone-900 mt-1">
                        {entry.title}
                      </h3>
                    </div>
                    <span className="text-xs text-stone-400">
                      Sealed: {new Date(entry.createdAt).toLocaleDateString()} • Unlocked: {new Date(entry.timeCapsule?.unlockedAt || '').toLocaleDateString()}
                    </span>
                  </div>

                  {/* Original Past Words */}
                  <div className="p-4 rounded-xl bg-stone-50 border border-stone-200/80 space-y-1">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-stone-400">
                      What you wrote in the past:
                    </span>
                    <p className="text-xs text-stone-800 italic leading-relaxed whitespace-pre-line">
                      "{entry.content}"
                    </p>
                  </div>

                  {/* Gemini Retrospective Comparison Breakdown */}
                  {comp && (
                    <div className="space-y-4 pt-2">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        
                        <div className="p-4 rounded-xl bg-purple-50/70 border border-purple-200/80 space-y-1.5">
                          <span className="text-[10px] uppercase font-bold tracking-wider text-purple-900">
                            Where your mindset was then
                          </span>
                          <p className="text-xs text-purple-950 leading-relaxed">
                            {comp.pastMindsetState}
                          </p>
                        </div>

                        <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200/80 space-y-1.5">
                          <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-900">
                            Growth & Equanimity Observed
                          </span>
                          <p className="text-xs text-emerald-950 leading-relaxed">
                            {comp.growthObserved}
                          </p>
                        </div>

                      </div>

                      {/* Gemini Mindful Reflection Letter */}
                      <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200 space-y-1.5">
                        <div className="flex items-center gap-1.5 font-bold text-xs text-amber-900">
                          <Sparkles className="w-4 h-4 text-amber-600" />
                          <span>Gemini Temporal Reflection:</span>
                        </div>
                        <p className="text-xs text-amber-950 leading-relaxed font-serif-display">
                          "{comp.geminiReflection}"
                        </p>
                      </div>

                      {/* Retrospective Questions */}
                      {comp.reflectiveQuestions && comp.reflectiveQuestions.length > 0 && (
                        <div className="space-y-2 bg-stone-50 p-4 rounded-xl border border-stone-100">
                          <h4 className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
                            <HelpCircle className="w-4 h-4 text-teal-600" />
                            <span>Questions for your Present Self:</span>
                          </h4>
                          <ul className="space-y-1.5 text-xs text-stone-700">
                            {comp.reflectiveQuestions.map((q, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <span className="w-1.5 h-1.5 rounded-full bg-teal-500 mt-1.5 shrink-0" />
                                <span>{q}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}

                  {onSelectEntry && (
                    <button
                      type="button"
                      onClick={() => onSelectEntry(entry)}
                      className="text-xs font-bold text-teal-700 hover:text-teal-900 flex items-center gap-1"
                    >
                      <span>View in Reflection Feed</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </article>
              );
            })
          ) : (
            <div className="py-12 text-center bg-white rounded-2xl border border-stone-200/80 p-8 space-y-2">
              <Unlock className="w-10 h-10 text-stone-400 mx-auto" />
              <h3 className="font-serif-display font-bold text-stone-800 text-base">
                No Unlocked Time Capsules Yet
              </h3>
              <p className="text-xs text-stone-500">
                Unlock a sealed time capsule to reveal your temporal growth synthesis.
              </p>
            </div>
          )}
        </div>
      )}

    </div>
  );
};
