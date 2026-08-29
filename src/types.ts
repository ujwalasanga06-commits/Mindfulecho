export type PersonaMode = 'socratic' | 'compassionate' | 'stoic' | 'growth';

export type MoodCategory = 
  | 'Joyful'
  | 'Calm'
  | 'Grateful'
  | 'Focused'
  | 'Hopeful'
  | 'Reflective'
  | 'Stressed'
  | 'Anxious'
  | 'Overwhelmed'
  | 'Melancholic'
  | 'Frustrated'
  | 'Tired';

export interface EmotionDimension {
  name: string;
  score: number; // 0 to 100
}

export type LifeCategory = 
  | 'Career' 
  | 'Health' 
  | 'Family & Relationships' 
  | 'Personal Growth' 
  | 'Mind & Emotions' 
  | 'Creativity' 
  | 'Finances' 
  | 'Finance'
  | 'Environment';

export interface MindMapTag {
  category: LifeCategory;
  tag: string;
  weight?: number; // 1 to 5
  sentiment?: 'positive' | 'neutral' | 'negative';
}

export interface EmotionAnalysis {
  primaryMood: MoodCategory;
  secondaryMood?: string;
  sentimentScore: number; // -1.0 to 1.0
  stressLevel: number; // 0 to 100
  energyLevel: number; // 0 to 100
  dominantEmotions: EmotionDimension[];
  summary: string;
  socraticQuestions: string[];
  cognitiveDistortionsDetected?: string[];
  suggestedAction?: string;
  visualArtPrompt?: string;
  visualThemeColors?: {
    primary: string;
    secondary: string;
    accent: string;
    style: string;
  };
  mindMapTags: MindMapTag[];
}

export interface SocraticMessage {
  id: string;
  sender: 'user' | 'gemini';
  text: string;
  timestamp: string;
}

export interface TimeCapsuleConfig {
  isLocked: boolean;
  unlockDate: string; // ISO string
  createdAt: string;
  sealNote?: string;
  isUnlocked: boolean;
  unlockedAt?: string;
  retrospectiveComparison?: {
    pastMindsetState: string;
    growthObserved: string;
    geminiReflection: string;
    reflectiveQuestions: string[];
  };
}

export interface JournalEntry {
  id: string;
  userId: string;
  title: string;
  content: string;
  createdAt: string; // ISO string
  updatedAt: string;
  isVoiceNote?: boolean;
  audioDurationSeconds?: number;
  audioBase64?: string;
  personaUsed: PersonaMode;
  analysis: EmotionAnalysis;
  socraticDialogue?: SocraticMessage[];
  echoReferenceIds?: string[]; // IDs of past entries this is echoed with
  timeCapsule?: TimeCapsuleConfig;
  deStressCompleted?: boolean;
  cognitiveReframedNotes?: string;
  favorite?: boolean;
}

export interface WeeklyReflectionSummary {
  id: string;
  userId: string;
  weekStartDate: string;
  weekEndDate: string;
  entriesCount: number;
  averageStress: number;
  averageSentiment: number;
  dominantMoods: { mood: string; count: number }[];
  weeklyNarrative: string;
  stressTriggers: string[];
  recurringThemes: string[];
  breakthroughMoments: string[];
  mindfulAdvice: string;
  mindfulMantra: string;
  createdAt: string;
}

export interface MindMapNode {
  id: string;
  label: string;
  category: string;
  count: number;
  sentimentScore: number; // -1 to 1
  recentEntries: { id: string; title: string; date: string }[];
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  avatarUrl?: string;
  preferredPersona: PersonaMode;
  streakDays: number;
  totalEntries: number;
  joinedDate: string;
}

export interface TimeTableBlock {
  id: string;
  timeSlot: string; // e.g., "07:00 - 07:45"
  period: 'Morning' | 'Midday' | 'Afternoon' | 'Evening' | 'Night';
  activity: string;
  category: 'focus' | 'habit' | 'exercise' | 'learning' | 'rest' | 'review';
  durationMinutes: number;
  guidance: string;
  energyLevelReq: 'High' | 'Medium' | 'Gentle';
  completed?: boolean;
}

export interface GoalMilestone {
  id: string;
  phaseNumber: number;
  title: string;
  timeframe: string; // e.g. "Week 1-2: Foundations"
  keyDeliverable: string;
  actionItems: { id: string; text: string; done: boolean }[];
  isCompleted: boolean;
}

export interface GoalVisionImage {
  id: string;
  title: string;
  prompt: string;
  imageUrl?: string;
  aspectRatio?: string;
  generatedAt?: string;
  isGenerating?: boolean;
}

export interface GoalPlan {
  id: string;
  userId: string;
  goalInput: string;
  title: string;
  category: LifeCategory;
  targetDuration: string; // e.g. "30_days", "12_weeks", "3_months"
  dailyCommitmentMinutes: number;
  pace: 'steady' | 'intensive' | 'balanced' | 'mindful' | 'gentle' | string;
  visionManifesto: string;
  timetable: TimeTableBlock[];
  milestones: GoalMilestone[];
  dailyChecklist: { id: string; label: string; completed: boolean }[];
  visionImages: GoalVisionImage[];
  mindfulAnchors: string[];
  progressPercent: number;
  createdAt: string;
  updatedAt: string;
}

