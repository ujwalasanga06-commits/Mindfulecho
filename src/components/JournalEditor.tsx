import React, { useState, useRef, useEffect } from 'react';
import { 
  Mic, 
  MicOff, 
  Send, 
  Sparkles, 
  Hourglass, 
  Lightbulb, 
  Smile, 
  Volume2, 
  Square,
  AlertCircle,
  Clock,
  Calendar,
  Lock,
  ChevronRight
} from 'lucide-react';
import { JournalEntry, MoodCategory, PersonaMode, TimeCapsuleConfig } from '../types';
import { analyzeJournalEntry, analyzeVoiceRecording } from '../services/geminiService';

interface JournalEditorProps {
  currentPersona: PersonaMode;
  onSaveEntry: (entry: JournalEntry) => void;
  userId: string;
  onTriggerDeStress?: (entry: JournalEntry) => void;
  playChime?: () => void;
}

const GUIDED_PROMPTS = [
  'What emotion is asking for your attention right now?',
  'Where did you feel tension in your body today, and what triggered it?',
  'What is an assumption you made today that might not be 100% true?',
  'Describe a moment today where you felt grounded, even if brief.',
  'What is your inner critic whispering, and how would a compassionate friend reply?',
  'What would happen if you let go of trying to control the next outcome?',
];

const MOOD_OPTIONS: { name: MoodCategory; emoji: string }[] = [
  { name: 'Calm', emoji: '🌿' },
  { name: 'Reflective', emoji: '🪞' },
  { name: 'Joyful', emoji: '✨' },
  { name: 'Grateful', emoji: '🙏' },
  { name: 'Focused', emoji: '🎯' },
  { name: 'Hopeful', emoji: '🌅' },
  { name: 'Stressed', emoji: '⚡' },
  { name: 'Anxious', emoji: '🌀' },
  { name: 'Overwhelmed', emoji: '🌊' },
  { name: 'Frustrated', emoji: '🔥' },
  { name: 'Melancholic', emoji: '🌧️' },
  { name: 'Tired', emoji: '🌙' },
];

