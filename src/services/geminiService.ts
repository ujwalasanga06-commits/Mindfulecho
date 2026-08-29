import { EmotionAnalysis, JournalEntry, PersonaMode, WeeklyReflectionSummary } from '../types';

export async function analyzeJournalEntry(
  title: string,
  text: string,
  persona: PersonaMode = 'socratic'
): Promise<EmotionAnalysis> {
  const response = await fetch('/api/analyze-entry', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, text, persona }),
  });

  if (!response.ok) {
    throw new Error(`Analysis failed with status ${response.status}`);
  }

  const data = await response.json();
  return data.analysis;
}

export async function analyzeVoiceRecording(
  audioBase64: string,
  mimeType: string,
  persona: PersonaMode = 'socratic'
): Promise<{ transcript: string; title: string; analysis: EmotionAnalysis }> {
  const response = await fetch('/api/analyze-voice', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ audioBase64, mimeType, persona }),
  });

  if (!response.ok) {
    throw new Error(`Voice analysis failed with status ${response.status}`);
  }

  return await response.json();
}

export async function generateWeeklySummary(
  entries: JournalEntry[]
): Promise<WeeklyReflectionSummary> {
  const response = await fetch('/api/weekly-summary', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ entries }),
  });

  if (!response.ok) {
    throw new Error(`Weekly summary generation failed with status ${response.status}`);
  }

  const data = await response.json();
  return {
    ...data.summary,
    id: `summary-${Date.now()}`,
    userId: entries[0]?.userId || 'usr_mindful_7729',
    weekStartDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    weekEndDate: new Date().toISOString(),
    entriesCount: entries.length,
    createdAt: new Date().toISOString(),
  };
}

export async function sendSocraticMessage(
  entry: JournalEntry,
  userMessage: string,
  dialogueHistory: { id: string; sender: 'user' | 'gemini'; text: string; timestamp: string }[],
  persona?: PersonaMode
): Promise<string> {
  const response = await fetch('/api/socratic-dialogue', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      entry,
      userMessage,
      dialogueHistory,
      persona: persona || entry.personaUsed,
    }),
  });

  if (!response.ok) {
    throw new Error(`Socratic dialogue failed with status ${response.status}`);
  }

  const data = await response.json();
  return data.reply;
}

export async function findEchoesOfPast(
  currentEntry: JournalEntry,
  pastEntries: JournalEntry[]
): Promise<{ matchedEntryId: string; similarityExplanation: string; pastWisdomApplied: string }[]> {
  const response = await fetch('/api/echoes-of-past', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      currentEntry,
      pastEntries: pastEntries.filter((e) => e.id !== currentEntry.id),
    }),
  });

  if (!response.ok) {
    throw new Error(`Echoes retrieval failed with status ${response.status}`);
  }

  const data = await response.json();
  return data.echoes || [];
}

export async function compareTimeCapsuleMindset(
  capsuleEntry: JournalEntry,
  currentMindsetSummary: string
): Promise<{
  pastMindsetState: string;
  growthObserved: string;
  geminiReflection: string;
  reflectiveQuestions: string[];
}> {
  const response = await fetch('/api/time-capsule-compare', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      capsuleEntry,
      currentMindsetSummary,
    }),
  });

  if (!response.ok) {
    throw new Error(`Time capsule comparison failed with status ${response.status}`);
  }

  const data = await response.json();
  return data.comparison;
}

export async function generateCognitiveReframe(
  stressfulThought: string,
  entryContext: string
): Promise<{
  distortionType: string;
  gentleValidation: string;
  reframedPerspectives: string[];
  somaticGroundingAnchor: string;
}> {
  const response = await fetch('/api/cognitive-reframe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ stressfulThought, entryContext }),
  });

  if (!response.ok) {
    throw new Error(`Cognitive reframe failed with status ${response.status}`);
  }

  const data = await response.json();
  return data.reframe;
}

export async function generateDeStressReframe(
  entry: JournalEntry
): Promise<{
  coreWorry: string;
  cognitiveDistortion: string;
  socraticReframePrompt: string;
  suggestedEmpoweringThoughts: string[];
}> {
  const response = await fetch('/api/cognitive-reframe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      stressfulThought: entry.content,
      entryContext: entry.title,
    }),
  });

  if (!response.ok) {
    // Fallback if network or server error
    return {
      coreWorry: entry.title,
      cognitiveDistortion: 'Catastrophizing / Over-generalization',
      socraticReframePrompt: 'What would you say to a dear friend experiencing this exact dilemma right now?',
      suggestedEmpoweringThoughts: [
        'I have navigated uncertain situations before and found clarity.',
        'My worth is not defined by perfection or controlling every outcome.',
        'This feeling is temporary and I can take one steady breath at a time.',
      ],
    };
  }

  const data = await response.json();
  const reframe = data.reframe;
  return {
    coreWorry: entry.title,
    cognitiveDistortion: reframe.distortionType || 'Cognitive Friction',
    socraticReframePrompt: reframe.gentleValidation || 'How might you view this with self-compassion?',
    suggestedEmpoweringThoughts: reframe.reframedPerspectives || [
      'I can pause and respond rather than react.',
      'This is a moment of challenge, not a permanent state.',
    ],
  };
}
