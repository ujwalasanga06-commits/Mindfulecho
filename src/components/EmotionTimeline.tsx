import React, { useState, useMemo } from 'react';
import { 
  Activity, 
  TrendingUp, 
  TrendingDown, 
  Heart, 
  Flame, 
  Smile, 
  AlertCircle, 
  Sparkles,
  BarChart3,
  Calendar,
  Filter
} from 'lucide-react';
import { JournalEntry, MoodCategory } from '../types';

interface EmotionTimelineProps {
  entries: JournalEntry[];
  onSelectEntry?: (entry: JournalEntry) => void;
}

export const EmotionTimeline: React.FC<EmotionTimelineProps> = ({
  entries,
  onSelectEntry,
}) => {
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | 'all'>('7d');
  const [selectedMoodFilter, setSelectedMoodFilter] = useState<string | null>(null);

  // Filter entries based on time range
  const filteredEntries = useMemo(() => {
    const now = Date.now();
    const rangeMs = {
      '7d': 7 * 24 * 60 * 60 * 1000,
      '30d': 30 * 24 * 60 * 60 * 1000,
      'all': Infinity,
    }[timeRange];

    return entries
      .filter((e) => now - new Date(e.createdAt).getTime() <= rangeMs)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }, [entries, timeRange]);

  // Aggregate metrics
  const metrics = useMemo(() => {
    if (filteredEntries.length === 0) {
      return {
        avgStress: 0,
        avgSentiment: 0,
        avgEnergy: 0,
        moodCounts: {} as Record<string, number>,
        dominantMood: 'None',
        topDimensions: [] as { name: string; score: number }[],
      };
    }

    let totalStress = 0;
    let totalSentiment = 0;
    let totalEnergy = 0;
    const moodCounts: Record<string, number> = {};
    const dimensionMap: Record<string, { total: number; count: number }> = {};

    filteredEntries.forEach((e) => {
      const stress = e.analysis?.stressLevel ?? 40;
      const sentiment = e.analysis?.sentimentScore ?? 0;
      const energy = e.analysis?.energyLevel ?? 50;
      const mood = e.analysis?.primaryMood ?? 'Reflective';

      totalStress += stress;
      totalSentiment += sentiment;
      totalEnergy += energy;

      moodCounts[mood] = (moodCounts[mood] || 0) + 1;

      e.analysis?.dominantEmotions?.forEach((dim) => {
        if (!dimensionMap[dim.name]) {
          dimensionMap[dim.name] = { total: 0, count: 0 };
        }
        dimensionMap[dim.name].total += dim.score;
        dimensionMap[dim.name].count += 1;
      });
    });

    const count = filteredEntries.length;
    const avgStress = Math.round(totalStress / count);
    const avgSentiment = Number((totalSentiment / count).toFixed(2));
    const avgEnergy = Math.round(totalEnergy / count);

    let maxCount = 0;
    let dominantMood = 'Calm';
    Object.entries(moodCounts).forEach(([mood, c]) => {
      if (c > maxCount) {
        maxCount = c;
        dominantMood = mood;
      }
    });

    const topDimensions = Object.entries(dimensionMap)
      .map(([name, data]) => ({
        name,
        score: Math.round(data.total / data.count),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);

    return {
      avgStress,
      avgSentiment,
      avgEnergy,
      moodCounts,
      dominantMood,
      topDimensions,
    };
  }, [filteredEntries]);

  // Chart data calculations
  const chartPoints = useMemo(() => {
    if (filteredEntries.length === 0) return [];
    return filteredEntries.map((e, index) => {
      const date = new Date(e.createdAt);
      const label = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      return {
        id: e.id,
        title: e.title,
        label,
        date: e.createdAt,
        stress: e.analysis?.stressLevel ?? 30,
        sentiment: e.analysis?.sentimentScore ?? 0,
        energy: e.analysis?.energyLevel ?? 50,
        mood: e.analysis?.primaryMood ?? 'Calm',
        rawEntry: e,
      };
    });
  }, [filteredEntries]);

  // SVG dimensions for trend chart
  const width = 800;
  const height = 220;
  const padding = { top: 20, right: 30, bottom: 40, left: 40 };

  const getCoordinates = (index: number, value: number, minVal: number, maxVal: number) => {
    const count = Math.max(chartPoints.length, 1);
    const x = padding.left + (index / (count - 1 || 1)) * (width - padding.left - padding.right);
    const normalized = (value - minVal) / (maxVal - minVal || 1);
    const y = height - padding.bottom - normalized * (height - padding.top - padding.bottom);
    return { x, y };
  };

  // Generate SVG path string
  const stressPath = useMemo(() => {
    if (chartPoints.length === 0) return '';
    return chartPoints
      .map((p, i) => {
        const { x, y } = getCoordinates(i, p.stress, 0, 100);
        return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
      })
      .join(' ');
  }, [chartPoints]);

  const sentimentPath = useMemo(() => {
    if (chartPoints.length === 0) return '';
    return chartPoints
      .map((p, i) => {
        // Sentiment -1 to 1 mapped
        const { x, y } = getCoordinates(i, p.sentiment, -1, 1);
        return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
      })
      .join(' ');
  }, [chartPoints]);

  return (
    <div className="space-y-6">
      
      {/* Top Header & Range Filters */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-teal-100 text-teal-800">
                <Activity className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-serif-display text-xl font-bold text-stone-900">
                  Mood & Emotional Trajectory
                </h2>
                <p className="text-xs text-stone-500">
                  Gemini-driven somatic stress, sentiment valence, and emotional trends over time
                </p>
              </div>
            </div>
          </div>

          {/* Timeframe Selector */}
          <div className="flex items-center bg-stone-100 p-1 rounded-xl w-fit text-xs font-semibold">
            {(['7d', '30d', 'all'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setTimeRange(r)}
                className={`px-3.5 py-1.5 rounded-lg transition-all ${
                  timeRange === r
                    ? 'bg-white text-stone-900 shadow-xs font-bold'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {r === '7d' ? 'Past 7 Days' : r === '30d' ? 'Past 30 Days' : 'All Time'}
              </button>
            ))}
          </div>
        </div>

        {/* 4 Metric Highlights Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 mt-6">
          
          <div className="p-4 rounded-xl bg-stone-50 border border-stone-100">
            <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block">
              Dominant Mood
            </span>
            <div className="flex items-center gap-2 mt-1.5">
              <span className="text-xl font-serif-display font-bold text-stone-900">
                {metrics.dominantMood}
              </span>
            </div>
            <span className="text-[11px] text-stone-400 mt-1 block">
              Across {filteredEntries.length} reflections
            </span>
          </div>

          <div className="p-4 rounded-xl bg-stone-50 border border-stone-100">
            <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block">
              Average Stress
            </span>
            <div className="flex items-center gap-2 mt-1.5">
              <span className={`text-xl font-bold font-mono ${
                metrics.avgStress >= 70
                  ? 'text-red-600'
                  : metrics.avgStress >= 40
                  ? 'text-amber-600'
                  : 'text-emerald-600'
              }`}>
                {metrics.avgStress}%
              </span>
            </div>
            <span className="text-[11px] text-stone-400 mt-1 block">
              {metrics.avgStress < 50 ? 'Balanced autonomic state' : 'Elevated nervous tension'}
            </span>
          </div>

          <div className="p-4 rounded-xl bg-stone-50 border border-stone-100">
            <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block">
              Average Sentiment
            </span>
            <div className="flex items-center gap-2 mt-1.5">
              <span className={`text-xl font-bold font-mono ${
                metrics.avgSentiment >= 0 ? 'text-teal-700' : 'text-stone-700'
              }`}>
                {metrics.avgSentiment > 0 ? `+${metrics.avgSentiment}` : metrics.avgSentiment}
              </span>
              {metrics.avgSentiment >= 0 ? (
                <TrendingUp className="w-4 h-4 text-teal-600" />
              ) : (
                <TrendingDown className="w-4 h-4 text-stone-500" />
              )}
            </div>
            <span className="text-[11px] text-stone-400 mt-1 block">
              Scale: -1.0 to +1.0
            </span>
          </div>

          <div className="p-4 rounded-xl bg-stone-50 border border-stone-100">
            <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block">
              Energy Level
            </span>
            <div className="flex items-center gap-2 mt-1.5">
              <span className="text-xl font-bold font-mono text-amber-700">
                {metrics.avgEnergy}%
              </span>
            </div>
            <span className="text-[11px] text-stone-400 mt-1 block">
              Vitality & presence
            </span>
          </div>

        </div>

      </div>

      {/* Main Interactive Chart Canvas */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-5 sm:p-6 shadow-xs space-y-4">
        
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-serif-display font-bold text-base text-stone-900">
            Stress Level (%) & Sentiment Valence Over Time
          </h3>
          
          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-red-500" />
              <span className="text-stone-600 font-medium">Stress Level</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-teal-500" />
              <span className="text-stone-600 font-medium">Sentiment Valence</span>
            </div>
          </div>
        </div>

        {/* SVG Chart */}
        <div className="w-full overflow-x-auto">
          <div className="min-w-[650px]">
            <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-56">
              <defs>
                <linearGradient id="stressGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ef4444" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#ef4444" stopOpacity="0.0" />
                </linearGradient>

                <linearGradient id="sentimentGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0d9488" stopOpacity="0.2" />
                  <stop offset="100%" stopColor="#0d9488" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Grid Lines */}
              {[0, 25, 50, 75, 100].map((v) => {
                const { y } = getCoordinates(0, v, 0, 100);
                return (
                  <g key={v}>
                    <line
                      x1={padding.left}
                      y1={y}
                      x2={width - padding.right}
                      y2={y}
                      stroke="#e7e5e4"
                      strokeDasharray="4 4"
                      strokeWidth="1"
                    />
                    <text
                      x={padding.left - 8}
                      y={y + 3}
                      textAnchor="end"
                      fontSize="10"
                      fill="#a8a29e"
                      fontFamily="monospace"
                    >
                      {v}%
                    </text>
                  </g>
                );
              })}

              {/* Stress Line & Points */}
              {stressPath && (
                <>
                  <path
                    d={stressPath}
                    fill="none"
                    stroke="#ef4444"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  {chartPoints.map((p, i) => {
                    const { x, y } = getCoordinates(i, p.stress, 0, 100);
                    return (
                      <g key={`stress-${p.id}`} className="cursor-pointer group">
                        <circle
                          cx={x}
                          cy={y}
                          r="5"
                          fill="#ffffff"
                          stroke="#ef4444"
                          strokeWidth="2.5"
                          onClick={() => onSelectEntry && onSelectEntry(p.rawEntry)}
                        />
                        <title>{`${p.label}: ${p.title} (Stress: ${p.stress}%, Mood: ${p.mood})`}</title>
                      </g>
                    );
                  })}
                </>
              )}

              {/* Sentiment Line & Points */}
              {sentimentPath && (
                <>
                  <path
                    d={sentimentPath}
                    fill="none"
                    stroke="#0d9488"
                    strokeWidth="2"
                    strokeDasharray="5 3"
                    strokeLinecap="round"
                  />
                  {chartPoints.map((p, i) => {
                    const { x, y } = getCoordinates(i, p.sentiment, -1, 1);
                    return (
                      <g key={`sentiment-${p.id}`} className="cursor-pointer">
                        <circle
                          cx={x}
                          cy={y}
                          r="4"
                          fill="#0d9488"
                          onClick={() => onSelectEntry && onSelectEntry(p.rawEntry)}
                        />
                      </g>
                    );
                  })}
                </>
              )}

              {/* X-Axis Date Labels */}
              {chartPoints.map((p, i) => {
                const { x } = getCoordinates(i, 0, 0, 100);
                return (
                  <text
                    key={`label-${p.id}`}
                    x={x}
                    y={height - 12}
                    textAnchor="middle"
                    fontSize="11"
                    fill="#78716c"
                    fontWeight="500"
                  >
                    {p.label}
                  </text>
                );
              })}
            </svg>
          </div>
        </div>

        <p className="text-[11px] text-stone-400 text-center italic">
          Tip: Click any node on the graph to inspect that day's reflection, Socratic questions, and mindful artwork.
        </p>

      </div>

      {/* Mood Frequency Distribution & Key Dimensions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        
        {/* Mood Distribution */}
        <div className="bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif-display font-bold text-base text-stone-900">
              Mood Frequency Distribution
            </h3>
            <span className="text-xs text-stone-400">Total: {filteredEntries.length}</span>
          </div>

          <div className="space-y-2.5">
            {Object.entries(metrics.moodCounts).map(([mood, count]) => {
              const numCount = Number(count);
              const pct = Math.round((numCount / (filteredEntries.length || 1)) * 100);
              return (
                <div key={mood} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold text-stone-700">
                    <span>{mood}</span>
                    <span className="font-mono text-stone-500">{numCount} ({pct}%)</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-stone-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        mood === 'Joyful' || mood === 'Calm' || mood === 'Grateful'
                          ? 'bg-teal-500'
                          : mood === 'Stressed' || mood === 'Overwhelmed' || mood === 'Anxious'
                          ? 'bg-red-400'
                          : 'bg-amber-400'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top Emotional Dimensions */}
        <div className="bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs space-y-4">
          <h3 className="font-serif-display font-bold text-base text-stone-900">
            Dominant Emotional Dimensions
          </h3>

          <div className="space-y-3">
            {metrics.topDimensions.map((dim) => (
              <div key={dim.name} className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-stone-50 border border-stone-100">
                <span className="font-medium text-stone-800">{dim.name}</span>
                <div className="flex items-center gap-2">
                  <div className="w-24 h-2 bg-stone-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-indigo-600 rounded-full"
                      style={{ width: `${dim.score}%` }}
                    />
                  </div>
                  <span className="font-mono font-bold text-indigo-900 w-8 text-right">
                    {dim.score}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
};
