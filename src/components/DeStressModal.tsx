import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  Wind, 
  Sparkles, 
  BrainCircuit, 
  Eye, 
  CheckCircle2, 
  ArrowRight, 
  Play, 
  Pause, 
  RotateCcw,
  Heart,
  Volume2
} from 'lucide-react';
import { JournalEntry } from '../types';
import { generateDeStressReframe } from '../services/geminiService';

interface DeStressModalProps {
  isOpen: boolean;
  onClose: () => void;
  entry: JournalEntry | null;
  onComplete: (updatedEntry: JournalEntry) => void;
  playChime?: () => void;
}

export const DeStressModal: React.FC<DeStressModalProps> = ({
  isOpen,
  onClose,
  entry,
  onComplete,
  playChime,
}) => {
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);

  // Breathing state (4-7-8 method)
  const [breathPhase, setBreathPhase] = useState<'Inhale' | 'Hold' | 'Exhale' | 'Ready'>('Ready');
  const [breathCount, setBreathCount] = useState(4);
  const [cyclesCompleted, setCyclesCompleted] = useState(0);
  const [isBreathingActive, setIsBreathingActive] = useState(false);
  const breathIntervalRef = useRef<any>(null);

  // Step 2: Reframe state
  const [reframeData, setReframeData] = useState<{
    coreWorry: string;
    cognitiveDistortion: string;
    socraticReframePrompt: string;
    suggestedEmpoweringThoughts: string[];
  } | null>(null);
  const [userReframeInput, setUserReframeInput] = useState('');
  const [isLoadingReframe, setIsLoadingReframe] = useState(false);

  // Step 3: Grounding checklist
  const [groundingChecks, setGroundingChecks] = useState<boolean[]>([false, false, false, false, false]);

  // Load tailored reframe on open
  useEffect(() => {
    if (isOpen && entry) {
      setIsLoadingReframe(true);
      generateDeStressReframe(entry)
        .then((data) => {
          setReframeData(data);
          if (data.suggestedEmpoweringThoughts?.[0]) {
            setUserReframeInput(data.suggestedEmpoweringThoughts[0]);
          }
        })
        .catch((err) => console.error('Error fetching reframe:', err))
        .finally(() => setIsLoadingReframe(false));
    }
  }, [isOpen, entry]);

  // 4-7-8 Breathing Loop
  useEffect(() => {
    if (!isBreathingActive) {
      if (breathIntervalRef.current) clearInterval(breathIntervalRef.current);
      setBreathPhase('Ready');
      return;
    }

    let phase: 'Inhale' | 'Hold' | 'Exhale' = 'Inhale';
    let counter = 4;
    setBreathPhase('Inhale');
    setBreathCount(4);

    breathIntervalRef.current = setInterval(() => {
      counter -= 1;
      setBreathCount(counter);

      if (counter <= 0) {
        if (phase === 'Inhale') {
          phase = 'Hold';
          counter = 7;
          setBreathPhase('Hold');
          setBreathCount(7);
        } else if (phase === 'Hold') {
          phase = 'Exhale';
          counter = 8;
          setBreathPhase('Exhale');
          setBreathCount(8);
        } else if (phase === 'Exhale') {
          phase = 'Inhale';
          counter = 4;
          setBreathPhase('Inhale');
          setBreathCount(4);
          setCyclesCompleted((c) => c + 1);
        }
      }
    }, 1000);

    return () => {
      if (breathIntervalRef.current) clearInterval(breathIntervalRef.current);
    };
  }, [isBreathingActive]);

  if (!isOpen || !entry) return null;

  const toggleGrounding = (index: number) => {
    const next = [...groundingChecks];
    next[index] = !next[index];
    setGroundingChecks(next);
  };

  const handleFinish = () => {
    if (playChime) playChime();

    const updated: JournalEntry = {
      ...entry,
      deStressCompleted: true,
      cognitiveReframedNotes: (userReframeInput || '').trim() || 'Anchor in the present moment.',
      updatedAt: new Date().toISOString(),
    };

    onComplete(updated);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/70 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl border border-stone-200 shadow-2xl max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        
        {/* Top Header */}
        <div className="p-5 sm:p-6 border-b border-stone-100 flex items-center justify-between bg-gradient-to-r from-teal-900 to-stone-900 text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-500/20 border border-teal-400/40 flex items-center justify-center text-teal-300">
              <Wind className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h2 className="font-serif-display text-lg sm:text-xl font-bold">
                Guided 3-Step De-Stress Intervention
              </h2>
              <p className="text-xs text-stone-300">
                Somatic regulation & cognitive reframing tailored for "{entry.title}"
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-stone-400 hover:text-white hover:bg-stone-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Indicator Tabs */}
        <div className="grid grid-cols-3 border-b border-stone-200 bg-stone-50 text-xs font-semibold text-stone-600">
          <button
            onClick={() => setCurrentStep(1)}
            className={`py-3 px-2 flex items-center justify-center gap-1.5 transition-all border-b-2 ${
              currentStep === 1
                ? 'border-teal-600 text-teal-900 bg-teal-50/50 font-bold'
                : 'border-transparent hover:text-stone-900'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-teal-100 text-teal-800 flex items-center justify-center text-[10px] font-mono">1</span>
            <span className="hidden sm:inline">4-7-8 Breathing</span>
            <span className="sm:hidden">Breathe</span>
          </button>

          <button
            onClick={() => setCurrentStep(2)}
            className={`py-3 px-2 flex items-center justify-center gap-1.5 transition-all border-b-2 ${
              currentStep === 2
                ? 'border-teal-600 text-teal-900 bg-teal-50/50 font-bold'
                : 'border-transparent hover:text-stone-900'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-teal-100 text-teal-800 flex items-center justify-center text-[10px] font-mono">2</span>
            <span className="hidden sm:inline">Cognitive Reframe</span>
            <span className="sm:hidden">Reframe</span>
          </button>

          <button
            onClick={() => setCurrentStep(3)}
            className={`py-3 px-2 flex items-center justify-center gap-1.5 transition-all border-b-2 ${
              currentStep === 3
                ? 'border-teal-600 text-teal-900 bg-teal-50/50 font-bold'
                : 'border-transparent hover:text-stone-900'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-teal-100 text-teal-800 flex items-center justify-center text-[10px] font-mono">3</span>
            <span className="hidden sm:inline">5-4-3-2-1 Grounding</span>
            <span className="sm:hidden">Ground</span>
          </button>
        </div>

        {/* Step Body */}
        <div className="p-6 overflow-y-auto flex-1">
          
          {/* STEP 1: 4-7-8 BREATHING */}
          {currentStep === 1 && (
            <div className="flex flex-col items-center justify-center space-y-6 text-center py-4">
              
              <div>
                <h3 className="font-serif-display text-lg font-bold text-stone-900">
                  4-7-8 Parasympathetic Reset
                </h3>
                <p className="text-xs text-stone-500 max-w-sm mx-auto mt-1">
                  Inhale quietly through your nose for 4s, hold your breath gently for 7s, then exhale completely through your mouth for 8s.
                </p>
              </div>

              {/* Pulsating Breathing Sphere */}
              <div className="relative w-56 h-56 flex items-center justify-center">
                {/* Outer Ripple */}
                <div
                  className={`absolute inset-0 rounded-full transition-all duration-1000 ${
                    breathPhase === 'Inhale'
                      ? 'scale-110 bg-teal-100/60'
                      : breathPhase === 'Hold'
                      ? 'scale-110 bg-amber-100/60'
                      : breathPhase === 'Exhale'
                      ? 'scale-90 bg-emerald-100/40'
                      : 'scale-95 bg-stone-100'
                  }`}
                />

                {/* Inner Core */}
                <div
                  className={`w-40 h-40 rounded-full flex flex-col items-center justify-center text-white shadow-xl transition-all duration-1000 transform ${
                    breathPhase === 'Inhale'
                      ? 'scale-110 bg-teal-600'
                      : breathPhase === 'Hold'
                      ? 'scale-105 bg-amber-600'
                      : breathPhase === 'Exhale'
                      ? 'scale-90 bg-emerald-700'
                      : 'scale-95 bg-stone-800'
                  }`}
                >
                  <span className="text-xs uppercase tracking-widest font-bold opacity-90">
                    {breathPhase}
                  </span>
                  <span className="font-mono text-3xl font-bold mt-1">
                    {isBreathingActive ? breathCount : '—'}
                  </span>
                </div>
              </div>

              {/* Breathing Controls */}
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsBreathingActive(!isBreathingActive)}
                  className={`px-6 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 shadow-md transition-all ${
                    isBreathingActive
                      ? 'bg-amber-600 hover:bg-amber-700 text-white'
                      : 'bg-teal-600 hover:bg-teal-700 text-white'
                  }`}
                >
                  {isBreathingActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  <span>{isBreathingActive ? 'Pause Breathing' : 'Begin 4-7-8 Breath Cycle'}</span>
                </button>
              </div>

              <div className="text-xs text-stone-400 font-medium">
                Cycles Completed: <strong className="text-stone-800">{cyclesCompleted}</strong> / 4 recommended
              </div>
            </div>
          )}

          {/* STEP 2: COGNITIVE REFRAME */}
          {currentStep === 2 && (
            <div className="space-y-5">
              <div>
                <h3 className="font-serif-display text-lg font-bold text-stone-900">
                  Socratic Cognitive Reframing
                </h3>
                <p className="text-xs text-stone-500 mt-1">
                  Examine your assumption with gentle inquiry and anchor a balanced, compassionate thought.
                </p>
              </div>

              {isLoadingReframe ? (
                <div className="text-center py-10 space-y-2">
                  <Sparkles className="w-7 h-7 text-teal-600 mx-auto animate-spin" />
                  <p className="text-xs text-stone-500">Formulating custom Socratic inquiry...</p>
                </div>
              ) : reframeData ? (
                <div className="space-y-4">
                  {/* Identified Distortion */}
                  <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200/80 space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-900">
                      Identified Cognitive Pattern
                    </span>
                    <p className="text-xs font-bold text-amber-950">
                      {reframeData.cognitiveDistortion}
                    </p>
                    <p className="text-xs text-amber-900/90 leading-relaxed">
                      Worry identified: "{reframeData.coreWorry}"
                    </p>
                  </div>

                  {/* Socratic Inquiry Prompt */}
                  <div className="p-4 rounded-xl bg-stone-900 text-white space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-teal-300">
                      Socratic Reframing Question
                    </span>
                    <p className="font-serif-display text-sm leading-relaxed text-stone-100 italic">
                      "{reframeData.socraticReframePrompt}"
                    </p>
                  </div>

                  {/* Suggested Empowering Thoughts */}
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-stone-700">
                      Select or craft your empowering anchor thought:
                    </label>
                    <div className="space-y-1.5">
                      {reframeData.suggestedEmpoweringThoughts?.map((thought, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setUserReframeInput(thought)}
                          className={`w-full text-left p-2.5 rounded-xl border text-xs leading-relaxed transition-all ${
                            userReframeInput === thought
                              ? 'bg-teal-50 border-teal-400 text-teal-950 font-semibold'
                              : 'bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100'
                          }`}
                        >
                          "{thought}"
                        </button>
                      ))}
                    </div>

                    {/* Custom Input */}
                    <input
                      type="text"
                      placeholder="Or write your own grounding truth..."
                      value={userReframeInput}
                      onChange={(e) => setUserReframeInput(e.target.value)}
                      className="w-full mt-2 px-3.5 py-2 rounded-xl bg-stone-50 border border-stone-300 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                    />
                  </div>
                </div>
              ) : null}
            </div>
          )}

          {/* STEP 3: 5-4-3-2-1 GROUNDING */}
          {currentStep === 3 && (
            <div className="space-y-5">
              <div>
                <h3 className="font-serif-display text-lg font-bold text-stone-900">
                  5-4-3-2-1 Somatic Sensory Grounding
                </h3>
                <p className="text-xs text-stone-500 mt-1">
                  Anchor your awareness in the immediate physical environment to quiet fight-or-flight arousal.
                </p>
              </div>

              <div className="space-y-2.5">
                {[
                  { count: 5, label: 'Look around: Name 5 distinct objects you can see.' },
                  { count: 4, label: 'Feel: Touch 4 physical textures (fabric, desk, cool air).' },
                  { count: 3, label: 'Listen: Notice 3 subtle sounds in your surroundings.' },
                  { count: 2, label: 'Smell: Detect 2 scents in the room or on your skin.' },
                  { count: 1, label: 'Appreciate: Acknowledge 1 thing you respect about yourself today.' },
                ].map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => toggleGrounding(idx)}
                    className={`w-full p-3 rounded-xl border text-left flex items-center justify-between text-xs transition-all ${
                      groundingChecks[idx]
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-950 font-semibold'
                        : 'bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs font-mono ${
                        groundingChecks[idx] ? 'bg-emerald-600 text-white' : 'bg-stone-200 text-stone-700'
                      }`}>
                        {item.count}
                      </span>
                      <span>{item.label}</span>
                    </div>

                    <CheckCircle2 className={`w-4 h-4 ${groundingChecks[idx] ? 'text-emerald-600' : 'text-stone-300'}`} />
                  </button>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* Footer Navigation */}
        <div className="p-4 border-t border-stone-200 bg-stone-50 flex items-center justify-between">
          {currentStep > 1 ? (
            <button
              type="button"
              onClick={() => setCurrentStep((s) => (s - 1) as any)}
              className="px-4 py-2 bg-stone-200 hover:bg-stone-300 text-stone-800 text-xs font-bold rounded-xl transition-colors"
            >
              Back
            </button>
          ) : (
            <div />
          )}

          {currentStep < 3 ? (
            <button
              type="button"
              onClick={() => setCurrentStep((s) => (s + 1) as any)}
              className="px-5 py-2 bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-xs transition-colors"
            >
              <span>Next Step</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              id="btn-complete-destress"
              type="button"
              onClick={handleFinish}
              className="px-6 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-md transition-all active:scale-95"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Complete De-Stress & Anchor Reframe</span>
            </button>
          )}
        </div>

      </div>
    </div>
  );
};
