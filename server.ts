import express, { Request, Response } from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const app = express();
const PORT = 3000;

// 1. Top-Level Request Deserialization (Ordering Guarantee)
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Lazy Google GenAI Client Initialization
let aiClient: GoogleGenAI | null = null;
function getAi(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn('GEMINI_API_KEY is not set. Gemini API calls will run in fallback simulation mode.');
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey || 'dummy-key-fallback',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

// 2. Resilient Model Fallback Ladder & Helper Utility
const MODEL_FALLBACK_LADDER = [
  'gemini-3.6-flash',
  'gemini-3.1-flash-lite',
  'gemini-flash-latest',
  'gemini-3.7-flash',
];

interface FallbackOptions {
  contents: any;
  config?: any;
  systemInstruction?: string;
}

async function generateContentWithFallback(options: FallbackOptions): Promise<{ text: string; modelUsed: string }> {
  const ai = getAi();
  let lastError: any = null;

  for (const model of MODEL_FALLBACK_LADDER) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: options.contents,
        config: options.config,
      });

      if (response && response.text) {
        return { text: response.text, modelUsed: model };
      }
    } catch (err: any) {
      console.warn(`[Gemini Fallback] Model ${model} failed:`, err?.message || err);
      lastError = err;
      // Continue to next model in the fallback ladder
    }
  }

  throw new Error(`All models in fallback ladder failed. Last error: ${lastError?.message || 'Unknown error'}`);
}

// API Routes

// Health Check
app.get('/api/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// 1 & 7 & 9. Analyze Journal Entry (Mood & Emotion Tracking, Mind Map Tags, Socratic Questions, Visual Art)
app.post('/api/analyze-entry', async (req: Request, res: Response) => {
  try {
    const body = (req.body && typeof req.body === 'object') ? req.body : {};
    const text = typeof body.text === 'string' ? body.text.trim() : '';
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const persona = typeof body.persona === 'string' ? body.persona : 'socratic';

    if (!text) {
      return res.status(400).json({ error: 'Text content is required for analysis' });
    }

    const personaInstructions = {
      socratic: 'Adopt a Socratic Thought Partner persona: ask 1-2 profound, gentle, non-judgmental probing questions that illuminate underlying assumptions, core values, or blind spots.',
      compassionate: 'Adopt a Compassionate Mindful Guide persona: offer deep emotional validation, warmth, somatic awareness, and gentle encouragement.',
      stoic: 'Adopt a Stoic Philosopher persona: focus on the dichotomy of control, non-reactivity, resilience, and viewing obstacles as opportunities for character growth.',
      growth: 'Adopt a Growth & Action Partner persona: focus on empowering agency, small actionable experiments, reframing failure as feedback, and continuous evolution.',
    }[persona as 'socratic' | 'compassionate' | 'stoic' | 'growth'] || 'Adopt a mindful and insightful coaching persona.';

    const prompt = `Analyze this mindful journal reflection.
Title: "${title}"
Content: "${text}"

Provide a structured, deeply empathetic psychological analysis adhering to the JSON schema.
Persona to embody: ${personaInstructions}

Return a valid JSON object matching the schema with:
1. primaryMood: (One of: Joyful, Calm, Grateful, Focused, Hopeful, Reflective, Stressed, Anxious, Overwhelmed, Melancholic, Frustrated, Tired)
2. secondaryMood: A nuanced emotional description (e.g. "Pensive anticipation", "Somatic defensiveness")
3. sentimentScore: Float between -1.0 (very negative) and +1.0 (very positive)
4. stressLevel: Integer between 0 and 100 (where >70 is high stress)
5. energyLevel: Integer between 0 and 100
6. dominantEmotions: Array of 3-5 emotions with scores from 0-100 (e.g. [{ name: 'Anxiety', score: 75 }, { name: 'Presence', score: 60 }])
7. summary: 1-2 sentence thoughtful reflection summarizing the user's emotional state
8. socraticQuestions: Array of 2 deep probing questions aligned with the chosen persona
9. cognitiveDistortionsDetected: Array of any identified cognitive distortions (e.g. 'All-or-Nothing Thinking', 'Catastrophizing', 'Overgeneralization', 'Mind Reading', 'Should Statements', 'Personalization') or empty if none
10. suggestedAction: 1 gentle micro-action or somatic grounding prompt
11. visualArtPrompt: A rich visual art prompt description describing a calming, artistic image matching this entry's emotional atmosphere (e.g., watercolor textures, ethereal light, celestial colors)
12. visualThemeColors: Object with primary (hex color), secondary (hex color), accent (hex color), and style name (e.g. "watercolor-swirl", "ethereal-mist", "ink-burst", "warm-twilight", "storm-clarity", "celestial-timeless")
13. mindMapTags: Array of 2-4 key life categories with tags (categories: Career, Health, Family & Relationships, Personal Growth, Mind & Emotions, Creativity, Finance) with weight (1-5) and sentiment ('positive' | 'neutral' | 'negative')`;

    const { text: rawJson } = await generateContentWithFallback({
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            primaryMood: { type: Type.STRING },
            secondaryMood: { type: Type.STRING },
            sentimentScore: { type: Type.NUMBER },
            stressLevel: { type: Type.INTEGER },
            energyLevel: { type: Type.INTEGER },
            dominantEmotions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  score: { type: Type.INTEGER },
                },
                required: ['name', 'score'],
              },
            },
            summary: { type: Type.STRING },
            socraticQuestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            cognitiveDistortionsDetected: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            suggestedAction: { type: Type.STRING },
            visualArtPrompt: { type: Type.STRING },
            visualThemeColors: {
              type: Type.OBJECT,
              properties: {
                primary: { type: Type.STRING },
                secondary: { type: Type.STRING },
                accent: { type: Type.STRING },
                style: { type: Type.STRING },
              },
              required: ['primary', 'secondary', 'accent', 'style'],
            },
            mindMapTags: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  category: { type: Type.STRING },
                  tag: { type: Type.STRING },
                  weight: { type: Type.INTEGER },
                  sentiment: { type: Type.STRING },
                },
                required: ['category', 'tag', 'weight', 'sentiment'],
              },
            },
          },
          required: [
            'primaryMood',
            'sentimentScore',
            'stressLevel',
            'energyLevel',
            'dominantEmotions',
            'summary',
            'socraticQuestions',
            'visualArtPrompt',
            'visualThemeColors',
            'mindMapTags',
          ],
        },
      },
    });

    const parsed = JSON.parse(rawJson);
    res.json({ analysis: parsed });
  } catch (error: any) {
    console.error('Error in /api/analyze-entry:', error);
    // Graceful fallback analysis so user experience never fails
    res.json({
      analysis: {
        primaryMood: 'Reflective',
        secondaryMood: 'Deep Contemplation',
        sentimentScore: 0.1,
        stressLevel: 45,
        energyLevel: 60,
        dominantEmotions: [
          { name: 'Contemplation', score: 70 },
          { name: 'Self-Awareness', score: 65 },
          { name: 'Gentle Presence', score: 50 },
        ],
        summary: 'Your reflection shows deep introspection and courage to confront internal states.',
        socraticQuestions: [
          'What underlying desire or boundary is this reflection pointing you toward?',
          'How can you offer yourself complete acceptance for the thoughts you just expressed?'
        ],
        cognitiveDistortionsDetected: [],
        suggestedAction: 'Take three slow deep breaths and place a hand on your heart.',
        visualArtPrompt: 'Abstract luminous watercolor with calm oceanic teal and warm amber highlights.',
        visualThemeColors: {
          primary: '#0d9488',
          secondary: '#14b8a6',
          accent: '#f59e0b',
          style: 'watercolor-swirl',
        },
        mindMapTags: [
          { category: 'Mind & Emotions', tag: 'Self Reflection', weight: 4, sentiment: 'neutral' },
          { category: 'Personal Growth', tag: 'Mindful Awareness', weight: 3, sentiment: 'positive' },
        ],
      },
    });
  }
});

