import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  Compass, 
  Sparkles, 
  Search, 
  Filter, 
  Heart, 
  Mic, 
  Hourglass, 
  Calendar, 
  Plus, 
  AlertCircle,
  Volume2,
  ChevronDown
} from 'lucide-react';
import { JournalEntry, MoodCategory, PersonaMode, UserProfile, WeeklyReflectionSummary, GoalPlan } from './types';
import { 
  getStoredEntries, 
  saveStoredEntries, 
  getStoredUserProfile, 
  saveStoredUserProfile, 
  getStoredWeeklySummary, 
  saveStoredWeeklySummary,
  getStoredGoals,
  saveStoredGoals,
  resetToSampleData
} from './services/storageService';
import { 
  subscribeToAuth, 
  saveEntryToCloud, 
  deleteEntryFromCloud, 
  loadEntriesFromCloud,
  saveUserProfileToCloud,
  saveWeeklySummaryToCloud,
  loadWeeklySummaryFromCloud,
  saveGoalPlanToCloud,
  loadGoalPlansFromCloud,
  deleteGoalPlanFromCloud
} from './services/firebase';

import { Header } from './components/Header';
import { JournalEditor } from './components/JournalEditor';
import { EntryCard } from './components/EntryCard';
import { EmotionTimeline } from './components/EmotionTimeline';
import { MindMapView } from './components/MindMapView';
import { TimeCapsuleView } from './components/TimeCapsuleView';
import { GoalArchitectView } from './components/GoalArchitectView';
import { WeeklyReflectionModal } from './components/WeeklyReflectionModal';
import { EchoesModal } from './components/EchoesModal';
import { DeStressModal } from './components/DeStressModal';
import { SecurityThreatModal } from './components/SecurityThreatModal';
import { AuthModal } from './components/AuthModal';

