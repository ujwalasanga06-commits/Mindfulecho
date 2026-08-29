import React from 'react';
import { 
  Sparkles, 
  ShieldCheck, 
  CalendarDays, 
  BrainCircuit, 
  Flame, 
  RotateCcw,
  Volume2,
  VolumeX,
  Compass,
  Activity,
  Hourglass,
  LogIn,
  User as UserIcon,
  Cloud,
  Target
} from 'lucide-react';
import { PersonaMode, UserProfile } from '../types';

interface HeaderProps {
  user: UserProfile;
  currentPersona: PersonaMode;
  onSelectPersona: (persona: PersonaMode) => void;
  activeView: 'feed' | 'timeline' | 'mindmap' | 'capsules' | 'goals';
  onSelectView: (view: 'feed' | 'timeline' | 'mindmap' | 'capsules' | 'goals') => void;
  onOpenWeeklySummary: () => void;
  onOpenSecurity: () => void;
  onOpenAuth: () => void;
  isFirebaseAuthenticated: boolean;
  isAnonymous: boolean;
  onResetData: () => void;
  audioMuted: boolean;
  onToggleAudio: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  user,
  currentPersona,
  onSelectPersona,
  activeView,
  onSelectView,
  onOpenWeeklySummary,
  onOpenSecurity,
  onOpenAuth,
  isFirebaseAuthenticated,
  isAnonymous,
  onResetData,
  audioMuted,
  onToggleAudio,
}) => {
  const personas: { id: PersonaMode; name: string; label: string; icon: string }[] = [
    { id: 'socratic', name: 'Socratic Coach', label: 'Probing Questions', icon: '🦉' },
    { id: 'compassionate', name: 'Compassionate', label: 'Warmth & Validation', icon: '🌿' },
    { id: 'stoic', name: 'Stoic Mentor', label: 'Dichotomy of Control', icon: '🏛️' },
    { id: 'growth', name: 'Growth Partner', label: 'Action & Feedback', icon: '⚡' },
  ];

  return (
    <header className="sticky top-0 z-30 bg-stone-50/90 backdrop-blur-md border-b border-stone-200/80 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-18 py-3">
          
          {/* Brand Logo & Tagline */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-teal-600 via-emerald-500 to-amber-400 p-0.5 shadow-sm flex items-center justify-center">
              <div className="w-full h-full bg-stone-900 rounded-[10px] flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-teal-300" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-serif-display font-bold text-xl tracking-tight text-stone-900">
                  MindfulEcho
                </span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-teal-100 text-teal-800 border border-teal-200">
                  Gemini 3.6 Flash
                </span>
              </div>
              <p className="text-xs text-stone-500 hidden sm:block">
                AI Mindful Journal, Socratic Thought Partner & Emotion Tracker
              </p>
            </div>
          </div>

          {/* Navigation Views */}
          <nav className="flex items-center bg-stone-200/70 p-1 rounded-xl gap-1 text-xs font-medium">
            <button
              id="nav-journal-feed"
              onClick={() => onSelectView('feed')}
              className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all ${
                activeView === 'feed'
                  ? 'bg-white text-stone-900 shadow-xs font-semibold'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100/50'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Reflections</span>
            </button>

            <button
              id="nav-emotion-timeline"
              onClick={() => onSelectView('timeline')}
              className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all ${
                activeView === 'timeline'
                  ? 'bg-white text-stone-900 shadow-xs font-semibold'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100/50'
              }`}
            >
              <Activity className="w-3.5 h-3.5 text-teal-600" />
              <span>Mood Chart</span>
            </button>

            <button
              id="nav-mind-map"
              onClick={() => onSelectView('mindmap')}
              className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all ${
                activeView === 'mindmap'
                  ? 'bg-white text-stone-900 shadow-xs font-semibold'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100/50'
              }`}
            >
              <BrainCircuit className="w-3.5 h-3.5 text-indigo-600" />
              <span>Mind Map</span>
            </button>

            <button
              id="nav-time-capsules"
              onClick={() => onSelectView('capsules')}
              className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all ${
                activeView === 'capsules'
                  ? 'bg-white text-stone-900 shadow-xs font-semibold'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100/50'
              }`}
            >
              <Hourglass className="w-3.5 h-3.5 text-amber-600" />
              <span>Time Capsules</span>
            </button>

            <button
              id="nav-goal-architect"
              onClick={() => onSelectView('goals')}
              className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all ${
                activeView === 'goals'
                  ? 'bg-white text-stone-900 shadow-xs font-semibold'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100/50'
              }`}
            >
              <Target className="w-3.5 h-3.5 text-rose-600" />
              <span>Goal Architect</span>
            </button>
          </nav>

          {/* Action Tools & Status */}
          <div className="flex items-center gap-2 sm:gap-3">
            
            {/* 7-Day Weekly Synthesis Button */}
            <button
              id="btn-weekly-summary"
              onClick={onOpenWeeklySummary}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-teal-50 hover:bg-teal-100/80 text-teal-800 border border-teal-200 rounded-lg text-xs font-semibold shadow-xs transition-colors"
              title="Generate 7-Day Weekly Synthesis"
            >
              <CalendarDays className="w-3.5 h-3.5 text-teal-600" />
              <span className="hidden md:inline">Weekly Synthesis</span>
            </button>

            {/* Streak Counter */}
            <div 
              className="flex items-center gap-1 px-2.5 py-1.5 bg-amber-50 border border-amber-200 rounded-lg text-amber-900 text-xs font-bold shadow-xs"
              title={`${user.streakDays} Day Mindful Streak`}
            >
              <Flame className="w-3.5 h-3.5 text-amber-600 fill-amber-500 animate-pulse" />
              <span>{user.streakDays}d</span>
            </div>

            {/* Sound Toggle */}
            <button
              id="btn-toggle-audio"
              onClick={onToggleAudio}
              className="p-2 text-stone-500 hover:text-stone-800 hover:bg-stone-200/60 rounded-lg transition-colors"
              title={audioMuted ? 'Unmute Mindful Bells' : 'Mute Mindful Bells'}
            >
              {audioMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-teal-600" />}
            </button>

            {/* Security Rules & Isolation Badge */}
            <button
              id="btn-open-security"
              onClick={onOpenSecurity}
              className="flex items-center gap-1 px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-medium shadow-xs transition-colors"
              title="Firestore Security Rules & User Isolation Status"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span className="hidden lg:inline">UID Isolated</span>
            </button>

            {/* Sign In / Account Profile Button */}
            {isFirebaseAuthenticated && !isAnonymous ? (
              <button
                id="btn-open-auth-profile"
                onClick={onOpenAuth}
                className="flex items-center gap-2 px-2.5 py-1.5 bg-stone-900 hover:bg-stone-800 text-white rounded-lg text-xs font-medium shadow-xs transition-colors"
                title={`Signed in as ${user.displayName || user.email}`}
              >
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.displayName}
                    className="w-4 h-4 rounded-full"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-4 h-4 rounded-full bg-teal-400 text-stone-900 font-bold text-[9px] flex items-center justify-center">
                    {user.displayName ? user.displayName.charAt(0).toUpperCase() : 'U'}
                  </div>
                )}
                <span className="hidden sm:inline max-w-[90px] truncate">{user.displayName?.split(' ')[0] || 'Account'}</span>
                <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              </button>
            ) : (
              <button
                id="btn-open-auth-signin"
                onClick={onOpenAuth}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-all hover:scale-102"
                title="Sign in with Google or Guest Account"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>
            )}

            {/* Reset Sample Data */}
            <button
              id="btn-reset-sample-data"
              onClick={onResetData}
              className="p-2 text-stone-400 hover:text-stone-700 hover:bg-stone-200/60 rounded-lg transition-colors"
              title="Restore Initial Sample Reflections"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

          </div>

        </div>

        {/* Subheader: Active Socratic Coach Persona Selection Bar */}
        <div className="py-2.5 border-t border-stone-200/60 flex items-center justify-between text-xs overflow-x-auto">
          <div className="flex items-center gap-2 text-stone-500 shrink-0 font-medium">
            <span className="text-stone-400">Coach Persona:</span>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto py-0.5">
            {personas.map((p) => {
              const isSelected = currentPersona === p.id;
              return (
                <button
                  key={p.id}
                  id={`persona-select-${p.id}`}
                  onClick={() => onSelectPersona(p.id)}
                  className={`px-2.5 py-1 rounded-full flex items-center gap-1.5 text-xs whitespace-nowrap transition-all ${
                    isSelected
                      ? 'bg-stone-900 text-white font-medium shadow-xs scale-102'
                      : 'bg-stone-100 hover:bg-stone-200/70 text-stone-700'
                  }`}
                >
                  <span>{p.icon}</span>
                  <span className="font-medium">{p.name}</span>
                  <span className={`text-[10px] hidden sm:inline ${isSelected ? 'text-teal-300' : 'text-stone-400'}`}>
                    • {p.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

      </div>
    </header>
  );
};