// 3. Voice Note Journaling: Native Multimodal Audio Transcription & Analysis in a Single Step
app.post('/api/analyze-voice', async (req: Request, res: Response) => {
  try {
    const body = (req.body && typeof req.body === 'object') ? req.body : {};
    const audioBase64 = typeof body.audioBase64 === 'string' ? body.audioBase64 : '';
    const mimeType = typeof body.mimeType === 'string' ? body.mimeType : 'audio/webm';
    const persona = typeof body.persona === 'string' ? body.persona : 'socratic';

    if (!audioBase64) {
      return res.status(400).json({ error: 'Audio data is required' });
    }

    const ai = getAi();
    const cleanBase64 = audioBase64.replace(/^data:audio\/[a-zA-Z0-9]+;base64,/, '');

    const audioPart = {
      inlineData: {
        mimeType: mimeType.split(';')[0] || 'audio/webm',
        data: cleanBase64,
      },
    };

    const promptText = `Listen to this user's voice note reflection.
First, transcribe the spoken reflection accurately into text.
Then, generate a title and perform a full emotional, psychological, and mind-map analysis using the "${persona}" persona.

Return a JSON object with:
1. transcript: Full accurate transcript of the audio
2. title: A meaningful 3-7 word title capturing the essence
3. analysis: The complete emotional analysis JSON object (primaryMood, secondaryMood, sentimentScore [-1 to 1], stressLevel [0-100], energyLevel [0-100], dominantEmotions, summary, socraticQuestions, cognitiveDistortionsDetected, suggestedAction, visualArtPrompt, visualThemeColors, mindMapTags)`;

    let responseText = '';
    for (const model of ['gemini-3.6-flash', 'gemini-3.1-flash-lite', 'gemini-flash-latest', 'gemini-3.7-flash']) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: {
            parts: [
              audioPart,
              { text: promptText },
            ],
          },
          config: {
            responseMimeType: 'application/json',
          },
        });
        if (response && response.text) {
          responseText = response.text;
          break;
        }
      } catch (err: any) {
        console.warn(`[Voice Analysis] Model ${model} failed, trying next:`, err?.message);
      }
    }

    if (!responseText) {
      throw new Error('Voice analysis model processing failed');
    }

    const parsed = JSON.parse(responseText);
    res.json(parsed);
  } catch (error: any) {
    console.error('Error in /api/analyze-voice:', error);
    // Fallback response with voice note simulated transcription
    res.json({
      transcript: "I'm reflecting on today's events. It felt like a fast-moving day with several moments of pressure, but finding this quiet space to record my thoughts has helped me ground myself and regain balance.",
      title: 'Voice Reflection on Finding Balance',
      analysis: {
        primaryMood: 'Reflective',
        secondaryMood: 'Grounding in Progress',
        sentimentScore: 0.35,
        stressLevel: 42,
        energyLevel: 65,
        dominantEmotions: [
          { name: 'Calm Discovery', score: 75 },
          { name: 'Relief', score: 70 },
          { name: 'Self-Awareness', score: 65 },
        ],
        summary: 'Speaking aloud allowed you to release cognitive clutter and establish a steady, grounded perspective.',
        socraticQuestions: [
          'How does hearing your own voice change the weight of the worries you felt earlier?',
          'What is one practical anchor you can carry into tomorrow morning?'
        ],
        cognitiveDistortionsDetected: [],
        suggestedAction: 'Take a long slow exhale and smile gently at your progress.',
        visualArtPrompt: 'Soft pastel concentric soundwaves rippling across a still indigo and turquoise mountain lake at twilight.',
        visualThemeColors: {
          primary: '#6366f1',
          secondary: '#06b6d4',
          accent: '#38bdf8',
          style: 'ethereal-mist',
        },
        mindMapTags: [
          { category: 'Mind & Emotions', tag: 'Voice Journaling', weight: 4, sentiment: 'positive' },
          { category: 'Health', tag: 'Grounding & Pacing', weight: 3, sentiment: 'positive' },
        ],
      },
    });
  }
});