export function App() {
  // State
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [user, setUser] = useState<UserProfile>(getStoredUserProfile());
  const [currentPersona, setCurrentPersona] = useState<PersonaMode>(user.preferredPersona || 'socratic');
  const [weeklySummary, setWeeklySummary] = useState<WeeklyReflectionSummary | null>(getStoredWeeklySummary());
  
  // Auth State
  const [isFirebaseAuthenticated, setIsFirebaseAuthenticated] = useState(false);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const [activeView, setActiveView] = useState<'feed' | 'timeline' | 'mindmap' | 'capsules' | 'goals'>('feed');
  const [audioMuted, setAudioMuted] = useState(false);

  // Goal Architect State
  const [goals, setGoals] = useState<GoalPlan[]>([]);
  const [activeGoalId, setActiveGoalId] = useState<string | null>(null);
  const [isGeneratingGoal, setIsGeneratingGoal] = useState(false);
  const [isGeneratingGoalImage, setIsGeneratingGoalImage] = useState(false);

  // Search & Filter state for reflection feed
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMood, setFilterMood] = useState<string>('all');
  const [filterType, setFilterType] = useState<'all' | 'voice' | 'favorites' | 'capsules'>('all');

  // Modals
  const [isWeeklyModalOpen, setIsWeeklyModalOpen] = useState(false);
  const [isEchoesModalOpen, setIsEchoesModalOpen] = useState(false);
  const [activeEchoEntry, setActiveEchoEntry] = useState<JournalEntry | null>(null);

  const [isDeStressModalOpen, setIsDeStressModalOpen] = useState(false);
  const [activeDeStressEntry, setActiveDeStressEntry] = useState<JournalEntry | null>(null);

  const [isSecurityModalOpen, setIsSecurityModalOpen] = useState(false);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = subscribeToAuth(async (fbUser) => {
      if (fbUser) {
        setIsFirebaseAuthenticated(true);
        setIsAnonymous(fbUser.isAnonymous);

        const updatedProfile: UserProfile = {
          uid: fbUser.uid,
          displayName: fbUser.displayName || (fbUser.isAnonymous ? 'Guest Journaler' : 'Mindful Journaler'),
          email: fbUser.email || '',
          avatarUrl: fbUser.photoURL || undefined,
          preferredPersona: user.preferredPersona || 'socratic',
          streakDays: user.streakDays || 1,
          totalEntries: user.totalEntries || 0,
          joinedDate: user.joinedDate || new Date().toISOString(),
        };

        setUser(updatedProfile);
        saveStoredUserProfile(updatedProfile);
        saveUserProfileToCloud(updatedProfile).catch(console.error);

        // Load cloud entries from Firestore
        try {
          const cloudEntries = await loadEntriesFromCloud(fbUser.uid);
          if (cloudEntries && cloudEntries.length > 0) {
            setEntries(cloudEntries);
            saveStoredEntries(cloudEntries, fbUser.uid);
          } else {
            // Initial sync: persist existing local entries to Firestore so user doesn't start blank
            const local = getStoredEntries(fbUser.uid);
            if (local && local.length > 0) {
              setEntries(local);
              local.forEach(e => saveEntryToCloud(fbUser.uid, e).catch(console.error));
            }
          }

          // Load cloud weekly summary
          const cloudSummary = await loadWeeklySummaryFromCloud(fbUser.uid);
          if (cloudSummary) {
            setWeeklySummary(cloudSummary);
            saveStoredWeeklySummary(cloudSummary, fbUser.uid);
          }

          // Load cloud goals from Firestore
          const cloudGoals = await loadGoalPlansFromCloud(fbUser.uid);
          if (cloudGoals && cloudGoals.length > 0) {
            setGoals(cloudGoals);
            setActiveGoalId(cloudGoals[0].id);
            saveStoredGoals(cloudGoals, fbUser.uid);
          } else {
            const localGoals = getStoredGoals(fbUser.uid);
            if (localGoals && localGoals.length > 0) {
              setGoals(localGoals);
              setActiveGoalId(localGoals[0].id);
              localGoals.forEach(g => saveGoalPlanToCloud(fbUser.uid, g).catch(console.error));
            }
          }
        } catch (err) {
          console.warn('Could not sync Firestore data:', err);
        }
      } else {
        setIsFirebaseAuthenticated(false);
        setIsAnonymous(false);
        const localUser = getStoredUserProfile();
        setUser(localUser);
        const localEntries = getStoredEntries(localUser.uid);
        setEntries(localEntries);
        const localGoals = getStoredGoals(localUser.uid);
        setGoals(localGoals);
        if (localGoals.length > 0) {
          setActiveGoalId(localGoals[0].id);
        }
      }
    });

    return () => unsubscribe();
  }, []);

  // Initial load if auth listener hasn't fired yet
  useEffect(() => {
    if (entries.length === 0) {
      const loaded = getStoredEntries(user.uid);
      setEntries(loaded);
    }
    if (goals.length === 0) {
      const loadedGoals = getStoredGoals(user.uid);
      setGoals(loadedGoals);
      if (loadedGoals.length > 0) {
        setActiveGoalId(loadedGoals[0].id);
      }
    }
  }, [user.uid]);

  // Web Audio Synthesized Tibetan Singing Bowl / Chime for peaceful mindfulness feedback
  const playMindfulChime = useCallback(() => {
    if (audioMuted) return;
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();

      // Master gain
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.15, ctx.currentTime);
      masterGain.connect(ctx.destination);

      // Fundamental tone + overtones (Tibetan singing bowl harmonics: 432Hz, 864Hz, 1296Hz)
      const frequencies = [432, 864, 1296];
      frequencies.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime);

        const decay = 2.5 - i * 0.5;
        gain.gain.setValueAtTime(0.3 / (i + 1), ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + decay);

        osc.connect(gain);
        gain.connect(masterGain);

        osc.start();
        osc.stop(ctx.currentTime + decay);
      });
    } catch (e) {
      console.warn('Audio chime error:', e);
    }
  }, [audioMuted]);

  // Handlers
  const handleSaveEntry = (newEntry: JournalEntry) => {
    const updatedEntries = [newEntry, ...entries];
    setEntries(updatedEntries);
    saveStoredEntries(updatedEntries, user.uid);

    if (isFirebaseAuthenticated && user.uid) {
      saveEntryToCloud(user.uid, newEntry).catch(console.error);
    }

    // Update streak
    const updatedUser = {
      ...user,
      streakDays: (user.streakDays || 1) + 1,
      totalEntries: (user.totalEntries || 0) + 1,
    };
    setUser(updatedUser);
    saveStoredUserProfile(updatedUser);
    if (isFirebaseAuthenticated && user.uid) {
      saveUserProfileToCloud(updatedUser).catch(console.error);
    }
  };

  const handleUpdateEntry = (updated: JournalEntry) => {
    const updatedEntries = entries.map((e) => (e.id === updated.id ? updated : e));
    setEntries(updatedEntries);
    saveStoredEntries(updatedEntries, user.uid);
    if (isFirebaseAuthenticated && user.uid) {
      saveEntryToCloud(user.uid, updated).catch(console.error);
    }
  };

  const handleDeleteEntry = (id: string) => {
    const updatedEntries = entries.filter((e) => e.id !== id);
    setEntries(updatedEntries);
    saveStoredEntries(updatedEntries, user.uid);
    if (isFirebaseAuthenticated && user.uid) {
      deleteEntryFromCloud(user.uid, id).catch(console.error);
    }
  };

  const handleToggleFavorite = (id: string) => {
    const updatedEntries = entries.map((e) =>
      e.id === id ? { ...e, favorite: !e.favorite } : e
    );
    setEntries(updatedEntries);
    saveStoredEntries(updatedEntries, user.uid);
    const target = updatedEntries.find(e => e.id === id);
    if (target && isFirebaseAuthenticated && user.uid) {
      saveEntryToCloud(user.uid, target).catch(console.error);
    }
  };

  const handleResetData = () => {
    if (window.confirm('Reset all reflections and goal plans to initial sample data?')) {
      resetToSampleData(user.uid);
      const resetEntries = getStoredEntries(user.uid);
      const resetGoals = getStoredGoals(user.uid);
      setEntries(resetEntries);
      setGoals(resetGoals);
      if (resetGoals.length > 0) {
        setActiveGoalId(resetGoals[0].id);
      }
      if (isFirebaseAuthenticated && user.uid) {
        resetEntries.forEach(e => saveEntryToCloud(user.uid, e).catch(console.error));
        resetGoals.forEach(g => saveGoalPlanToCloud(user.uid, g).catch(console.error));
      }
    }
  };

  // Goal Architect Handlers
  const handleCreateGoalPlan = async (goalData: {
    goal: string;
    duration: string;
    dailyCommitmentMinutes: number;
    pace: string;
    context: string;
  }) => {
    setIsGeneratingGoal(true);
    try {
      // 1. Call backend API for structured goal plan
      const response = await fetch('/api/generate-goal-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(goalData),
      });

      if (!response.ok) {
        throw new Error('Failed to generate goal plan');
      }

      const { plan } = await response.json();
      const goalId = `goal-${Date.now()}`;

      // 2. Generate initial vision board images
      const initialVisionImages: { id: string; title: string; prompt: string; imageUrl: string }[] = [];
      const promptsToGen = (plan.visionPrompts && Array.isArray(plan.visionPrompts))
        ? plan.visionPrompts.slice(0, 2)
        : [{ id: 'v1', title: 'Vision Horizon', prompt: `Inspirational cinematic artwork representing ${plan.title || goalData.goal}` }];

      for (const vp of promptsToGen) {
        try {
          const imgRes = await fetch('/api/generate-goal-image', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              prompt: vp.prompt,
              title: vp.title || plan.title,
            }),
          });
          if (imgRes.ok) {
            const imgData = await imgRes.json();
            if (imgData.imageUrl) {
              initialVisionImages.push({
                id: `img-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
                title: vp.title || plan.title,
                prompt: vp.prompt,
                imageUrl: imgData.imageUrl,
              });
            }
          }
        } catch (imgErr) {
          console.warn('Image generation warning:', imgErr);
        }
      }

      const newGoalPlan: GoalPlan = {
        id: goalId,
        userId: user.uid,
        goalInput: goalData.goal,
        title: plan.title || 'Personal Goal Masterplan',
        category: plan.category || 'Personal Growth',
        targetDuration: goalData.duration,
        dailyCommitmentMinutes: goalData.dailyCommitmentMinutes,
        pace: goalData.pace,
        visionManifesto: plan.visionManifesto || 'Aligning daily execution with highest purpose.',
        timetable: plan.timetable || [],
        milestones: plan.milestones || [],
        dailyChecklist: plan.dailyChecklist || [],
        visionImages: initialVisionImages,
        mindfulAnchors: plan.mindfulAnchors || [],
        progressPercent: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const updatedGoals = [newGoalPlan, ...goals];
      setGoals(updatedGoals);
      setActiveGoalId(goalId);
      saveStoredGoals(updatedGoals, user.uid);

      if (isFirebaseAuthenticated && user.uid) {
        saveGoalPlanToCloud(user.uid, newGoalPlan).catch(console.error);
      }

      playMindfulChime();
    } catch (err) {
      console.error('Error in handleCreateGoalPlan:', err);
      alert('Failed to generate goal plan. Please check your network and try again.');
    } finally {
      setIsGeneratingGoal(false);
    }
  };

  const handleUpdateGoalPlan = (updatedGoal: GoalPlan) => {
    const updatedGoals = goals.map((g) => (g.id === updatedGoal.id ? updatedGoal : g));
    setGoals(updatedGoals);
    saveStoredGoals(updatedGoals, user.uid);
    if (isFirebaseAuthenticated && user.uid) {
      saveGoalPlanToCloud(user.uid, updatedGoal).catch(console.error);
    }
  };

  const handleDeleteGoalPlan = (goalId: string) => {
    const updatedGoals = goals.filter((g) => g.id !== goalId);
    setGoals(updatedGoals);
    if (activeGoalId === goalId) {
      setActiveGoalId(updatedGoals.length > 0 ? updatedGoals[0].id : null);
    }
    saveStoredGoals(updatedGoals, user.uid);
    if (isFirebaseAuthenticated && user.uid) {
      deleteGoalPlanFromCloud(user.uid, goalId).catch(console.error);
    }
  };

  const handleGenerateGoalVisionImage = async (goalId: string, prompt: string, title: string) => {
    const targetGoal = goals.find((g) => g.id === goalId);
    if (!targetGoal) return;

    setIsGeneratingGoalImage(true);
    try {
      const response = await fetch('/api/generate-goal-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          title: title || targetGoal.title,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to generate vision image');
      }

      const data = await response.json();
      if (data.imageUrl) {
        const newImage = {
          id: `img-${Date.now()}`,
          title: title || 'Vision Board Artwork',
          prompt,
          imageUrl: data.imageUrl,
        };

        const updatedGoal: GoalPlan = {
          ...targetGoal,
          visionImages: [...targetGoal.visionImages, newImage],
          updatedAt: new Date().toISOString(),
        };

        handleUpdateGoalPlan(updatedGoal);
        playMindfulChime();
      }
    } catch (err) {
      console.error('Error generating vision image:', err);
      alert('Could not generate image. Please try again.');
    } finally {
      setIsGeneratingGoalImage(false);
    }
  };

  const handleTriggerDeStress = (entry: JournalEntry) => {
    setActiveDeStressEntry(entry);
    setIsDeStressModalOpen(true);
  };

  const handleViewEchoes = (entry: JournalEntry) => {
    setActiveEchoEntry(entry);
    setIsEchoesModalOpen(true);
  };

  const handleSaveWeeklySummary = (summary: WeeklyReflectionSummary) => {
    setWeeklySummary(summary);
    saveStoredWeeklySummary(summary, user.uid);
    if (isFirebaseAuthenticated && user.uid) {
      saveWeeklySummaryToCloud(user.uid, summary).catch(console.error);
    }
  };

  // Filtered entries for reflection feed
  const filteredFeedEntries = useMemo(() => {
    return entries.filter((entry) => {
      // Search query
      const matchesSearch =
        entry.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        entry.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
        entry.analysis?.summary?.toLowerCase().includes(searchQuery.toLowerCase());

      // Mood filter
      const matchesMood =
        filterMood === 'all' || entry.analysis?.primaryMood === filterMood;

      // Type filter
      let matchesType = true;
      if (filterType === 'voice') matchesType = !!entry.isVoiceNote;
      if (filterType === 'favorites') matchesType = !!entry.favorite;
      if (filterType === 'capsules') matchesType = !!entry.timeCapsule;

      return matchesSearch && matchesMood && matchesType;
    });
  }, [entries, searchQuery, filterMood, filterType]);

  return (
    <div className="min-h-screen bg-stone-100 text-stone-900 flex flex-col font-sans selection:bg-teal-200 selection:text-teal-900">
      
      {/* Header */}
      <Header
        user={user}
        currentPersona={currentPersona}
        onSelectPersona={(p) => {
          setCurrentPersona(p);
          const updatedUser = { ...user, preferredPersona: p };
          setUser(updatedUser);
          saveStoredUserProfile(updatedUser);
          if (isFirebaseAuthenticated && user.uid) {
            saveUserProfileToCloud(updatedUser).catch(console.error);
          }
        }}
        activeView={activeView}
        onSelectView={setActiveView}
        onOpenWeeklySummary={() => setIsWeeklyModalOpen(true)}
        onOpenSecurity={() => setIsSecurityModalOpen(true)}
        onOpenAuth={() => setIsAuthModalOpen(true)}
        isFirebaseAuthenticated={isFirebaseAuthenticated}
        isAnonymous={isAnonymous}
        onResetData={handleResetData}
        audioMuted={audioMuted}
        onToggleAudio={() => setAudioMuted(!audioMuted)}
      />

      {/* Main Content Viewport */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        
        {/* VIEW 1: REFLECTIONS FEED & EDITOR */}
        {activeView === 'feed' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            
            {/* Left Column: Journal Entry Creator & Active Coach Panel (5 cols) */}
            <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
              
              {/* Journal Editor */}
              <JournalEditor
                currentPersona={currentPersona}
                onSaveEntry={handleSaveEntry}
                userId={user.uid}
                onTriggerDeStress={handleTriggerDeStress}
                playChime={playMindfulChime}
              />

              {/* Mindful Daily Anchor Card */}
              <div className="p-4 rounded-2xl bg-white border border-stone-200/80 shadow-xs space-y-2 text-xs">
                <div className="flex items-center gap-2 text-stone-700 font-bold">
                  <Sparkles className="w-4 h-4 text-teal-600" />
                  <span>Socratic Intention for Today</span>
                </div>
                <p className="text-stone-600 leading-relaxed italic font-serif-display">
                  "Notice what you are resisting. Whatever you bring gentle awareness to loses its power to overwhelm you."
                </p>
                <div className="flex items-center justify-between text-[11px] text-stone-400 pt-1 border-t border-stone-100">
                  <span>{entries.length} reflections stored</span>
                  <span className="text-teal-700 font-semibold font-mono">UID: {user.uid}</span>
                </div>
              </div>

            </div>

            {/* Right Column: Search, Filters & Timeline Feed (7 cols) */}
            <div className="lg:col-span-7 space-y-5">
              
              {/* Search & Filter Bar */}
              <div className="bg-white rounded-2xl border border-stone-200/80 p-4 shadow-xs space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  
                  {/* Search input */}
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="search-reflections"
                      type="text"
                      placeholder="Search thoughts, emotions, topics..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 rounded-xl bg-stone-50 border border-stone-200 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                    />
                  </div>

                  {/* Filter by Type */}
                  <div className="flex items-center bg-stone-100 p-1 rounded-xl gap-1 text-xs shrink-0 font-medium">
                    <button
                      onClick={() => setFilterType('all')}
                      className={`px-2.5 py-1 rounded-lg transition-all ${
                        filterType === 'all' ? 'bg-white text-stone-900 shadow-xs font-bold' : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      All
                    </button>
                    <button
                      onClick={() => setFilterType('voice')}
                      className={`px-2.5 py-1 rounded-lg flex items-center gap-1 transition-all ${
                        filterType === 'voice' ? 'bg-white text-teal-900 shadow-xs font-bold' : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      <Mic className="w-3 h-3 text-teal-600" />
                      <span>Voice</span>
                    </button>
                    <button
                      onClick={() => setFilterType('favorites')}
                      className={`px-2.5 py-1 rounded-lg flex items-center gap-1 transition-all ${
                        filterType === 'favorites' ? 'bg-white text-rose-900 shadow-xs font-bold' : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      <Heart className="w-3 h-3 text-rose-600" />
                      <span>Saved</span>
                    </button>
                    <button
                      onClick={() => setFilterType('capsules')}
                      className={`px-2.5 py-1 rounded-lg flex items-center gap-1 transition-all ${
                        filterType === 'capsules' ? 'bg-white text-amber-900 shadow-xs font-bold' : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      <Hourglass className="w-3 h-3 text-amber-600" />
                      <span>Capsules</span>
                    </button>
                  </div>

                </div>

                {/* Mood Quick Filter Chips */}
                <div className="flex items-center gap-1.5 overflow-x-auto pt-1">
                  <span className="text-[11px] font-semibold text-stone-400 uppercase tracking-wider mr-1 shrink-0">
                    Mood:
                  </span>
                  {['all', 'Calm', 'Reflective', 'Joyful', 'Grateful', 'Stressed', 'Anxious', 'Overwhelmed', 'Focused'].map((m) => (
                    <button
                      key={m}
                      onClick={() => setFilterMood(m)}
                      className={`px-2.5 py-0.5 rounded-full text-xs whitespace-nowrap transition-all ${
                        filterMood === m
                          ? 'bg-stone-900 text-white font-bold shadow-2xs'
                          : 'bg-stone-100 hover:bg-stone-200 text-stone-600'
                      }`}
                    >
                      {m === 'all' ? 'All Moods' : m}
                    </button>
                  ))}
                </div>
              </div>

              {/* Reflection Entry Cards Feed */}
              <div className="space-y-5">
                {filteredFeedEntries.length > 0 ? (
                  filteredFeedEntries.map((entry) => (
                    <EntryCard
                      key={entry.id}
                      entry={entry}
                      onDelete={handleDeleteEntry}
                      onToggleFavorite={handleToggleFavorite}
                      onUpdateEntry={handleUpdateEntry}
                      onTriggerDeStress={handleTriggerDeStress}
                      onViewEchoes={handleViewEchoes}
                      onUnlockCapsule={(c) => {
                        setActiveView('capsules');
                      }}
                    />
                  ))
                ) : (
                  <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center space-y-3">
                    <Compass className="w-10 h-10 text-stone-400 mx-auto" />
                    <h3 className="font-serif-display font-bold text-stone-800 text-base">
                      No Reflections Found
                    </h3>
                    <p className="text-xs text-stone-500 max-w-sm mx-auto">
                      Try clearing your search query or filter chips, or write your next thought in the reflection box on the left.
                    </p>
                  </div>
                )}
              </div>

            </div>

          </div>
        )}

        {/* VIEW 2: EMOTION TIMELINE & MOOD CHART */}
        {activeView === 'timeline' && (
          <EmotionTimeline
            entries={entries}
            onSelectEntry={(entry) => {
              setActiveView('feed');
              setSearchQuery(entry.title);
            }}
          />
        )}

        {/* VIEW 3: MIND MAPPING & ENTITY TOPOLOGY */}
        {activeView === 'mindmap' && (
          <MindMapView
            entries={entries}
            onSelectEntry={(entry) => {
              setActiveView('feed');
              setSearchQuery(entry.title);
            }}
          />
        )}

        {/* VIEW 4: TIME CAPSULES */}
        {activeView === 'capsules' && (
          <TimeCapsuleView
            entries={entries}
            onUpdateEntry={handleUpdateEntry}
            onSelectEntry={(entry) => {
              setActiveView('feed');
              setSearchQuery(entry.title);
            }}
          />
        )}

        {/* VIEW 5: GOAL ARCHITECT, TIMETABLE & VISION BOARD */}
        {activeView === 'goals' && (
          <GoalArchitectView
            goals={goals}
            activeGoalId={activeGoalId}
            onSelectGoal={(id) => setActiveGoalId(id)}
            onCreateGoal={handleCreateGoalPlan}
            onUpdateGoal={handleUpdateGoalPlan}
            onDeleteGoal={handleDeleteGoalPlan}
            onGenerateVisionImage={handleGenerateGoalVisionImage}
            isGenerating={isGeneratingGoal}
            isGeneratingImage={isGeneratingGoalImage}
          />
        )}

      </main>

      {/* MODAL 1: Weekly 7-Day Reflection Synthesis */}
      <WeeklyReflectionModal
        isOpen={isWeeklyModalOpen}
        onClose={() => setIsWeeklyModalOpen(false)}
        entries={entries}
        currentSummary={weeklySummary}
        onSaveSummary={handleSaveWeeklySummary}
      />

      {/* MODAL 2: Echoes of the Past (Contextual Retrieval) */}
      <EchoesModal
        isOpen={isEchoesModalOpen}
        onClose={() => {
          setIsEchoesModalOpen(false);
          setActiveEchoEntry(null);
        }}
        currentEntry={activeEchoEntry}
        allEntries={entries}
        onSelectHistoricalEntry={(e) => {
          setActiveView('feed');
          setSearchQuery(e.title);
        }}
      />

      {/* MODAL 3: Guided 3-Step De-Stress Intervention */}
      <DeStressModal
        isOpen={isDeStressModalOpen}
        onClose={() => {
          setIsDeStressModalOpen(false);
          setActiveDeStressEntry(null);
        }}
        entry={activeDeStressEntry}
        onComplete={handleUpdateEntry}
        playChime={playMindfulChime}
      />

      {/* MODAL 4: Agentic Threat Model & Security Matrix */}
      <SecurityThreatModal
        isOpen={isSecurityModalOpen}
        onClose={() => setIsSecurityModalOpen(false)}
        userId={user.uid}
      />

      {/* MODAL 5: Firebase Authentication & Cloud Sync */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        user={user}
        isFirebaseAuthenticated={isFirebaseAuthenticated}
        isAnonymous={isAnonymous}
        onAuthSuccess={(authedUser) => {
          setUser(authedUser);
        }}
        entriesCount={entries.length}
      />

    </div>
  );
}
export default App;
