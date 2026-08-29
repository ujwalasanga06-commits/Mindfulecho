import React, { useState } from 'react';
import { 
  Target, 
  Sparkles, 
  Calendar, 
  Clock, 
  CheckCircle2, 
  Circle, 
  Image as ImageIcon, 
  Layers, 
  Zap, 
  Compass, 
  Plus, 
  Trash2, 
  Download, 
  RefreshCw, 
  Flame, 
  ShieldCheck, 
  ArrowRight, 
  Check, 
  ListTodo, 
  HeartHandshake, 
  ExternalLink,
  ChevronRight,
  Sun,
  Moon,
  Coffee,
  CloudSun
} from 'lucide-react';
import { GoalPlan, TimeTableBlock, GoalMilestone, GoalVisionImage } from '../types';

interface GoalArchitectViewProps {
  goals: GoalPlan[];
  activeGoalId: string | null;
  onSelectGoal: (goalId: string) => void;
  onCreateGoal: (goalData: {
    goal: string;
    duration: string;
    dailyCommitmentMinutes: number;
    pace: string;
    context: string;
  }) => Promise<void>;
  onUpdateGoal: (goal: GoalPlan) => void;
  onDeleteGoal: (goalId: string) => void;
  onGenerateVisionImage: (goalId: string, prompt: string, title: string) => Promise<void>;
  isGenerating: boolean;
  isGeneratingImage: boolean;
}

const PRESET_GOALS = [
  {
    title: 'Run a Half-Marathon',
    goal: 'Run my first half-marathon and build consistent mindful endurance running habit',
    duration: '30_days',
    dailyMinutes: 60,
    pace: 'balanced',
    category: 'Health',
  },
  {
    title: 'Master Full-Stack AI Dev',
    goal: 'Build and deploy 3 production full-stack AI web applications using TypeScript and Gemini',
    duration: '60_days',
    dailyMinutes: 90,
    pace: 'intensive',
    category: 'Career',
  },
  {
    title: 'Mindful Morning & Book Draft',
    goal: 'Establish a 5:30 AM peaceful morning routine and write the first 50,000 words of my non-fiction book',
    duration: '12_weeks',
    dailyMinutes: 60,
    pace: 'balanced',
    category: 'Creativity',
  },
  {
    title: 'Somatic Stress Mastery',
    goal: 'Cultivate deep emotional equanimity, eliminate work anxiety, and practice daily 30-min meditation & breathwork',
    duration: '30_days',
    dailyMinutes: 45,
    pace: 'gentle',
    category: 'Mind & Emotions',
  },
];