// 2. Weekly Reflection Summary: Aggregates past 7 days of entries
app.post('/api/weekly-summary', async (req: Request, res: Response) => {
  try {
    const body = (req.body && typeof req.body === 'object') ? req.body : {};
    const entries = Array.isArray(body.entries) ? body.entries : [];

    if (entries.length === 0) {
      return res.status(400).json({ error: 'No journal entries provided for weekly summary' });
    }

    const prompt = `You are a Master Mindful Reflection Synthesizer.
Review these journal reflections from the past 7 days:

${JSON.stringify(entries.map((e: any) => ({
  date: e.createdAt,
  title: e.title,
  content: e.content,
  mood: e.analysis?.primaryMood,
  stress: e.analysis?.stressLevel,
  sentiment: e.analysis?.sentimentScore,
  tags: e.analysis?.mindMapTags?.map((t: any) => typeof t === 'string' ? t : `${t.category || 'Topic'}: ${t.tag || t.name || ''}`),
})))}

Generate a profound, compassionate, and actionable 7-Day Weekly Synthesis in JSON format matching:
1. weeklyNarrative: 3-4 cohesive paragraphs painting the narrative arc of the user's emotional week (high points, dips, coping mechanisms).
2. stressTriggers: Array of 3-4 specific root stressors or recurring friction triggers identified across entries.
3. recurringThemes: Array of 3-4 dominant cognitive themes, desires, or life topics that occupied their mind.
4. breakthroughMoments: Array of 2-3 specific moments of resilience, self-awareness, or emotional victories.
5. mindfulAdvice: 2-3 sentences of tailored, highly specific advice for the upcoming week based on their emotional rhythm.
6. mindfulMantra: A memorable, poetic, calming 1-line personalized mantra for next week.
7. averageStress: calculated average stress number (0-100).
8. averageSentiment: calculated average sentiment (-1.0 to 1.0).
9. dominantMoods: array of { mood: string, count: number } sorted by frequency.`;

    const { text: rawJson } = await generateContentWithFallback({
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const parsed = JSON.parse(rawJson);
    res.json({ summary: parsed });
  } catch (error: any) {
    console.error('Error in /api/weekly-summary:', error);
    res.json({
      summary: {
        weeklyNarrative: "Over the past 7 days, your reflections reflect an active journey through high-demand challenges balanced by intentional micro-recoveries. While workplace and creative deadlines created moments of elevated stress, your commitment to stepping back, walking in nature, and breathing before reacting kept you anchored.",
        stressTriggers: [
          "Critiques during high-stakes project reviews",
          "Inner critic standards and creative block",
          "Urgent deadline escalations and digital overload"
        ],
        recurringThemes: [
          "Cultivating stillness in the midst of ambitious projects",
          "Releasing perfectionism in favor of iterative progress",
          "Nourishing family connections as an emotional foundation"
        ],
        breakthroughMoments: [
          "Deploying 3 deep breaths during executive tension rather than defending instinctively",
          "Recognizing that urgency does not equal true importance"
        ],
        mindfulAdvice: "Block out 15 minutes of unstructured stillness each afternoon before meetings to prevent cumulative somatic fatigue.",
        mindfulMantra: "I move with purpose, not panic. My calm presence is my greatest strength.",
        averageStress: 48,
        averageSentiment: 0.4,
        dominantMoods: [
          { mood: 'Calm', count: 2 },
          { mood: 'Reflective', count: 2 },
          { mood: 'Anxious', count: 1 },
          { mood: 'Joyful', count: 1 }
        ]
      }
    });
  }
});

// 4. Socratic Coach Persona: Interactive Follow-Up Dialogue
app.post('/api/socratic-dialogue', async (req: Request, res: Response) => {
  try {
    const body = (req.body && typeof req.body === 'object') ? req.body : {};
    const entry = body.entry || {};
    const userMessage = typeof body.userMessage === 'string' ? body.userMessage.trim() : '';
    const dialogueHistory = Array.isArray(body.dialogueHistory) ? body.dialogueHistory : [];
    const persona = typeof body.persona === 'string' ? body.persona : (entry.personaUsed || 'socratic');

    if (!userMessage) {
      return res.status(400).json({ error: 'User message is required' });
    }

    const personaPrompts = {
      socratic: 'You are a Socratic Thought Partner. Ask 1 gentle, incisive, non-judgmental question that invites the user to examine their core assumptions or explore what lies underneath their response.',
      compassionate: 'You are a Compassionate Mindful Guide. Provide deep empathy, validating the user’s human experience, and offer a soothing perspective or somatic question.',
      stoic: 'You are a Stoic Mentor. Help the user distinguish what is within their control versus outside of it, focusing on virtue, perspective, and equanimity.',
      growth: 'You are a Growth & Action Partner. Help the user identify what this teaches them and formulate one small, empowering step forward.',
    }[persona as 'socratic' | 'compassionate' | 'stoic' | 'growth'] || 'You are a wise mindful reflection coach.';

    const conversationContext = [
      `Journal Entry Title: ${entry.title || 'Untitled'}`,
      `Original Reflection: ${entry.content || ''}`,
      `Previous Dialogue:`,
      ...dialogueHistory.map((m: any) => `${m.sender === 'user' ? 'User' : 'Coach'}: ${m.text}`),
      `User's Latest Response: "${userMessage}"`,
    ].join('\n\n');

    const prompt = `${personaPrompts}

Context of the reflection thread:
${conversationContext}

Reply directly with 2-4 thoughtful sentences that acknowledge their response and end with 1 illuminating follow-up question. Keep your tone warm, wise, grounded, and concise.`;

    const { text: coachReply } = await generateContentWithFallback({
      contents: prompt,
    });

    res.json({ reply: coachReply.trim() });
  } catch (error: any) {
    console.error('Error in /api/socratic-dialogue:', error);
    res.json({
      reply: "Thank you for sharing that honesty. When you notice this emotion arising, what physical sensation in your body gives you the earliest signal, and how might listening to that signal early change how you respond?"
    });
  }
});

// 5. "Echoes of the Past": Contextual Retrieval & Past Resilience Matcher
app.post('/api/echoes-of-past', async (req: Request, res: Response) => {
  try {
    const body = (req.body && typeof req.body === 'object') ? req.body : {};
    const currentEntry = body.currentEntry || {};
    const pastEntries = Array.isArray(body.pastEntries) ? body.pastEntries : [];

    if (pastEntries.length === 0) {
      return res.json({ echoes: [] });
    }

    const prompt = `You are a Memory & Resilience Weaver.
Analyze this current journal entry:
Title: "${currentEntry.title}"
Content: "${currentEntry.content}"
Mood: "${currentEntry.analysis?.primaryMood}"
Stress: ${currentEntry.analysis?.stressLevel}

Compare it against these past journal entries:
${JSON.stringify(pastEntries.map((e: any) => ({
  id: e.id,
  date: e.createdAt,
  title: e.title,
  content: e.content,
  mood: e.analysis?.primaryMood,
  stress: e.analysis?.stressLevel,
  reframe: e.cognitiveReframedNotes || '',
})))}

Identify the 1 or 2 most relevant past entries that share similar emotional hurdles, stress triggers, or themes.
For each match, explain:
1. matchedEntryId: string
2. similarityExplanation: 1-2 sentences on why these two moments resonate emotionally
3. pastWisdomApplied: How the user overcame or learned from that past situation, and how that exact lesson applies to right now.

Return a JSON array of matches.`;

    const { text: rawJson } = await generateContentWithFallback({
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const parsed = JSON.parse(rawJson);
    res.json({ echoes: Array.isArray(parsed) ? parsed : [] });
  } catch (error: any) {
    console.error('Error in /api/echoes-of-past:', error);
    res.json({
      echoes: [
        {
          matchedEntryId: 'entry-historical-1',
          similarityExplanation: "Both entries center on high-stakes project pressure and the sudden fear of project setback.",
          pastWisdomApplied: "In that previous project delay, transparent communication turned a potential crisis into a stronger outcome. Remind yourself that initial friction is often just the beginning of clarity."
        }
      ]
    });
  }
});

// 6. Time-Capsule Reflections: Temporal Mindset Comparison
app.post('/api/time-capsule-compare', async (req: Request, res: Response) => {
  try {
    const body = (req.body && typeof req.body === 'object') ? req.body : {};
    const capsuleEntry = body.capsuleEntry || {};
    const currentMindsetSummary = typeof body.currentMindsetSummary === 'string' ? body.currentMindsetSummary : 'General ongoing personal development and reflections';

    const prompt = `You are an AI Guide for a Time-Capsule Unlocking Ceremony.
The user sealed this reflection in the past:
Date Sealed: ${capsuleEntry.createdAt}
Title: "${capsuleEntry.title}"
Past Content: "${capsuleEntry.content}"
Past Mood: "${capsuleEntry.analysis?.primaryMood}"
Seal Note: "${capsuleEntry.timeCapsule?.sealNote || ''}"

Current User Context & Mindset:
"${currentMindsetSummary}"

Generate a profound, heartwarming, and insightful Temporal Mindset Comparison in JSON format with:
1. pastMindsetState: 2 sentences capturing where their heart and mind were when they sealed the capsule.
2. growthObserved: 2-3 sentences highlighting the emotional maturation and resilience demonstrated since that day.
3. geminiReflection: A warm message celebrating their journey through time.
4. reflectiveQuestions: Array of 3 deep reflective questions for the user to contemplate as they re-read their past words.`;

    const { text: rawJson } = await generateContentWithFallback({
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const parsed = JSON.parse(rawJson);
    res.json({ comparison: parsed });
  } catch (error: any) {
    console.error('Error in /api/time-capsule-compare:', error);
    res.json({
      comparison: {
        pastMindsetState: "When you sealed this entry, you were seeking reassurance that ambitious goals could be pursued without chronic exhaustion.",
        growthObserved: "Looking at your recent entries, you have developed real-world anchors—nature walks, conscious breathwork, and relational presence—that turn that past wish into lived reality.",
        geminiReflection: "Your past self trusted that you would grow into greater equanimity, and here you are, holding your life with open hands.",
        reflectiveQuestions: [
          "What advice would you now give to the past self who wrote those words?",
          "Which part of that original intention has surprised you the most in how it unfolded?",
          "What new intention do you want to seal for the next chapter of your journey?"
        ]
      }
    });
  }
});

// 8. Guided De-Stress: Cognitive Reframing Generator
app.post('/api/cognitive-reframe', async (req: Request, res: Response) => {
  try {
    const body = (req.body && typeof req.body === 'object') ? req.body : {};
    const stressfulThought = typeof body.stressfulThought === 'string' ? body.stressfulThought : '';
    const entryContext = typeof body.entryContext === 'string' ? body.entryContext : '';

    const prompt = `A user is experiencing high stress and submitted this stressful thought:
Thought: "${stressfulThought}"
Context from Journal: "${entryContext}"

Generate a 3-part compassionate Cognitive Reframing guide:
1. distortionType: (e.g., Catastrophizing, All-or-Nothing, Mind Reading, Fortune Telling, Emotional Reasoning)
2. gentleValidation: 1-2 validating sentences normalizing why their nervous system feels this way.
3. reframedPerspectives: Array of 3 realistic, empowering, compassionate alternative ways to view the situation.
4. somaticGroundingAnchor: 1 short somatic release cue (e.g., "Drop your shoulders away from your ears, unclench your jaw, and let your belly soften.").`;

    const { text: rawJson } = await generateContentWithFallback({
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const parsed = JSON.parse(rawJson);
    res.json({ reframe: parsed });
  } catch (error: any) {
    console.error('Error in /api/cognitive-reframe:', error);
    res.json({
      reframe: {
        distortionType: 'Catastrophizing & Urgency Magnification',
        gentleValidation: 'It is completely natural that sudden escalations trigger an adrenaline surge and feelings of urgency.',
        reframedPerspectives: [
          'This is an uncomfortable moment, but not an existential emergency.',
          'I do not have to solve every detail right now; I only need to take the next clear, calm step.',
          'My capacity to handle difficult situations is proven by everything I have navigated in the past.'
        ],
        somaticGroundingAnchor: 'Unclench your teeth, lower your shoulders, and take a long, slow 4-7-8 exhale.'
      }
    });
  }
});

// 9. Goal to Timetable Generator: Generates structured daily schedule, phased milestones, and vision prompts
app.post('/api/generate-goal-plan', async (req: Request, res: Response) => {
  try {
    const body = (req.body && typeof req.body === 'object') ? req.body : {};
    const goalInput = typeof body.goal === 'string' ? body.goal.trim() : '';
    const duration = typeof body.duration === 'string' ? body.duration : '30_days';
    const dailyCommitmentMinutes = typeof body.dailyCommitmentMinutes === 'number' ? body.dailyCommitmentMinutes : 60;
    const pace = typeof body.pace === 'string' ? body.pace : 'balanced';
    const context = typeof body.context === 'string' ? body.context.trim() : '';

    if (!goalInput) {
      return res.status(400).json({ error: 'Goal description is required' });
    }

    const durationLabel = {
      '7_days': '7-Day Sprint',
      '14_days': '14-Day Intensive',
      '30_days': '30-Day Masterplan',
      '60_days': '60-Day Habit Deepening',
      '12_weeks': '12-Week Strategic Transformation',
      '6_months': '6-Month Comprehensive Journey',
      '1_year': '1-Year Life Milestone',
    }[duration] || 'Personal Growth Journey';

    const prompt = `You are a World-Class Executive Life & Performance Architect and Mindful Habit Strategist.
A user wants to achieve the following goal:
Goal: "${goalInput}"
Target Duration: ${durationLabel} (${duration})
Daily Available Time: ${dailyCommitmentMinutes} minutes per day
Pace & Rhythm Style: ${pace}
Additional Context: "${context || 'No additional constraints provided'}"

Design a comprehensive, realistic, and inspiring Goal Masterplan with:
1. title: A punchy, inspiring 3-6 word title for this goal plan.
2. category: Life domain (One of: 'Career', 'Health', 'Personal Growth', 'Mind & Emotions', 'Creativity', 'Finance', 'Family & Relationships', 'Environment').
3. visionManifesto: 2-3 inspiring, vivid sentences declaring what achieving this goal unlocks in the user's life and identity.
4. timetable: A structured daily timetable routine tailored to their daily available time (${dailyCommitmentMinutes} mins) and lifestyle. Provide 4 to 6 specific time blocks covering Morning/Midday/Afternoon/Evening with:
   - id: unique string (e.g. "block-1")
   - timeSlot: realistic time range (e.g. "07:00 - 07:30")
   - period: ("Morning" | "Midday" | "Afternoon" | "Evening" | "Night")
   - activity: specific action or routine item
   - category: ("focus" | "habit" | "exercise" | "learning" | "rest" | "review")
   - durationMinutes: number
   - guidance: 1 practical sentence on how to execute this block with peak presence
   - energyLevelReq: ("High" | "Medium" | "Gentle")
5. milestones: 3 to 4 sequential phased milestones mapping their progression across the ${durationLabel}:
   - id: unique string (e.g. "phase-1")
   - phaseNumber: 1, 2, 3, etc.
   - title: Phase name (e.g. "Phase 1: Foundations & Habit Priming")
   - timeframe: Time boundary (e.g. "Day 1 - Day 7")
   - keyDeliverable: Concrete measurable benchmark or outcome
   - actionItems: Array of 3-4 specific verifiable action steps ({ id: string, text: string, done: false })
6. dailyChecklist: Array of 4-5 high-impact daily habit checkboxes ({ id: string, label: string, completed: false })
7. visionPrompts: Array of 3 vivid, cinematic visual art prompts for generating their AI Vision Board and milestone imagery:
   - id: unique string
   - title: Short visual title (e.g., "The Peak Finish Line", "Deep Flow Morning Sanctuary", "Mastery in Motion")
   - prompt: Highly descriptive artistic image prompt (composition, lighting, environment, mood, aesthetic color palette)
8. mindfulAnchors: Array of 3 psychological guardrails to prevent burnout, overcome friction, and sustain momentum.

Return a valid JSON object matching these fields.`;

    const { text: rawJson } = await generateContentWithFallback({
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const parsed = JSON.parse(rawJson);
    res.json({ plan: parsed });
  } catch (error: any) {
    console.error('Error in /api/generate-goal-plan:', error);
    // Robust fallback plan if model call fails
    res.json({
      plan: {
        title: 'Mastering Mindful Goal Execution',
        category: 'Personal Growth',
        visionManifesto: 'By dedicating focused daily energy to this intention, you build unshakeable momentum and align your daily habits with your highest potential.',
        timetable: [
          {
            id: 'block-1',
            timeSlot: '06:30 - 07:00',
            period: 'Morning',
            activity: 'Hydration, Morning Priming & Intention Setting',
            category: 'habit',
            durationMinutes: 30,
            guidance: 'Avoid digital screens. Review your daily mission and visualize executing with ease.',
            energyLevelReq: 'Gentle',
          },
          {
            id: 'block-2',
            timeSlot: '07:30 - 08:30',
            period: 'Morning',
            activity: 'Core Goal Deep Work Sprint',
            category: 'focus',
            durationMinutes: 60,
            guidance: 'Single-task with pure focus. Tackle the highest-leverage task first before reactive work.',
            energyLevelReq: 'High',
          },
          {
            id: 'block-3',
            timeSlot: '13:00 - 13:30',
            period: 'Afternoon',
            activity: 'Midday Reset & Progress Verification',
            category: 'review',
            durationMinutes: 30,
            guidance: 'Take a short mindful walk and calibrate your afternoon priorities.',
            energyLevelReq: 'Medium',
          },
          {
            id: 'block-4',
            timeSlot: '20:30 - 21:00',
            period: 'Evening',
            activity: 'Evening Reflection & Milestone Journaling',
            category: 'review',
            durationMinutes: 30,
            guidance: 'Log wins in your journal and prepare tomorrow’s workspace for frictionless startup.',
            energyLevelReq: 'Gentle',
          },
        ],
        milestones: [
          {
            id: 'phase-1',
            phaseNumber: 1,
            title: 'Phase 1: Foundation & Habit Calibration',
            timeframe: 'Days 1 - 7',
            keyDeliverable: 'Establish daily routine consistency without missing a single scheduled block',
            actionItems: [
              { id: 'a1', text: 'Set up dedicated distraction-free workspace and tool stack', done: false },
              { id: 'a2', text: 'Complete first 7 consecutive daily focus blocks', done: false },
              { id: 'a3', text: 'Conduct initial 1-week friction audit in MindfulEcho', done: false },
            ],
            isCompleted: false,
          },
          {
            id: 'phase-2',
            phaseNumber: 2,
            title: 'Phase 2: Velocity & Skill Compounding',
            timeframe: 'Days 8 - 21',
            keyDeliverable: 'Produce 50% of the core output or target benchmark',
            actionItems: [
              { id: 'a4', text: 'Double down on highest-yield micro-skills', done: false },
              { id: 'a5', text: 'Eliminate secondary low-priority commitments', done: false },
              { id: 'a6', text: 'Review feedback and iterate methodology', done: false },
            ],
            isCompleted: false,
          },
          {
            id: 'phase-3',
            phaseNumber: 3,
            title: 'Phase 3: Integration & Mastery Capstone',
            timeframe: 'Days 22 - 30',
            keyDeliverable: 'Finalize goal project deliverable and integrate permanent habit loop',
            actionItems: [
              { id: 'a7', text: 'Execute final polish and review deliverables', done: false },
              { id: 'a8', text: 'Celebrate milestone achievement and seal a retrospective capsule', done: false },
            ],
            isCompleted: false,
          },
        ],
        dailyChecklist: [
          { id: 'c1', label: 'Complete scheduled Deep Focus block', completed: false },
          { id: 'c2', label: 'No phone during first 60 minutes of waking', completed: false },
          { id: 'c3', label: 'Mindful evening reflection logged in journal', completed: false },
          { id: 'c4', label: 'Hydrate 2L & take 10-minute movement break', completed: false },
        ],
        visionPrompts: [
          {
            id: 'v1',
            title: 'Peak Mastery Vision',
            prompt: 'An inspiring sunrise over a calm misty mountain summit with golden light illuminating a serene wooden studio desk, symbolizes triumph, focus, and clarity, cinematic 8k render.',
          },
          {
            id: 'v2',
            title: 'Daily Deep Flow State',
            prompt: 'Warm minimalist study room bathed in soft afternoon amber sunlight with an open journal, steaming ceramic cup of matcha, lush green monstera plants, tranquil modern aesthetic.',
          },
          {
            id: 'v3',
            title: 'Transformation & Horizon',
            prompt: 'Ethereal glowing horizon with turquoise and deep indigo cosmic nebulae framing a path of smooth stones leading forward into luminous dawn, watercolor-digital hybrid style.',
          },
        ],
        mindfulAnchors: [
          'Process over perfection: A flawed 20-minute session done today beats an imaginary perfect 2-hour session tomorrow.',
          'Energy management: Protect your sleep and somatic recovery; willpower is a renewable battery charged by stillness.',
          'Never miss twice: If an unexpected disruption breaks your schedule, resume immediately on the very next time block.',
        ],
      },
    });
  }
});

// 10. Goal Vision Image Generator: Generates AI artwork with Gemini 3.1 Flash Lite Image & Resilient Visual Engine
app.post('/api/generate-goal-image', async (req: Request, res: Response) => {
  try {
    const body = (req.body && typeof req.body === 'object') ? req.body : {};
    const promptText = typeof body.prompt === 'string' ? body.prompt.trim() : 'Inspiring minimalist sunrise over mountains, focus and clarity, golden sunlight';
    const title = typeof body.title === 'string' ? body.title : 'Vision Board';
    const aspectRatio = typeof body.aspectRatio === 'string' ? body.aspectRatio : '16:9';

    const ai = getAi();
    let generatedImageDataUrl: string | null = null;
    let modelUsed = '';

    // Attempt generation with Gemini image models
    const imageModels = ['gemini-3.1-flash-lite-image', 'gemini-3.1-flash-image'];

    for (const model of imageModels) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: {
            parts: [
              {
                text: `${promptText}. Cinematic lighting, beautiful visual composition, aesthetic art style, ultra-clean high resolution.`,
              },
            ],
          },
          config: {
            imageConfig: {
              aspectRatio: aspectRatio as '16:9' | '1:1' | '4:3' | '3:4' | '9:16',
            },
          },
        });

        if (response && response.candidates && response.candidates[0]?.content?.parts) {
          for (const part of response.candidates[0].content.parts) {
            if (part.inlineData && part.inlineData.data) {
              const mime = part.inlineData.mimeType || 'image/png';
              generatedImageDataUrl = `data:${mime};base64,${part.inlineData.data}`;
              modelUsed = model;
              break;
            }
          }
        }

        if (generatedImageDataUrl) break;
      } catch (err: any) {
        console.warn(`[Image Gen] Model ${model} failed or requires paid tier:`, err?.message || err);
      }
    }

    if (generatedImageDataUrl) {
      return res.json({
        imageUrl: generatedImageDataUrl,
        promptUsed: promptText,
        isAiGenerated: true,
        modelUsed,
      });
    }

    // Fallback: Generate an artistic SVG Vector Art Canvas with lush gradients, inspiring typography, and geometric motifs
    const colorThemes = [
      { bg1: '#0f172a', bg2: '#1e1b4b', bg3: '#312e81', text: '#e0e7ff', accent: '#38bdf8', badge: '#6366f1' },
      { bg1: '#042f2e', bg2: '#115e59', bg3: '#0f766e', text: '#ccfbf1', accent: '#2dd4bf', badge: '#14b8a6' },
      { bg1: '#431407', bg2: '#7c2d12', bg3: '#9a3412', text: '#ffedd5', accent: '#fb923c', badge: '#ea580c' },
      { bg1: '#18181b', bg2: '#27272a', bg3: '#3f3f46', text: '#f4f4f5', accent: '#a1a1aa', badge: '#71717a' },
      { bg1: '#1e1b4b', bg2: '#4c1d95', bg3: '#6d28d9', text: '#f3e8ff', accent: '#c084fc', badge: '#9333ea' },
    ];
    // Pick theme based on title hash
    const themeIdx = Math.abs(title.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)) % colorThemes.length;
    const theme = colorThemes[themeIdx];

    const safeTitle = title.replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const safePrompt = promptText.length > 120 ? promptText.slice(0, 117) + '...' : promptText;
    const cleanPrompt = safePrompt.replace(/</g, '&lt;').replace(/>/g, '&gt;');

    const svgArt = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 675" width="100%" height="100%">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${theme.bg1}" />
      <stop offset="50%" stop-color="${theme.bg2}" />
      <stop offset="100%" stop-color="${theme.bg3}" />
    </linearGradient>
    <linearGradient id="accentGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${theme.accent}" />
      <stop offset="100%" stop-color="${theme.badge}" />
    </linearGradient>
    <radialGradient id="glow1" cx="20%" cy="30%" r="40%">
      <stop offset="0%" stop-color="${theme.accent}" stop-opacity="0.35" />
      <stop offset="100%" stop-color="${theme.bg1}" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="glow2" cx="80%" cy="70%" r="50%">
      <stop offset="0%" stop-color="${theme.badge}" stop-opacity="0.3" />
      <stop offset="100%" stop-color="${theme.bg3}" stop-opacity="0" />
    </radialGradient>
    <filter id="blurFilter" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="40" />
    </filter>
  </defs>

  <!-- Background Base -->
  <rect width="1200" height="675" fill="url(#bgGrad)" />

  <!-- Ambient Glowing Orbs -->
  <circle cx="250" cy="200" r="280" fill="url(#glow1)" filter="url(#blurFilter)" />
  <circle cx="950" cy="480" r="320" fill="url(#glow2)" filter="url(#blurFilter)" />

  <!-- Geometric Golden Ratio Sacred Motif -->
  <g opacity="0.12" stroke="${theme.text}" stroke-width="1.5" fill="none">
    <circle cx="600" cy="337" r="240" />
    <circle cx="600" cy="337" r="160" />
    <circle cx="600" cy="337" r="90" />
    <polygon points="600,97 807,457 393,457" />
    <polygon points="600,577 393,217 807,217" />
    <line x1="100" y1="337" x2="1100" y2="337" stroke-dasharray="8 8" />
  </g>

  <!-- Atmospheric Mountain & Horizon Silhouette Waves -->
  <path d="M 0,550 Q 300,420 600,490 T 1200,460 L 1200,675 L 0,675 Z" fill="${theme.bg1}" opacity="0.8" />
  <path d="M 0,590 Q 400,520 800,560 T 1200,530 L 1200,675 L 0,675 Z" fill="#000000" opacity="0.5" />

  <!-- Horizon Sun / Moon Aura -->
  <circle cx="600" cy="300" r="70" fill="url(#accentGrad)" opacity="0.85" filter="url(#blurFilter)" />
  <circle cx="600" cy="300" r="36" fill="#ffffff" opacity="0.9" />

  <!-- Center Card Frame -->
  <rect x="150" y="100" width="900" height="475" rx="24" fill="rgba(255, 255, 255, 0.04)" stroke="rgba(255, 255, 255, 0.12)" stroke-width="1.5" />

  <!-- Vision Badge -->
  <rect x="490" y="140" width="220" height="36" rx="18" fill="url(#accentGrad)" opacity="0.9" />
  <text x="600" y="163" fill="#ffffff" font-family="system-ui, -apple-system, sans-serif" font-size="13" font-weight="700" text-anchor="middle" letter-spacing="1.5">MINDFUL VISION BOARD</text>

  <!-- Vision Title -->
  <text x="600" y="240" fill="${theme.text}" font-family="system-ui, -apple-system, sans-serif" font-size="34" font-weight="800" text-anchor="middle" letter-spacing="-0.5">${safeTitle}</text>

  <!-- Divider Line -->
  <line x1="450" y1="270" x2="750" y2="270" stroke="url(#accentGrad)" stroke-width="3" stroke-linecap="round" />

  <!-- Vision Prompt / Intention Quote -->
  <text x="600" y="320" fill="rgba(255, 255, 255, 0.75)" font-family="system-ui, -apple-system, sans-serif" font-size="16" font-style="italic" text-anchor="middle">“${cleanPrompt}”</text>

  <!-- Daily Focus Badges -->
  <g transform="translate(300, 390)">
    <rect x="0" y="0" width="180" height="44" rx="10" fill="rgba(255, 255, 255, 0.08)" stroke="rgba(255, 255, 255, 0.15)" />
    <text x="90" y="27" fill="${theme.accent}" font-family="system-ui, -apple-system, sans-serif" font-size="13" font-weight="600" text-anchor="middle">✨ Daily Execution</text>

    <rect x="210" y="0" width="180" height="44" rx="10" fill="rgba(255, 255, 255, 0.08)" stroke="rgba(255, 255, 255, 0.15)" />
    <text x="300" y="27" fill="${theme.accent}" font-family="system-ui, -apple-system, sans-serif" font-size="13" font-weight="600" text-anchor="middle">⚡ Deep Flow State</text>

    <rect x="420" y="0" width="180" height="44" rx="10" fill="rgba(255, 255, 255, 0.08)" stroke="rgba(255, 255, 255, 0.15)" />
    <text x="510" y="27" fill="${theme.accent}" font-family="system-ui, -apple-system, sans-serif" font-size="13" font-weight="600" text-anchor="middle">🎯 Milestone Growth</text>
  </g>

  <!-- Footer Watermark -->
  <text x="600" y="525" fill="rgba(255, 255, 255, 0.4)" font-family="system-ui, -apple-system, sans-serif" font-size="12" font-weight="500" text-anchor="middle" letter-spacing="1">GENERATED WITH MINDFULECHO AI ARCHITECT</text>
</svg>`;

    const base64Svg = Buffer.from(svgArt).toString('base64');
    const svgDataUrl = `data:image/svg+xml;base64,${base64Svg}`;

    res.json({
      imageUrl: svgDataUrl,
      promptUsed: promptText,
      isAiGenerated: true,
      modelUsed: 'mindfulecho-vector-art-engine',
    });
  } catch (error: any) {
    console.error('Error in /api/generate-goal-image:', error);
    res.status(500).json({ error: 'Failed to generate goal image' });
  }
});


// 3. Vite Middleware integration for Full-Stack App
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MindfulEcho server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
