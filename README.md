# MindfulEcho 🌿 — AI Mindful Journal, Socratic Thought Partner & Emotion Tracker

MindfulEcho is an AI-powered mindfulness journaling application and emotional trajectory companion powered by **Gemini 3.6 Flash** and **Google Cloud Run**. MindfulEcho combines multimodal voice reflection, Socratic inquiry, generative art visualization, contextual historical echoes, and time-capsule reflections under strict **Firestore Owner-Bound Data Isolation**.

---

## 🌟 The 10 Standout Features

1. **Mood & Emotion Tracking**
   Gemini 3.6 Flash analyzes the journal text and voice notes to determine the user's emotional state (valence, somatic stress, energy) and plots their emotional trends on an interactive timeline chart over time.
2. **Weekly Reflection Summary (7-Day Synthesis)**
   Aggregates journal entries from the past 7 days, generating a comprehensive report on weekly patterns, stress triggers, recurring themes, breakthrough victories, and a weekly mindful mantra.
3. **Voice Note Journaling (Multimodal Audio)**
   Enables users to record spoken audio reflections directly in the browser. Gemini uses native multimodal processing to transcribe and analyze the audio in a single step with real-time waveform visualizers.
4. **Socratic Coach Persona**
   Switch Gemini's response mode (Socratic Coach, Compassionate, Stoic Mentor, Growth Partner) to act as a thought partner asking 1–2 gentle, deep probing questions with real-time interactive multi-turn dialogue threads.
5. **"Echoes of the Past" (Contextual Retrieval)**
   Automatically references past entries with similar emotional states or challenges—reminding users how they solved similar problems months or years ago.
6. **Time-Capsule Reflections**
   Allows users to schedule entries to "unlock" in the future (1, 3, 6, 12 months). Upon release, Gemini conducts a temporal mindset comparison contrasting past prompts with present growth.
7. **Automatic Multimodal Visualizations**
   Generates interactive ambient canvas art for every reflection, rendering dynamic waveforms, particles, and serene color palettes matched to the user's emotional state.
8. **Guided 3-Step De-Stress Interventions**
   When Gemini detects acute stress (>70%), it offers a guided 3-step intervention: (a) 4-7-8 Breathing visualizer sphere, (b) Socratic cognitive thought reframing, and (c) 5-4-3-2-1 somatic sensory grounding.
9. **Mind Mapping & Entity Tagging**
   Extracts recurring topics (e.g., "Work Deadlines", "Sleep Issues", "Creative Flow") and renders an interactive relationship topology showing how different life aspects connect to mood.
10. **Goal Architect: AI Daily Timetable & Vision Board Generator**
    Input any personal, professional, fitness, or creative goal. Gemini 3.6 Flash generates a structured multi-phase milestone plan, an optimized daily schedule timetable (with energy levels, durations, and focus categories), and renders AI vision board artworks.
11. **Strict Firestore Data Isolation (Security Architecture)**
    Zero insecure defaults, owner-bound path checking (`request.auth.uid == userId`), and backend proxy isolation ensuring zero client-side API key leakage.

---

## 🛡️ Agentic Threat Modeling (5 Threat Zones)

| Threat Zone | Identified Risk | Implemented Countermeasure | Verification Status |
| :--- | :--- | :--- | :--- |
| **1. Input Surfaces** | Malicious audio payloads, prompt injection, oversized blobs | Strict JSON schema parsing, base64 payload stripping, undefined sanitization, and MIME-type verification. | ✅ Enforced |
| **2. Planning & Reasoning** | System prompt injection attempt to bypass Socratic persona or leak context | Immutable role delimiters, system-instruction isolation, strict output JSON schema enforcement. | ✅ Enforced |
| **3. Tool & Execution** | Arbitrary server execution or unauthorized external API calls | Zero client-exposed API keys, server-authoritative Express proxy, fallback ladder model handling. | ✅ Enforced |
| **4. Memory & State** | Cross-user journal reflection leakage and unauthorized reads/writes | Strict owner-bound path checks (`request.auth.uid == userId`), immutable user IDs, zero public collections. | ✅ Enforced |
| **5. Inter-System Comm** | Gemini API key leakage in browser network traces or GitHub repos | Secret Manager dynamic environment binding (`process.env.GEMINI_API_KEY`) exclusively server-side. | ✅ Enforced |

---

## 🔒 Firestore Security Rules

Deploy the following owner-bound security rules to ensure zero unauthorized cross-user reads/writes:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // User root document and subcollections
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
      
      match /entries/{entryId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }
      match /summaries/{summaryId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }
      match /goals/{goalId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }
    }
  }
}
```

---

## 🚀 Google Cloud Run Deployment & Secret Manager Setup

### 1. Enable Required Cloud APIs
```bash
gcloud services enable \
  run.googleapis.com \
  secretmanager.googleapis.com \
  firestore.googleapis.com \
  cloudbuild.googleapis.com
```

### 2. Configure Secret Manager for Gemini API Key
```bash
# Create and populate the secret
gcloud secrets create GEMINI_API_KEY --replication-policy="automatic"
echo -n "YOUR_GEMINI_API_KEY" | gcloud secrets versions add GEMINI_API_KEY --data-file=-

# Grant the default Cloud Run service account access to read the secret
PROJECT_NUMBER=$(gcloud projects describe $(gcloud config get-value project) --format="value(projectNumber)")

gcloud secrets add-iam-policy-binding GEMINI_API_KEY \
  --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"
```

### 3. Deploy to Cloud Run
```bash
# Build and deploy container to Cloud Run
gcloud run deploy mindfulecho \
  --source=. \
  --platform=managed \
  --region=us-central1 \
  --allow-unauthenticated \
  --set-secrets=GEMINI_API_KEY=GEMINI_API_KEY:latest \
  --port=3000
