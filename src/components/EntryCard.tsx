import React, { useState } from 'react';
import { 
  Sparkles, 
  MessageSquare, 
  Send, 
  Play, 
  Pause, 
  Volume2, 
  Hourglass, 
  AlertTriangle, 
  Heart, 
  Share2, 
  Trash2, 
  CheckCircle2, 
  Compass, 
  Layers,
  ChevronDown,
  ChevronUp,
  History,
  Lock
} from 'lucide-react';
import { JournalEntry, PersonaMode, SocraticMessage } from '../types';
import { VisualArtCanvas } from './VisualArtCanvas';
import { sendSocraticMessage } from '../services/geminiService';

interface EntryCardProps {
  entry: JournalEntry;
  onDelete: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onUpdateEntry: (updated: JournalEntry) => void;
  onTriggerDeStress: (entry: JournalEntry) => void;
  onViewEchoes: (entry: JournalEntry) => void;
  onUnlockCapsule?: (entry: JournalEntry) => void;
}

export const EntryCard: React.FC<EntryCardProps> = ({
  entry,
  onDelete,
  onToggleFavorite,
  onUpdateEntry,
  onTriggerDeStress,
  onViewEchoes,
  onUnlockCapsule,
}) => {
  const [showDialogue, setShowDialogue] = useState(false);
  const [userReply, setUserReply] = useState('');
  const [isSendingMessage, setIsSendingMessage] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioElement, setAudioElement] = useState<HTMLAudioElement | null>(null);

  const analysis = entry.analysis;
  const stressLevel = analysis?.stressLevel ?? 30;
  const isHighStress = stressLevel >= 70;
  const isTimeCapsule = !!entry.timeCapsule;
  const isCapsuleLocked = isTimeCapsule && entry.timeCapsule?.isLocked;

  // Toggle voice audio playback
  const handleToggleAudio = () => {
    if (!entry.audioBase64) return;

    if (!audioElement) {
      const audio = new Audio(entry.audioBase64);
      audio.onended = () => setIsPlayingAudio(false);
      audio.play();
      setAudioElement(audio);
      setIsPlayingAudio(true);
    } else {
      if (isPlayingAudio) {
        audioElement.pause();
        setIsPlayingAudio(false);
      } else {
        audioElement.play();
        setIsPlayingAudio(true);
      }
    }
  };

  // Send interactive Socratic reply to Gemini
  const handleSendDialogue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userReply.trim() || isSendingMessage) return;

    const newMessage: SocraticMessage = {
      id: `msg-${Date.now()}`,
      sender: 'user',
      text: userReply.trim(),
      timestamp: new Date().toISOString(),
    };

    const currentHistory = entry.socraticDialogue || [];
    const updatedHistory = [...currentHistory, newMessage];

    setUserReply('');
    setIsSendingMessage(true);

    try {
      const coachReply = await sendSocraticMessage(
        entry,
        newMessage.text,
        updatedHistory,
        entry.personaUsed
      );

      const geminiMessage: SocraticMessage = {
        id: `msg-${Date.now() + 1}`,
        sender: 'gemini',
        text: coachReply,
        timestamp: new Date().toISOString(),
      };

      const finalHistory = [...updatedHistory, geminiMessage];
      onUpdateEntry({
        ...entry,
        socraticDialogue: finalHistory,
      });
    } catch (err) {
      console.error('Error sending socratic message:', err);
    } finally {
      setIsSendingMessage(false);
    }
  };

  // Format date
  const formatDate = (isoString: string) => {
    const d = new Date(isoString);
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <article
      id={`journal-entry-${entry.id}`}
      className={`bg-white rounded-2xl border transition-all duration-300 shadow-xs hover:shadow-md overflow-hidden ${
        isHighStress && !entry.deStressCompleted
          ? 'border-amber-300 ring-1 ring-amber-200/50'
          : 'border-stone-200/80 hover:border-stone-300'
      }`}
    >
      {/* Visual Art Header Banner (Feature 7) */}
      <VisualArtCanvas
        prompt={analysis?.visualArtPrompt}
        themeColors={analysis?.visualThemeColors}
        mood={analysis?.primaryMood || 'Calm'}
        className="w-full h-28 sm:h-32"
        interactive={true}
      />

      <div className="p-5 sm:p-6 space-y-4">
        
        {/* Top Header: Metadata & Mood Badges */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          
          <div className="flex items-center gap-2">
            <span className="text-stone-400 font-medium">
              {formatDate(entry.createdAt)}
            </span>
            {entry.isVoiceNote && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 text-[11px] font-semibold">
                <Volume2 className="w-3 h-3 text-teal-600" />
                <span>Voice Note ({entry.audioDurationSeconds || 30}s)</span>
              </span>
            )}
            {isTimeCapsule && (
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                isCapsuleLocked 
                  ? 'bg-amber-100 text-amber-900 border border-amber-300' 
                  : 'bg-emerald-100 text-emerald-900 border border-emerald-300'
              }`}>
                {isCapsuleLocked ? <Lock className="w-3 h-3 text-amber-700" /> : <Hourglass className="w-3 h-3 text-emerald-700" />}
                <span>{isCapsuleLocked ? 'Time Capsule (Sealed)' : 'Time Capsule (Unlocked)'}</span>
              </span>
            )}
          </div>

          {/* Emotional Dimension Badges */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {/* Primary Mood */}
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-stone-100 text-stone-800 font-bold text-xs border border-stone-200 shadow-2xs">
              <span>{analysis?.primaryMood}</span>
            </span>

            {/* Stress Level Gauge */}
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${
                stressLevel >= 70
                  ? 'bg-red-50 text-red-700 border-red-200'
                  : stressLevel >= 40
                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
              }`}
              title={`Stress Level: ${stressLevel}%`}
            >
              <span>Stress: {stressLevel}%</span>
            </span>

            {/* Coach Persona Tag */}
            <span className="px-2 py-0.5 rounded-md bg-stone-100 text-stone-500 text-[11px] capitalize font-medium">
              {entry.personaUsed}
            </span>
          </div>

        </div>

        {/* Entry Title & Content */}
        <div>
          <h3 className="font-serif-display text-lg sm:text-xl font-bold text-stone-900 leading-snug">
            {entry.title}
          </h3>

          {/* If Locked Time Capsule: Blur/Hide Content unless unlocked */}
          {isCapsuleLocked ? (
            <div className="mt-3 p-5 rounded-xl bg-amber-50/70 border border-amber-200/80 text-center space-y-3">
              <div className="w-10 h-10 mx-auto rounded-full bg-amber-100 flex items-center justify-center text-amber-800">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-amber-950">This Reflection is Sealed in a Time Capsule</h4>
                <p className="text-xs text-amber-800 mt-1">
                  Scheduled to unlock on {new Date(entry.timeCapsule?.unlockDate || '').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}.
                </p>
                {entry.timeCapsule?.sealNote && (
                  <p className="text-xs italic text-amber-900/80 mt-2">
                    Note for future self: "{entry.timeCapsule.sealNote}"
                  </p>
                )}
              </div>
              {onUnlockCapsule && (
                <button
                  type="button"
                  onClick={() => onUnlockCapsule(entry)}
                  className="px-4 py-1.5 bg-amber-700 hover:bg-amber-800 text-white rounded-lg text-xs font-bold shadow-xs transition-colors"
                >
                  Simulate Early Unlock (Test Ceremony)
                </button>
              )}
            </div>
          ) : (
            <p className="mt-2.5 text-stone-700 text-sm leading-relaxed whitespace-pre-line font-sans">
              {entry.content}
            </p>
          )}
        </div>

        {/* Audio Player for Voice Notes */}
        {entry.isVoiceNote && entry.audioBase64 && !isCapsuleLocked && (
          <div className="flex items-center gap-3 p-3 bg-stone-50 rounded-xl border border-stone-200/80">
            <button
              id={`btn-play-audio-${entry.id}`}
              type="button"
              onClick={handleToggleAudio}
              className="w-8 h-8 rounded-full bg-teal-600 hover:bg-teal-700 text-white flex items-center justify-center shadow-xs transition-all active:scale-95 shrink-0"
            >
              {isPlayingAudio ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
            </button>
            <div className="text-xs">
              <p className="font-semibold text-stone-800">Listen to Audio Reflection</p>
              <p className="text-stone-500 text-[11px]">Transcribed & Analyzed via Gemini Multimodal</p>
            </div>
          </div>
        )}

        {/* Psychological Summary & Mind Map Tags (Feature 9) */}
        {!isCapsuleLocked && analysis && (
          <div className="pt-3 border-t border-stone-100 space-y-2.5">
            
            {/* Gemini Mindful Summary */}
            <div className="bg-stone-50/80 rounded-xl p-3 text-xs text-stone-700 border border-stone-100">
              <div className="flex items-center gap-1.5 font-bold text-teal-800 mb-1">
                <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                <span>Mindful Insight:</span>
              </div>
              <p className="leading-relaxed">{analysis.summary}</p>
            </div>

            {/* Mind Map Tags */}
            {analysis.mindMapTags && analysis.mindMapTags.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] font-semibold text-stone-400 uppercase tracking-wider mr-1">
                  Topics:
                </span>
                {analysis.mindMapTags.map((tagItem: any, idx) => {
                  const tagText = typeof tagItem === 'string' ? tagItem : (tagItem?.tag || tagItem?.name || tagItem?.text || '');
                  const tagCat = (typeof tagItem === 'object' && tagItem?.category) ? tagItem.category : 'Personal Growth';
                  if (!tagText) return null;
                  return (
                    <span
                      key={idx}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border ${
                        tagCat === 'Career'
                          ? 'bg-blue-50 text-blue-700 border-blue-200'
                          : tagCat === 'Health'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : tagCat === 'Family & Relationships'
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : tagCat === 'Personal Growth'
                          ? 'bg-purple-50 text-purple-700 border-purple-200'
                          : 'bg-stone-100 text-stone-700 border-stone-200'
                      }`}
                    >
                      <span>{tagCat}: {tagText}</span>
                    </span>
                  );
                })}
              </div>
            )}

            {/* Cognitive Reframed Notes Badge if user completed de-stress */}
            {entry.cognitiveReframedNotes && (
              <div className="p-2.5 rounded-xl bg-emerald-50/80 border border-emerald-200 text-xs text-emerald-900">
                <div className="flex items-center gap-1 font-bold text-emerald-800 mb-0.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Cognitive Reframe Anchored:</span>
                </div>
                <p className="italic">"{entry.cognitiveReframedNotes}"</p>
              </div>
            )}

          </div>
        )}

        {/* Action Row: Socratic Expander, De-Stress Button, Echoes Button */}
        {!isCapsuleLocked && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-100 text-xs">
            
            <div className="flex items-center gap-2">
              
              {/* Feature 4: Socratic Coach Dialogue Button */}
              <button
                id={`btn-socratic-thread-${entry.id}`}
                type="button"
                onClick={() => setShowDialogue(!showDialogue)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold transition-all ${
                  showDialogue
                    ? 'bg-stone-900 text-white shadow-xs'
                    : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Socratic Coach</span>
                <span className="text-[10px] bg-stone-700/30 px-1.5 py-0.2 rounded-full font-mono">
                  {entry.socraticDialogue?.length || 0}
                </span>
                {showDialogue ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </button>

              {/* Feature 5: Echoes of the Past Button */}
              <button
                id={`btn-echoes-${entry.id}`}
                type="button"
                onClick={() => onViewEchoes(entry)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200/80 transition-colors shadow-2xs"
                title="Search past entries with similar emotional hurdles"
              >
                <History className="w-3.5 h-3.5 text-indigo-600" />
                <span>Echoes of Past</span>
              </button>

              {/* Feature 8: Guided De-Stress Button */}
              {(isHighStress || entry.deStressCompleted) && (
                <button
                  id={`btn-destress-${entry.id}`}
                  type="button"
                  onClick={() => onTriggerDeStress(entry)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold transition-all shadow-2xs ${
                    entry.deStressCompleted
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-300'
                      : 'bg-gradient-to-r from-amber-500 to-red-500 hover:from-amber-600 hover:to-red-600 text-white animate-pulse'
                  }`}
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>{entry.deStressCompleted ? 'De-Stress Completed' : '3-Step De-Stress Intervention'}</span>
                </button>
              )}

            </div>

            {/* Utility Actions (Favorite, Delete) */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onToggleFavorite(entry.id)}
                className={`p-2 rounded-lg transition-colors ${
                  entry.favorite
                    ? 'text-rose-600 hover:bg-rose-50'
                    : 'text-stone-400 hover:text-rose-600 hover:bg-stone-100'
                }`}
                title={entry.favorite ? 'Favorited' : 'Favorite Reflection'}
              >
                <Heart className={`w-4 h-4 ${entry.favorite ? 'fill-rose-500' : ''}`} />
              </button>

              <button
                type="button"
                onClick={() => onDelete(entry.id)}
                className="p-2 text-stone-400 hover:text-red-600 hover:bg-stone-100 rounded-lg transition-colors"
                title="Delete reflection"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

          </div>
        )}

        {/* Feature 4: Interactive Socratic Follow-Up Dialogue Box */}
        {showDialogue && !isCapsuleLocked && (
          <div className="mt-4 p-4 rounded-xl bg-stone-900 text-white space-y-3 transition-all">
            
            <div className="flex items-center justify-between border-b border-stone-800 pb-2">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
                <h4 className="text-xs font-bold tracking-wide uppercase text-teal-300">
                  {entry.personaUsed} Thought Partner
                </h4>
              </div>
              <span className="text-[10px] text-stone-400">
                1–2 Gentle Probing Questions
              </span>
            </div>

            {/* Dialogue Message Feed */}
            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {entry.socraticDialogue?.map((msg, index) => (
                <div
                  key={msg.id || index}
                  className={`p-3 rounded-xl text-xs leading-relaxed ${
                    msg.sender === 'gemini'
                      ? 'bg-stone-800/90 text-stone-100 border border-stone-700/70'
                      : 'bg-teal-950/80 text-teal-100 border border-teal-800/80 ml-4'
                  }`}
                >
                  <p className="font-semibold text-[10px] uppercase text-stone-400 mb-1">
                    {msg.sender === 'gemini' ? '🦉 Gemini Socratic Question' : '👤 Your Reflection'}
                  </p>
                  <p className="font-sans">{msg.text}</p>
                </div>
              ))}
            </div>

            {/* Socratic Reply Input */}
            <form onSubmit={handleSendDialogue} className="flex items-center gap-2 pt-1">
              <input
                id={`input-socratic-reply-${entry.id}`}
                type="text"
                placeholder="Explore this question deeply..."
                value={userReply}
                onChange={(e) => setUserReply(e.target.value)}
                disabled={isSendingMessage}
                className="flex-1 px-3 py-2 rounded-lg bg-stone-800 border border-stone-700 text-xs text-white placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-teal-500/50"
              />
              <button
                id={`btn-send-socratic-reply-${entry.id}`}
                type="submit"
                disabled={!userReply.trim() || isSendingMessage}
                className="px-3.5 py-2 bg-teal-500 hover:bg-teal-400 text-stone-950 font-bold rounded-lg text-xs flex items-center gap-1 disabled:opacity-50 transition-all"
              >
                {isSendingMessage ? (
                  <Sparkles className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>Reply</span>
              </button>
            </form>

          </div>
        )}

      </div>
    </article>
  );
};