export const GoalArchitectView: React.FC<GoalArchitectViewProps> = ({
  goals,
  activeGoalId,
  onSelectGoal,
  onCreateGoal,
  onUpdateGoal,
  onDeleteGoal,
  onGenerateVisionImage,
  isGenerating,
  isGeneratingImage,
}) => {
  const [showCreateModal, setShowCreateModal] = useState(goals.length === 0);
  const [goalInput, setGoalInput] = useState('');
  const [duration, setDuration] = useState('30_days');
  const [dailyMinutes, setDailyMinutes] = useState(60);
  const [pace, setPace] = useState('balanced');
  const [contextInput, setContextInput] = useState('');
  
  // Vision Image generation form state
  const [customImagePrompt, setCustomImagePrompt] = useState('');
  const [customImageTitle, setCustomImageTitle] = useState('');
  const [selectedImagePreview, setSelectedImagePreview] = useState<GoalVisionImage | null>(null);

  const currentGoal = goals.find((g) => g.id === activeGoalId) || goals[0] || null;

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!(goalInput || '').trim() || isGenerating) return;
    try {
      await onCreateGoal({
        goal: (goalInput || '').trim(),
        duration,
        dailyCommitmentMinutes: dailyMinutes,
        pace,
        context: (contextInput || '').trim(),
      });
      setShowCreateModal(false);
      setGoalInput('');
      setContextInput('');
    } catch (err) {
      console.error('Failed to create goal:', err);
    }
  };

  const handleToggleTimetableBlock = (blockId: string) => {
    if (!currentGoal) return;
    const updatedTimetable = currentGoal.timetable.map((block) => 
      block.id === blockId ? { ...block, completed: !block.completed } : block
    );
    const updatedGoal: GoalPlan = {
      ...currentGoal,
      timetable: updatedTimetable,
      updatedAt: new Date().toISOString(),
    };
    onUpdateGoal(updatedGoal);
  };

  const handleToggleMilestoneItem = (milestoneId: string, itemId: string) => {
    if (!currentGoal) return;
    const updatedMilestones = currentGoal.milestones.map((ms) => {
      if (ms.id === milestoneId) {
        const updatedActionItems = ms.actionItems.map((item) =>
          item.id === itemId ? { ...item, done: !item.done } : item
        );
        const allDone = updatedActionItems.every((item) => item.done);
        return {
          ...ms,
          actionItems: updatedActionItems,
          isCompleted: allDone,
        };
      }
      return ms;
    });

    // Calculate total action items and completed count
    let totalItems = 0;
    let completedItems = 0;
    updatedMilestones.forEach((ms) => {
      totalItems += ms.actionItems.length;
      completedItems += ms.actionItems.filter((i) => i.done).length;
    });
    const progressPercent = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;

    const updatedGoal: GoalPlan = {
      ...currentGoal,
      milestones: updatedMilestones,
      progressPercent,
      updatedAt: new Date().toISOString(),
    };
    onUpdateGoal(updatedGoal);
  };

  const handleToggleDailyChecklistItem = (itemId: string) => {
    if (!currentGoal) return;
    const updatedChecklist = currentGoal.dailyChecklist.map((item) =>
      item.id === itemId ? { ...item, completed: !item.completed } : item
    );
    const updatedGoal: GoalPlan = {
      ...currentGoal,
      dailyChecklist: updatedChecklist,
      updatedAt: new Date().toISOString(),
    };
    onUpdateGoal(updatedGoal);
  };

  const handleGenerateImageClick = async (prompt: string, title: string) => {
    if (!currentGoal || isGeneratingImage) return;
    try {
      await onGenerateVisionImage(currentGoal.id, prompt, title);
    } catch (err) {
      console.error('Failed to generate image:', err);
    }
  };

  const handleCustomImageSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!(customImagePrompt || '').trim() || !currentGoal || isGeneratingImage) return;
    await handleGenerateImageClick(
      (customImagePrompt || '').trim(),
      (customImageTitle || '').trim() || 'Custom Vision Artwork'
    );
    setCustomImagePrompt('');
    setCustomImageTitle('');
  };

  const getPeriodIcon = (period: string) => {
    switch (period) {
      case 'Morning':
        return <Sun className="w-4 h-4 text-amber-500" />;
      case 'Midday':
        return <CloudSun className="w-4 h-4 text-yellow-500" />;
      case 'Afternoon':
        return <Coffee className="w-4 h-4 text-orange-500" />;
      case 'Evening':
      case 'Night':
        return <Moon className="w-4 h-4 text-indigo-400" />;
      default:
        return <Clock className="w-4 h-4 text-stone-400" />;
    }
  };

  const getCategoryBadgeClass = (category: string) => {
    switch (category) {
      case 'focus':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      case 'exercise':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'learning':
        return 'bg-sky-50 text-sky-700 border-sky-200';
      case 'habit':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'rest':
        return 'bg-teal-50 text-teal-700 border-teal-200';
      case 'review':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      default:
        return 'bg-stone-100 text-stone-700 border-stone-200';
    }
  };

  // Export Daily Schedule as text or download
  const handleExportSchedule = () => {
    if (!currentGoal) return;
    const scheduleLines = [
      `📅 MINDFULECHO DAILY TIMETABLE: ${currentGoal.title.toUpperCase()}`,
      `Vision: "${currentGoal.visionManifesto}"`,
      `Daily Commitment: ${currentGoal.dailyCommitmentMinutes} mins | Target: ${currentGoal.targetDuration}`,
      '--------------------------------------------------',
      ...currentGoal.timetable.map(
        (t) => `• [${t.timeSlot}] (${t.period}) ${t.activity} [${t.durationMinutes}m] - ${t.guidance}`
      ),
      '--------------------------------------------------',
      '✨ DAILY HABIT CHECKLIST:',
      ...currentGoal.dailyChecklist.map((c) => `[ ] ${c.label}`),
      '--------------------------------------------------',
      '💡 MINDFUL ANCHOR:',
      ...currentGoal.mindfulAnchors.map((a) => `> ${a}`),
    ].join('\n\n');

    const blob = new Blob([scheduleLines], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${currentGoal.title.replace(/\s+/g, '_')}_Schedule.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Top Banner: Goal Architect Introduction & Action Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-teal-900 via-stone-900 to-indigo-950 p-6 sm:p-8 rounded-2xl text-white shadow-md border border-stone-800">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-teal-500/20 text-teal-300 border border-teal-500/30">
              <Sparkles className="w-3.5 h-3.5 text-teal-400" />
              Gemini 3.6 Flash & 3.1 Flash Image
            </span>
            <span className="text-xs text-stone-400">Timetable & Vision Board Engine</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif-display font-bold tracking-tight text-white">
            AI Goal Architect & Vision Board
          </h1>
          <p className="text-sm text-stone-300 leading-relaxed">
            State any intention or ambition. Gemini designs an optimized daily timetable routine, phased progression milestones, and generates photorealistic AI vision board imagery.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            id="btn-create-new-goal"
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 px-5 py-3 bg-teal-500 hover:bg-teal-400 text-stone-950 font-semibold rounded-xl text-sm shadow-md transition-all hover:scale-102 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Goal Masterplan</span>
          </button>
        </div>
      </div>

      {/* Goal Selection Tabs */}
      {goals.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-stone-200">
          <span className="text-xs font-medium text-stone-400 shrink-0 mr-2">Your Plans:</span>
          {goals.map((g) => {
            const isSelected = g.id === (currentGoal?.id || '');
            return (
              <button
                key={g.id}
                id={`goal-tab-${g.id}`}
                onClick={() => onSelectGoal(g.id)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap flex items-center gap-2 transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-stone-900 text-white shadow-xs'
                    : 'bg-white text-stone-600 hover:bg-stone-100 border border-stone-200'
                }`}
              >
                <Target className={`w-3.5 h-3.5 ${isSelected ? 'text-teal-400' : 'text-stone-400'}`} />
                <span>{g.title}</span>
                <span className="px-1.5 py-0.5 rounded-md text-[10px] bg-stone-200/50 text-stone-700">
                  {g.progressPercent}%
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Main Goal Plan Dashboard */}
      {currentGoal ? (
        <div className="space-y-8">
          
          {/* Section 1: Hero Goal Card & Vision Manifesto */}
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-stone-200/80 shadow-xs space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-stone-100">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-teal-50 text-teal-800 border border-teal-200">
                    {currentGoal.category}
                  </span>
                  <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-stone-100 text-stone-700">
                    ⏱️ {currentGoal.dailyCommitmentMinutes} mins / day
                  </span>
                  <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-stone-100 text-stone-700">
                    📅 {currentGoal.targetDuration.replace('_', ' ')}
                  </span>
                  <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-stone-100 text-stone-700 capitalize">
                    ⚡ {currentGoal.pace} Pace
                  </span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-serif-display font-bold text-stone-900">
                  {currentGoal.title}
                </h2>
                <p className="text-sm text-stone-500 italic">
                  Prompt: “{currentGoal.goalInput}”
                </p>
              </div>

              {/* Progress & Actions */}
              <div className="flex items-center gap-4 shrink-0">
                <div className="text-right">
                  <div className="text-xs text-stone-500 font-medium">Milestone Progress</div>
                  <div className="text-2xl font-bold text-teal-700">{currentGoal.progressPercent}%</div>
                </div>
                <div className="w-24 bg-stone-100 h-3 rounded-full overflow-hidden border border-stone-200">
                  <div 
                    className="bg-gradient-to-r from-teal-500 to-emerald-500 h-full rounded-full transition-all duration-500"
                    style={{ width: `${currentGoal.progressPercent}%` }}
                  />
                </div>
                <button
                  id="btn-export-schedule"
                  onClick={handleExportSchedule}
                  className="p-2.5 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl text-xs font-medium transition-colors"
                  title="Export Schedule to Text File"
                >
                  <Download className="w-4 h-4" />
                </button>
                <button
                  id={`btn-delete-goal-${currentGoal.id}`}
                  onClick={() => {
                    if (confirm('Are you sure you want to delete this goal plan?')) {
                      onDeleteGoal(currentGoal.id);
                    }
                  }}
                  className="p-2.5 text-rose-500 hover:bg-rose-50 rounded-xl text-xs transition-colors"
                  title="Delete Goal Plan"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Vision Manifesto Quote Box */}
            <div className="bg-stone-50 rounded-xl p-5 border-l-4 border-teal-500 text-stone-800 space-y-1">
              <span className="text-xs font-bold uppercase tracking-wider text-teal-800">
                Vision Manifesto & Identity Shift
              </span>
              <p className="text-base sm:text-lg font-serif italic text-stone-800 leading-relaxed">
                “{currentGoal.visionManifesto}”
              </p>
            </div>
          </div>

          {/* Section 2: AI Vision Board & Image Gallery */}
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-stone-200/80 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <ImageIcon className="w-5 h-5 text-indigo-600" />
                  <h3 className="text-lg font-bold text-stone-900">AI Vision Board & Milestone Imagery</h3>
                </div>
                <p className="text-xs text-stone-500 mt-0.5">
                  Visual subconscious anchors generated with Gemini 3.1 Flash Image & artistic rendering engine.
                </p>
              </div>
              <span className="text-xs text-stone-400">
                {currentGoal.visionImages.length} Visual Assets Active
              </span>
            </div>

            {/* Vision Gallery Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {currentGoal.visionImages.map((img) => (
                <div 
                  key={img.id}
                  className="group relative rounded-xl overflow-hidden border border-stone-200 bg-stone-950 shadow-xs transition-all hover:shadow-md"
                >
                  <div className="aspect-video w-full overflow-hidden bg-stone-900">
                    <img 
                      src={img.imageUrl} 
                      alt={img.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="p-4 bg-white space-y-1.5 border-t border-stone-100">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-stone-900">{img.title}</h4>
                      <button
                        onClick={() => setSelectedImagePreview(img)}
                        className="text-[11px] text-teal-600 hover:underline flex items-center gap-1 font-medium"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>Preview</span>
                      </button>
                    </div>
                    <p className="text-[11px] text-stone-500 line-clamp-2 italic">
                      “{img.prompt}”
                    </p>
                  </div>
                </div>
              ))}

              {/* Add Custom Vision Image Box */}
              <div className="rounded-xl border-2 border-dashed border-stone-200 hover:border-teal-400 bg-stone-50/50 p-5 flex flex-col justify-between transition-colors">
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-stone-800">
                    <Sparkles className="w-4 h-4 text-teal-600" />
                    <span className="text-xs font-bold">Generate New Vision Scene</span>
                  </div>
                  <p className="text-xs text-stone-500">
                    Describe a scene or feeling you want Gemini to paint into your Vision Board.
                  </p>
                  <form onSubmit={handleCustomImageSubmit} className="space-y-2">
                    <input
                      type="text"
                      placeholder="Title (e.g. Golden Summit Finish)"
                      value={customImageTitle}
                      onChange={(e) => setCustomImageTitle(e.target.value)}
                      className="w-full px-3 py-1.5 bg-white border border-stone-200 rounded-lg text-xs focus:ring-1 focus:ring-teal-500 focus:outline-hidden"
                    />
                    <textarea
                      rows={2}
                      placeholder="Prompt (e.g. Peaceful minimalist wooden studio desk overlooking morning ocean sunrise...)"
                      value={customImagePrompt}
                      onChange={(e) => setCustomImagePrompt(e.target.value)}
                      className="w-full px-3 py-1.5 bg-white border border-stone-200 rounded-lg text-xs focus:ring-1 focus:ring-teal-500 focus:outline-hidden resize-none"
                    />
                    <button
                      type="submit"
                      disabled={isGeneratingImage || !(customImagePrompt || '').trim()}
                      className="w-full py-2 bg-stone-900 hover:bg-stone-800 disabled:opacity-50 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      {isGeneratingImage ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Generating Artwork...</span>
                        </>
                      ) : (
                        <>
                          <ImageIcon className="w-3.5 h-3.5" />
                          <span>Paint Vision Board Image</span>
                        </>
                      )}
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Dual Column: Daily Timetable Routine & Daily Habits */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Left 2 Cols: Interactive Daily Timetable Routine */}
            <div className="lg:col-span-2 bg-white rounded-2xl p-6 sm:p-8 border border-stone-200/80 shadow-xs space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-teal-600" />
                  <h3 className="text-lg font-bold text-stone-900">Optimized Daily Timetable Routine</h3>
                </div>
                <span className="text-xs font-medium text-stone-500">
                  {currentGoal.timetable.filter((t) => t.completed).length} / {currentGoal.timetable.length} Completed Today
                </span>
              </div>

              {/* Timetable Blocks List */}
              <div className="space-y-3">
                {currentGoal.timetable.map((block) => {
                  const isDone = !!block.completed;
                  return (
                    <div
                      key={block.id}
                      id={`timetable-block-${block.id}`}
                      onClick={() => handleToggleTimetableBlock(block.id)}
                      className={`p-4 rounded-xl border transition-all cursor-pointer flex items-start gap-3.5 ${
                        isDone
                          ? 'bg-teal-50/50 border-teal-200/80 text-stone-600 opacity-90'
                          : 'bg-stone-50/60 hover:bg-stone-50 border-stone-200/80 text-stone-900 hover:border-stone-300'
                      }`}
                    >
                      <button 
                        type="button"
                        className="mt-0.5 text-teal-600 shrink-0"
                        aria-label="Toggle block completion"
                      >
                        {isDone ? (
                          <CheckCircle2 className="w-5 h-5 fill-teal-600 text-white" />
                        ) : (
                          <Circle className="w-5 h-5 text-stone-300 hover:text-stone-500" />
                        )}
                      </button>

                      <div className="flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            {getPeriodIcon(block.period)}
                            <span className="font-mono text-xs font-bold text-stone-800 bg-stone-200/60 px-2 py-0.5 rounded-md">
                              {block.timeSlot}
                            </span>
                            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${getCategoryBadgeClass(block.category)}`}>
                              {block.category.toUpperCase()}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-stone-500">
                            <span>⚡ {block.energyLevelReq} Energy</span>
                            <span>•</span>
                            <span>{block.durationMinutes} mins</span>
                          </div>
                        </div>

                        <div className={`text-sm font-semibold ${isDone ? 'line-through text-stone-500' : 'text-stone-900'}`}>
                          {block.activity}
                        </div>

                        <p className="text-xs text-stone-500 leading-relaxed">
                          💡 <span className="italic">{block.guidance}</span>
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right 1 Col: Daily Habit Checklist & Mindful Anchors */}
            <div className="space-y-8">
              
              {/* Daily Habit Checklist */}
              <div className="bg-white rounded-2xl p-6 border border-stone-200/80 shadow-xs space-y-4">
                <div className="flex items-center gap-2">
                  <ListTodo className="w-5 h-5 text-amber-600" />
                  <h3 className="text-base font-bold text-stone-900">Daily Execution Checklist</h3>
                </div>
                <p className="text-xs text-stone-500">
                  Core daily non-negotiable habits to maintain momentum.
                </p>

                <div className="space-y-2.5">
                  {currentGoal.dailyChecklist.map((chk) => (
                    <div
                      key={chk.id}
                      onClick={() => handleToggleDailyChecklistItem(chk.id)}
                      className={`p-3 rounded-xl border text-xs font-medium flex items-center gap-2.5 cursor-pointer transition-colors ${
                        chk.completed
                          ? 'bg-amber-50/60 border-amber-200 text-stone-600 line-through'
                          : 'bg-stone-50 hover:bg-stone-100/70 border-stone-200 text-stone-800'
                      }`}
                    >
                      <button type="button" className="shrink-0 text-amber-600">
                        {chk.completed ? (
                          <CheckCircle2 className="w-4 h-4 fill-amber-600 text-white" />
                        ) : (
                          <Circle className="w-4 h-4 text-stone-300" />
                        )}
                      </button>
                      <span className="flex-1">{chk.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Mindful Psychological Anchors */}
              <div className="bg-gradient-to-br from-stone-900 to-teal-950 rounded-2xl p-6 text-white space-y-4 shadow-xs">
                <div className="flex items-center gap-2">
                  <HeartHandshake className="w-5 h-5 text-teal-400" />
                  <h3 className="text-base font-bold text-white">Mindful Guardrails</h3>
                </div>
                <p className="text-xs text-stone-300">
                  Psychological anchors to avoid burnout & friction:
                </p>
                <div className="space-y-3">
                  {currentGoal.mindfulAnchors.map((anchor, idx) => (
                    <div key={idx} className="bg-white/5 border border-white/10 rounded-xl p-3 text-xs text-stone-200 space-y-1">
                      <span className="text-[10px] font-bold text-teal-300 uppercase tracking-wider">
                        Guardrail {idx + 1}
                      </span>
                      <p className="leading-relaxed text-stone-300">
                        {anchor}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

            </div>

          </div>

          {/* Section 4: Phased Milestone Roadmaps & Action Benchmarks */}
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-stone-200/80 shadow-xs space-y-6">
            <div className="flex items-center gap-2">
              <Layers className="w-5 h-5 text-indigo-600" />
              <h3 className="text-lg font-bold text-stone-900">Phased Progression Milestones</h3>
            </div>
            <p className="text-xs text-stone-500 -mt-4">
              Sequential stages transforming your long-term goal into measurable benchmarks.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {currentGoal.milestones.map((ms) => {
                const completedCount = ms.actionItems.filter((i) => i.done).length;
                const totalCount = ms.actionItems.length;
                const phaseProgress = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
                
                return (
                  <div
                    key={ms.id}
                    className={`rounded-xl p-5 border transition-all flex flex-col justify-between space-y-4 ${
                      ms.isCompleted
                        ? 'bg-teal-50/40 border-teal-300'
                        : 'bg-stone-50/50 border-stone-200'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-teal-800 bg-teal-100/60 px-2 py-0.5 rounded-md">
                          {ms.timeframe}
                        </span>
                        <span className="text-xs font-semibold text-stone-500">
                          {completedCount}/{totalCount}
                        </span>
                      </div>

                      <div>
                        <h4 className="text-sm font-bold text-stone-900">{ms.title}</h4>
                        <p className="text-xs text-stone-600 mt-1">
                          🎯 <span className="font-medium">{ms.keyDeliverable}</span>
                        </p>
                      </div>

                      {/* Action items checklist */}
                      <div className="space-y-2 pt-2">
                        {ms.actionItems.map((item) => (
                          <div
                            key={item.id}
                            onClick={() => handleToggleMilestoneItem(ms.id, item.id)}
                            className={`p-2.5 rounded-lg border text-xs flex items-start gap-2 cursor-pointer transition-colors ${
                              item.done
                                ? 'bg-white/80 border-teal-200 text-stone-500 line-through'
                                : 'bg-white border-stone-200 text-stone-800 hover:border-stone-300'
                            }`}
                          >
                            <button type="button" className="mt-0.5 shrink-0 text-teal-600">
                              {item.done ? (
                                <CheckCircle2 className="w-3.5 h-3.5 fill-teal-600 text-white" />
                              ) : (
                                <Circle className="w-3.5 h-3.5 text-stone-300" />
                              )}
                            </button>
                            <span className="leading-snug">{item.text}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Milestone Progress bar */}
                    <div className="space-y-1 pt-2 border-t border-stone-200/60">
                      <div className="flex items-center justify-between text-[10px] text-stone-500 font-medium">
                        <span>Phase Completion</span>
                        <span>{phaseProgress}%</span>
                      </div>
                      <div className="w-full bg-stone-200 h-1.5 rounded-full overflow-hidden">
                        <div
                          className="bg-teal-600 h-full rounded-full transition-all duration-300"
                          style={{ width: `${phaseProgress}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        </div>
      ) : (
        <div className="text-center py-16 bg-white rounded-2xl border border-stone-200 shadow-xs space-y-4">
          <div className="w-16 h-16 bg-teal-50 rounded-2xl flex items-center justify-center mx-auto text-teal-600">
            <Target className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-stone-900">No Goal Masterplans Created Yet</h3>
            <p className="text-xs text-stone-500 max-w-md mx-auto">
              Give Gemini your goal and let it architect your daily timetable, milestones, and vision board imagery.
            </p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-5 py-2.5 bg-stone-900 text-white rounded-xl text-xs font-semibold hover:bg-stone-800 transition-colors"
          >
            Create Your First Goal Masterplan
          </button>
        </div>
      )}

      {/* Modal: Create New Goal Masterplan */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 sm:p-8 border border-stone-200 shadow-xl space-y-6 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-stone-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-teal-100 flex items-center justify-center text-teal-700">
                  <Target className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-stone-900">Architect a Goal Masterplan</h3>
                  <p className="text-xs text-stone-500">Gemini will generate your customized timetable and vision art</p>
                </div>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg"
              >
                ✕
              </button>
            </div>

            {/* Presets Quick Picker */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-stone-700">Quick Inspiration Presets:</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {PRESET_GOALS.map((p, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setGoalInput(p.goal);
                      setDuration(p.duration);
                      setDailyMinutes(p.dailyMinutes);
                      setPace(p.pace);
                    }}
                    className="text-left p-2.5 rounded-xl border border-stone-200 hover:border-teal-500 hover:bg-teal-50/40 text-xs transition-colors"
                  >
                    <div className="font-semibold text-stone-900">{p.title}</div>
                    <div className="text-[11px] text-stone-500 truncate">{p.goal}</div>
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-stone-800">
                  What is your goal or transformation intention? <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="e.g., Run a half-marathon in 30 days, or publish my first tech book in 12 weeks..."
                  value={goalInput}
                  onChange={(e) => setGoalInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm focus:ring-2 focus:ring-teal-500 focus:bg-white focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-stone-800">Target Timeframe</label>
                  <select
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                  >
                    <option value="7_days">7 Days Sprint</option>
                    <option value="14_days">14 Days Intensive</option>
                    <option value="30_days">30 Days Masterplan</option>
                    <option value="60_days">60 Days Habit Deepening</option>
                    <option value="12_weeks">12 Weeks Transformation</option>
                    <option value="6_months">6 Months Journey</option>
                    <option value="1_year">1 Year Milestone</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-stone-800">Daily Commitment</label>
                  <select
                    value={dailyMinutes}
                    onChange={(e) => setDailyMinutes(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                  >
                    <option value={30}>30 mins / day</option>
                    <option value={45}>45 mins / day</option>
                    <option value={60}>60 mins / day (Standard)</option>
                    <option value={90}>90 mins / day</option>
                    <option value={120}>120 mins / day (Intensive)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-stone-800">Rhythm & Pace</label>
                  <select
                    value={pace}
                    onChange={(e) => setPace(e.target.value)}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                  >
                    <option value="balanced">Balanced & Sustainable</option>
                    <option value="intensive">Intensive & Fast Sprint</option>
                    <option value="gentle">Gentle & Mindful</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-stone-800">
                  Optional Constraints or Lifestyle Context
                </label>
                <input
                  type="text"
                  placeholder="e.g., I work 9-5 weekdays, prefer mornings for focus, have light knee sensitivity..."
                  value={contextInput}
                  onChange={(e) => setContextInput(e.target.value)}
                  className="w-full px-3.5 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-stone-600 hover:bg-stone-100 rounded-xl text-xs font-medium transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isGenerating || !(goalInput || '').trim()}
                  className="flex items-center gap-2 px-5 py-2.5 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white rounded-xl text-xs font-semibold shadow-md transition-all cursor-pointer"
                >
                  {isGenerating ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Gemini is Architecting Your Plan & Images...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Generate Timetable & Vision Board</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Fullscreen Image Preview */}
      {selectedImagePreview && (
        <div className="fixed inset-0 z-50 bg-stone-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-stone-900 rounded-2xl max-w-4xl w-full overflow-hidden border border-stone-800 shadow-2xl space-y-4 p-6">
            <div className="flex items-center justify-between text-white">
              <div>
                <h3 className="text-lg font-bold">{selectedImagePreview.title}</h3>
                <p className="text-xs text-stone-400">AI Vision Subconscious Anchor</p>
              </div>
              <button
                onClick={() => setSelectedImagePreview(null)}
                className="p-2 text-stone-400 hover:text-white rounded-lg"
              >
                ✕
              </button>
            </div>

            <div className="rounded-xl overflow-hidden bg-black max-h-[60vh] flex items-center justify-center">
              <img
                src={selectedImagePreview.imageUrl}
                alt={selectedImagePreview.title}
                className="max-h-[60vh] w-auto object-contain"
                referrerPolicy="no-referrer"
              />
            </div>

            <div className="bg-stone-800/80 rounded-xl p-4 text-xs text-stone-300 space-y-1">
              <span className="text-[10px] font-bold text-teal-400 uppercase tracking-wider">
                Artwork Prompt
              </span>
              <p className="italic text-stone-200">
                “{selectedImagePreview.prompt}”
              </p>
            </div>

            <div className="flex items-center justify-end gap-3">
              <a
                href={selectedImagePreview.imageUrl}
                download={`${selectedImagePreview.title.replace(/\s+/g, '_')}.png`}
                className="flex items-center gap-1.5 px-4 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-xs font-semibold transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Artwork</span>
              </a>
              <button
                onClick={() => setSelectedImagePreview(null)}
                className="px-4 py-2 bg-stone-800 text-stone-300 hover:bg-stone-700 rounded-xl text-xs font-medium transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