```

### 4. Required Campaign Labeling Binding
```bash
gcloud run services update mindfulecho \
  --update-labels=dev-tutorial=cloud-run-ai-challenge \
  --region=us-central1
```

---

## 🧪 Comprehensive Walkthrough & Test Guide

Every process and user interaction in MindfulEcho has a corresponding test walkthrough:

### Test Case 1: Written Journal Reflection & Emotion Analysis
1. Open the app and navigate to **Reflections** tab.
2. In the "Written Reflection" input, type: `"I felt overwhelmed by the quarterly review deadlines at work today, but taking a walk helped clear my head."`
3. Select mood chip: `Stressed`.
4. Click **Save & Analyze Reflection**.
5. **Expected Result**: A new journal entry is created with Gemini 3.6 Flash analysis (primary mood, stress gauge 65%, sentiment score, mind map tags `[Career: Work Deadlines]`, Socratic follow-up question, and generative visual canvas art).

### Test Case 2: Multimodal Voice Note Journaling
1. Click the **Voice Note** tab.
2. Click **Tap to Record Voice** (grant microphone permission).
3. Speak for 5–10 seconds: `"Today I felt very grateful for my family and how supportive they were during my preparation."`
4. Notice the live audio waveform canvas rendering your voice frequencies.
5. Click **Stop Recording**, preview the audio, then click **Save & Analyze Reflection**.
6. **Expected Result**: Gemini multimodal processing transcribes the audio, analyzes the gratitude/calm emotion, calculates stress at <25%, generates art, and embeds the audio playback controller.

### Test Case 3: Socratic Coach Persona Interactive Dialogue
1. Select the **Socratic Coach** (or switch to **Stoic Mentor**) from the header persona selector.
2. On any journal card, click the **Socratic Coach** button.
3. Read the AI's probing question and type a reply in the input: `"I realize I was assuming worst-case scenarios without evidence."`
4. Click **Reply**.
5. **Expected Result**: Gemini generates an empathetic, targeted follow-up question deepening the reflection without unsolicited advice.

### Test Case 4: Contextual Retrieval ("Echoes of the Past")
1. On an entry with elevated anxiety or stress, click **Echoes of Past**.
2. **Expected Result**: The Echoes modal opens, querying historical entries and displaying past instances where you overcame similar anxiety, along with the past wisdom applied.

### Test Case 5: 3-Step Guided De-Stress Intervention
1. On an entry with stress > 70% (or click **3-Step De-Stress Intervention**).
2. Complete Step 1: Follow the 4-7-8 breathing sphere animation for 1+ cycles.
3. Proceed to Step 2: Read the identified cognitive distortion and select an empowering thought anchor.
4. Proceed to Step 3: Check off the 5-4-3-2-1 grounding items.
5. Click **Complete De-Stress & Anchor Reframe**.
6. **Expected Result**: Tibetan singing bowl chime plays, the card badge updates to "De-Stress Completed", and the cognitive reframe note is persisted.

### Test Case 6: Time-Capsule Scheduling & Unlock Ceremony
1. In the journal editor, check **Time-Capsule Reflection**, select **3 Months**, and add a seal note.
2. Submit the entry.
3. Switch to the **Time Capsules** view. Notice the sealed card with countdown days.
4. Click **Unlock Ceremony & Compare Mindset**.
5. **Expected Result**: Confetti animates, and Gemini generates a temporal retrospective comparing past mindset state against present growth.

### Test Case 7: 7-Day Weekly Synthesis Report
1. Click **Weekly Synthesis** in the top header.
2. Review the aggregated narrative arc, identified stress triggers, recurring thought themes, and weekly mindful mantra.
3. Click **Copy Synthesis** or **Regenerate**.

### Test Case 8: Interactive Mind Mapping & Topic Correlation
1. Click **Mind Map** in the header.
2. View the interactive force-directed relationship topology.
3. Click on topics such as `Career: Work Deadlines` or `Health: Sleep Quality`.
4. **Expected Result**: The right panel displays all associated journal reflections and average correlated stress levels.

### Test Case 9: Security Rules & UID Isolation Inspection
1. Click the **UID Isolated** badge in the header.
2. **Expected Result**: Inspect the active user ID, 5 Threat Zone Matrix, and hardened `firestore.rules` code.

### Test Case 10: Goal Architect, Timetable Generation & Vision Board Art Creation
1. Click **Goal Architect** in the top navigation bar.
2. In the "Architect a New Goal" form, input:
   - **Goal Description**: `"Run my first half marathon in 12 weeks with injury-free strength training and mindful pacing."`
   - **Target Timeframe**: `12 Weeks`
   - **Daily Commitment**: `45 Minutes`
   - **Execution Pace**: `Balanced (Consistent)`
3. Click **Architect Goal, Timetable & Vision Images**.
4. **Expected Result**:
   - Gemini generates a complete **Vision Manifesto** and **4-Phase Milestone Roadmap** with interactive checkboxes.
   - Generates an **Optimized Daily Schedule Timetable** categorizing activities by time slot, category tag (`exercise`, `focus`, `rest`), energy level requirement (`High`, `Medium`, `Gentle`), and mindful guidance.
   - Automatically generates inspirational **AI Vision Board Artwork** for the goal with prompts like "Sunrise horizon run with glowing dawn light".
   - You can click **Generate New Vision Artwork** with a custom prompt to create and add additional artworks to the vision board.
   - Check off timetable items and milestone deliverables to see the progress bar dynamically calculate completion percentage.
   - All goal data, timetables, and vision artwork are persisted locally and saved to Firestore under `/users/{userId}/goals/{goalId}` with strict owner isolation.