export const JournalEditor: React.FC<JournalEditorProps> = ({
  currentPersona,
  onSaveEntry,
  userId,
  onTriggerDeStress,
  playChime,
}) => {
  const [activeTab, setActiveTab] = useState<'text' | 'voice'>('text');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [selectedMood, setSelectedMood] = useState<MoodCategory | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [promptIndex, setPromptIndex] = useState(0);

  // Time capsule options
  const [isTimeCapsule, setIsTimeCapsule] = useState(false);
  const [timeCapsuleMonths, setTimeCapsuleMonths] = useState<number>(3);
  const [sealNote, setSealNote] = useState('');

  // Audio Recording State
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [recordedAudioBlob, setRecordedAudioBlob] = useState<Blob | null>(null);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerIntervalRef = useRef<any>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);

  // Rotate prompts
  const nextPrompt = () => {
    setPromptIndex((prev) => (prev + 1) % GUIDED_PROMPTS.length);
  };

  const applyPrompt = (p: string) => {
    setContent((prev) => (prev ? `${prev}\n\n[Prompt: ${p}]\n` : `[Prompt: ${p}]\n`));
  };

  // Start Audio Recording
  const startRecording = async () => {
    setErrorMessage(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];

      // Setup audio analyzer for visualizer
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);
      audioContextRef.current = audioCtx;
      analyserRef.current = analyser;

      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4';
      const recorder = new MediaRecorder(stream, { mimeType });

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
        setRecordedAudioBlob(audioBlob);
        const url = URL.createObjectURL(audioBlob);
        setRecordedAudioUrl(url);
        stream.getTracks().forEach((track) => track.stop());
        if (audioContextRef.current) {
          audioContextRef.current.close();
        }
        if (animationFrameRef.current) {
          cancelAnimationFrame(animationFrameRef.current);
        }
      };

      recorder.start(250);
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      setRecordingSeconds(0);

      timerIntervalRef.current = setInterval(() => {
        setRecordingSeconds((s) => s + 1);
      }, 1000);

      // Start canvas audio visualizer loop
      drawWaveform();
    } catch (err: any) {
      console.error('Microphone access error:', err);
      setErrorMessage('Microphone access was denied or unavailable. Please enable microphone permissions.');
    }
  };

  // Draw Audio Waveform
  const drawWaveform = () => {
    if (!canvasRef.current || !analyserRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const analyser = analyserRef.current;
    const dataArray = new Uint8Array(analyser.frequencyBinCount);

    const render = () => {
      analyser.getByteFrequencyData(dataArray);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const barWidth = (canvas.width / dataArray.length) * 1.5;
      let x = 0;

      for (let i = 0; i < dataArray.length; i++) {
        const barHeight = (dataArray[i] / 255) * canvas.height * 0.9;
        ctx.fillStyle = `rgb(${13 + dataArray[i]}, ${148 + dataArray[i] / 2}, 136)`;
        ctx.fillRect(x, canvas.height / 2 - barHeight / 2, barWidth - 2, barHeight || 3);
        x += barWidth + 1;
      }

      animationFrameRef.current = requestAnimationFrame(render);
    };

    render();
  };

  // Stop Recording
  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }
    }
  };

  // Clean up recording on unmount
  useEffect(() => {
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      if (audioContextRef.current) audioContextRef.current.close();
    };
  }, []);

  // Submit Text or Voice Reflection to Gemini
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (activeTab === 'text' && !(content || '').trim()) {
      setErrorMessage('Please share a reflection before submitting.');
      return;
    }

    if (activeTab === 'voice' && !recordedAudioBlob) {
      setErrorMessage('Please record your voice reflection first.');
      return;
    }

    setIsAnalyzing(true);

    try {
      let finalTitle = (title || '').trim() || 'Mindful Reflection';
      let finalContent = (content || '').trim();
      let analysisResult;
      let isVoice = false;
      let audioBase64Str = undefined;

      if (activeTab === 'voice' && recordedAudioBlob) {
        isVoice = true;
        // Convert blob to base64
        const reader = new FileReader();
        const base64Promise = new Promise<string>((resolve, reject) => {
          reader.onloadend = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(recordedAudioBlob);
        });
        const fullBase64 = await base64Promise;
        audioBase64Str = fullBase64;

        // Call Gemini Multimodal Audio API
        const voiceData = await analyzeVoiceRecording(fullBase64, recordedAudioBlob.type, currentPersona);
        finalTitle = (title || '').trim() || voiceData.title || 'Voice Reflection';
        finalContent = voiceData.transcript || 'Spoken reflection recorded.';
        analysisResult = voiceData.analysis;
      } else {
        // Text analysis
        analysisResult = await analyzeJournalEntry(finalTitle, finalContent, currentPersona);
      }

      // If user picked a mood manually, preserve it or enhance
      if (selectedMood) {
        analysisResult.primaryMood = selectedMood;
      }

      // Time capsule structure
      let timeCapsuleConfig: TimeCapsuleConfig | undefined = undefined;
      if (isTimeCapsule) {
        const unlockDate = new Date();
        unlockDate.setMonth(unlockDate.getMonth() + timeCapsuleMonths);
        timeCapsuleConfig = {
          isLocked: true,
          unlockDate: unlockDate.toISOString(),
          createdAt: new Date().toISOString(),
          sealNote: (sealNote || '').trim() || `Sealed for future reflection (${timeCapsuleMonths} months)`,
          isUnlocked: false,
        };
      }

      const newEntry: JournalEntry = {
        id: `entry-${Date.now()}`,
        userId,
        title: finalTitle,
        content: finalContent,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        isVoiceNote: isVoice,
        audioDurationSeconds: isVoice ? recordingSeconds : undefined,
        audioBase64: audioBase64Str,
        personaUsed: currentPersona,
        analysis: analysisResult,
        socraticDialogue: analysisResult.socraticQuestions?.length
          ? [
              {
                id: `msg-${Date.now()}`,
                sender: 'gemini',
                text: `${analysisResult.socraticQuestions[0]}`,
                timestamp: new Date().toISOString(),
              },
            ]
          : [],
        timeCapsule: timeCapsuleConfig,
      };

      // Play chime if enabled
      if (playChime) playChime();

      onSaveEntry(newEntry);

      // Check if high stress to offer guided de-stress intervention
      if (analysisResult.stressLevel >= 70 && onTriggerDeStress && !isTimeCapsule) {
        onTriggerDeStress(newEntry);
      }

      // Reset form
      setTitle('');
      setContent('');
      setSelectedMood(null);
      setRecordedAudioBlob(null);
      setRecordedAudioUrl(null);
      setIsTimeCapsule(false);
      setSealNote('');
      setRecordingSeconds(0);
    } catch (err: any) {
      console.error('Submission error:', err);
      setErrorMessage(err?.message || 'Error communicating with Gemini. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const formatSeconds = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const s = sec % 60;
    return `${mins}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="bg-white rounded-2xl border border-stone-200/90 shadow-sm p-5 sm:p-6 transition-all">
      
      {/* Top Bar: Tabs & Guided Prompt Helper */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-stone-100">
        
        {/* Text vs Voice Tabs */}
        <div className="flex items-center bg-stone-100 p-1 rounded-xl w-fit">
          <button
            id="tab-text-mode"
            type="button"
            onClick={() => setActiveTab('text')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'text'
                ? 'bg-white text-stone-900 shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Written Reflection
          </button>
          <button
            id="tab-voice-mode"
            type="button"
            onClick={() => setActiveTab('voice')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
              activeTab === 'voice'
                ? 'bg-teal-600 text-white shadow-xs'
                : 'text-stone-600 hover:text-teal-700'
            }`}
          >
            <Mic className="w-3.5 h-3.5" />
            <span>Voice Note</span>
          </button>
        </div>

        {/* Guided Socratic Prompt Suggestion */}
        <div className="flex items-center gap-2 bg-amber-50/80 border border-amber-200/70 px-3 py-1.5 rounded-xl text-xs text-amber-900 max-w-md">
          <Lightbulb className="w-4 h-4 text-amber-600 shrink-0" />
          <span className="truncate italic">"{GUIDED_PROMPTS[promptIndex]}"</span>
          <div className="flex items-center gap-1 shrink-0 ml-auto">
            <button
              type="button"
              onClick={() => applyPrompt(GUIDED_PROMPTS[promptIndex])}
              className="text-[11px] font-bold text-amber-700 hover:underline px-1"
              title="Insert prompt into reflection"
            >
              Use
            </button>
            <button
              type="button"
              onClick={nextPrompt}
              className="p-1 hover:bg-amber-100 rounded text-amber-700"
              title="Next reflection prompt"
            >
              <ChevronRight className="w-3 h-3" />
            </button>
          </div>
        </div>

      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        
        {/* Optional Title */}
        <div>
          <input
            id="input-reflection-title"
            type="text"
            placeholder="Reflection Title (Optional - Gemini will generate one if left blank)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            disabled={isAnalyzing}
            className="w-full px-3.5 py-2 rounded-xl bg-stone-50 border border-stone-200 text-stone-900 text-sm placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all"
          />
        </div>

        {/* Main Content Area: Text vs Voice */}
        {activeTab === 'text' ? (
          <div>
            <textarea
              id="input-reflection-content"
              rows={4}
              placeholder="What is present in your mind right now? Express unfiltered thoughts, emotions, dilemmas, or somatic sensations..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              disabled={isAnalyzing}
              className="w-full px-4 py-3 rounded-xl bg-stone-50 border border-stone-200 text-stone-900 text-sm leading-relaxed placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all resize-none"
            />
          </div>
        ) : (
          /* Voice Note Recording Studio */
          <div className="p-6 rounded-2xl bg-gradient-to-br from-stone-900 to-stone-800 text-white flex flex-col items-center justify-center space-y-4">
            
            {/* Status & Timer */}
            <div className="flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-full ${isRecording ? 'bg-red-500 animate-ping' : 'bg-teal-400'}`} />
              <span className="text-xs tracking-wider uppercase font-semibold text-stone-300">
                {isRecording ? 'Recording Voice Reflection' : recordedAudioBlob ? 'Audio Recorded' : 'Ready to Speak'}
              </span>
              <span className="text-xs font-mono font-bold bg-stone-800 px-2 py-0.5 rounded text-teal-300 border border-stone-700">
                {formatSeconds(recordingSeconds)}
              </span>
            </div>

            {/* Audio Waveform Canvas */}
            <div className="w-full h-16 bg-stone-800/80 rounded-xl flex items-center justify-center overflow-hidden border border-stone-700/60 p-2">
              <canvas
                ref={canvasRef}
                width={360}
                height={60}
                className="w-full h-full"
              />
            </div>

            {/* Record / Stop / Play Controls */}
            <div className="flex items-center gap-4">
              {!isRecording ? (
                <button
                  id="btn-start-record-audio"
                  type="button"
                  onClick={startRecording}
                  disabled={isAnalyzing}
                  className="px-5 py-2.5 bg-teal-500 hover:bg-teal-400 text-stone-950 font-bold rounded-xl flex items-center gap-2 text-sm shadow-md transition-all active:scale-95"
                >
                  <Mic className="w-4 h-4" />
                  <span>{recordedAudioBlob ? 'Re-Record Note' : 'Tap to Record Voice'}</span>
                </button>
              ) : (
                <button
                  id="btn-stop-record-audio"
                  type="button"
                  onClick={stopRecording}
                  className="px-5 py-2.5 bg-red-500 hover:bg-red-600 text-white font-bold rounded-xl flex items-center gap-2 text-sm shadow-md animate-pulse active:scale-95"
                >
                  <Square className="w-4 h-4" />
                  <span>Stop Recording</span>
                </button>
              )}

              {/* Audio Playback preview */}
              {recordedAudioUrl && !isRecording && (
                <audio controls src={recordedAudioUrl} className="h-9 max-w-[200px]" />
              )}
            </div>

            <p className="text-[11px] text-stone-400 text-center max-w-sm">
              Gemini 3.6 Flash uses native multimodal audio understanding to transcribe your words and analyze emotional nuances in one step.
            </p>
          </div>
        )}

        {/* Mood Quick Selector */}
        <div className="pt-2">
          <label className="block text-[11px] font-semibold text-stone-500 uppercase tracking-wider mb-1.5">
            Initial Mood (Optional — Gemini will refine automatically):
          </label>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {MOOD_OPTIONS.map((m) => {
              const isSelected = selectedMood === m.name;
              return (
                <button
                  key={m.name}
                  type="button"
                  onClick={() => setSelectedMood(isSelected ? null : m.name)}
                  className={`px-2.5 py-1 rounded-lg text-xs flex items-center gap-1 transition-all whitespace-nowrap ${
                    isSelected
                      ? 'bg-teal-100 text-teal-900 border border-teal-300 font-bold shadow-xs'
                      : 'bg-stone-100 hover:bg-stone-200/70 text-stone-600'
                  }`}
                >
                  <span>{m.emoji}</span>
                  <span>{m.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Feature 6: Time-Capsule Reflections Toggle */}
        <div className="bg-stone-50 border border-stone-200/70 rounded-xl p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-amber-100 text-amber-800">
                <Hourglass className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
                  Time-Capsule Reflection
                  <span className="text-[10px] bg-amber-200/70 text-amber-900 px-1.5 py-0.2 rounded font-mono">
                    Future Unlock
                  </span>
                </h4>
                <p className="text-[11px] text-stone-500">
                  Seal this entry to unlock in the future. Gemini will compare your past prompt with your future mindset.
                </p>
              </div>
            </div>

            <label className="relative inline-flex items-center cursor-pointer">
              <input
                id="toggle-time-capsule"
                type="checkbox"
                checked={isTimeCapsule}
                onChange={(e) => setIsTimeCapsule(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-stone-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-stone-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-amber-600"></div>
            </label>
          </div>

          {isTimeCapsule && (
            <div className="pt-2 border-t border-stone-200/60 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                  Unlock Schedule:
                </label>
                <select
                  value={timeCapsuleMonths}
                  onChange={(e) => setTimeCapsuleMonths(Number(e.target.value))}
                  className="w-full px-3 py-1.5 rounded-lg bg-white border border-stone-300 text-xs text-stone-800 focus:outline-none focus:ring-1 focus:ring-amber-500"
                >
                  <option value={1}>1 Month from now</option>
                  <option value={3}>3 Months from now (Quarterly Growth)</option>
                  <option value={6}>6 Months from now (Semi-Annual)</option>
                  <option value={12}>1 Year from now (Annual Milestone)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                  Seal Note / Intention for Future Self:
                </label>
                <input
                  type="text"
                  placeholder="e.g., Remember how you felt about this career pivot"
                  value={sealNote}
                  onChange={(e) => setSealNote(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-white border border-stone-300 text-xs text-stone-800 focus:outline-none focus:ring-1 focus:ring-amber-500 placeholder:text-stone-400"
                />
              </div>
            </div>
          )}
        </div>

        {/* Error Banner */}
        {errorMessage && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Submit Actions */}
        <div className="flex items-center justify-between pt-2">
          <div className="flex items-center gap-2 text-xs text-stone-500">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" />
            <span>Persona: <strong className="text-stone-700 capitalize">{currentPersona}</strong></span>
          </div>

          <button
            id="btn-submit-reflection"
            type="submit"
            disabled={isAnalyzing || (activeTab === 'text' && !(content || '').trim()) || (activeTab === 'voice' && !recordedAudioBlob)}
            className="px-6 py-2.5 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white text-xs font-bold rounded-xl shadow-md flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all active:scale-95"
          >
            {isAnalyzing ? (
              <>
                <Sparkles className="w-4 h-4 animate-spin text-teal-200" />
                <span>Synthesizing Reflection...</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span>{isTimeCapsule ? 'Seal Time Capsule' : 'Save & Analyze Reflection'}</span>
              </>
            )}
          </button>
        </div>

      </form>

    </div>
  );
};
