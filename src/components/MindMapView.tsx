import React, { useState, useMemo } from 'react';
import { 
  BrainCircuit, 
  Sparkles, 
  Layers, 
  Activity, 
  ArrowRight, 
  Filter, 
  Lightbulb, 
  Search,
  BookOpen
} from 'lucide-react';
import { JournalEntry, LifeCategory, MindMapTag } from '../types';

interface MindMapViewProps {
  entries: JournalEntry[];
  onSelectEntry?: (entry: JournalEntry) => void;
}

const CATEGORY_COLORS: Record<LifeCategory, { bg: string; text: string; border: string; stroke: string; fill: string }> = {
  'Career': { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', stroke: '#3b82f6', fill: '#dbeafe' },
  'Health': { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', stroke: '#10b981', fill: '#d1fae5' },
  'Family & Relationships': { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200', stroke: '#f43f5e', fill: '#ffe4e6' },
  'Personal Growth': { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200', stroke: '#8b5cf6', fill: '#ede9fe' },
  'Mind & Emotions': { bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200', stroke: '#6366f1', fill: '#e0e7ff' },
  'Creativity': { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', stroke: '#f59e0b', fill: '#fef3c7' },
  'Finances': { bg: 'bg-teal-50', text: 'text-teal-700', border: 'border-teal-200', stroke: '#0d9488', fill: '#ccfbf1' },
  'Finance': { bg: 'bg-teal-50', text: 'text-teal-700', border: 'border-teal-200', stroke: '#0d9488', fill: '#ccfbf1' },
  'Environment': { bg: 'bg-stone-100', text: 'text-stone-700', border: 'border-stone-200', stroke: '#78716c', fill: '#f5f5f4' },
};

export const MindMapView: React.FC<MindMapViewProps> = ({
  entries,
  onSelectEntry,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  // Extract and cluster tags
  const tagClusters = useMemo(() => {
    const tagMap: Record<
      string,
      {
        tag: string;
        category: LifeCategory;
        entries: JournalEntry[];
        avgStress: number;
        dominantMoods: Record<string, number>;
      }
    > = {};

    entries.forEach((entry) => {
      const tags = entry.analysis?.mindMapTags || [];
      const stress = entry.analysis?.stressLevel ?? 30;
      const mood = entry.analysis?.primaryMood ?? 'Calm';

      tags.forEach((item: any) => {
        if (!item) return;
        const rawTag = typeof item === 'string' ? item : (item.tag || item.name || item.text || item.title || '');
        const category: LifeCategory = (typeof item === 'object' && item.category) ? item.category : 'Personal Growth';
        const cleanTag = typeof rawTag === 'string' ? rawTag.trim() : '';
        if (!cleanTag) return;

        if (!tagMap[cleanTag]) {
          tagMap[cleanTag] = {
            tag: cleanTag,
            category: category,
            entries: [],
            avgStress: 0,
            dominantMoods: {},
          };
        }

        tagMap[cleanTag].entries.push(entry);
        tagMap[cleanTag].dominantMoods[mood] = (tagMap[cleanTag].dominantMoods[mood] || 0) + 1;
      });
    });

    // Compute average stress
    Object.values(tagMap).forEach((item) => {
      const total = item.entries.reduce((sum, e) => sum + (e.analysis?.stressLevel ?? 30), 0);
      item.avgStress = Math.round(total / (item.entries.length || 1));
    });

    return Object.values(tagMap);
  }, [entries]);

  // Filtered tags
  const filteredTags = useMemo(() => {
    return tagClusters.filter((t) => {
      const matchesCategory = selectedCategory === 'all' || t.category === selectedCategory;
      const matchesSearch = t.tag.toLowerCase().includes(searchTerm.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [tagClusters, selectedCategory, searchTerm]);

  // Find active tag details
  const activeTagData = useMemo(() => {
    if (!selectedTag) return null;
    return tagClusters.find((t) => t.tag === selectedTag) || null;
  }, [selectedTag, tagClusters]);

  // Visual layout coordinates for interactive map
  const mapNodes = useMemo(() => {
    const center = { x: 380, y: 220 };
    const radius = 160;
    const count = Math.max(filteredTags.length, 1);

    return filteredTags.map((node, index) => {
      const angle = (index / count) * 2 * Math.PI - Math.PI / 2;
      const dist = radius + (index % 2 === 0 ? 25 : -25);
      const x = center.x + dist * Math.cos(angle);
      const y = center.y + dist * Math.sin(angle);
      const size = Math.min(Math.max(node.entries.length * 12 + 24, 28), 56);

      return {
        ...node,
        x,
        y,
        size,
      };
    });
  }, [filteredTags]);

  const categories: LifeCategory[] = [
    'Career',
    'Health',
    'Family & Relationships',
    'Personal Growth',
    'Creativity',
    'Finances',
    'Environment',
  ];

  return (
    <div className="space-y-6">
      
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs">
              <BrainCircuit className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif-display text-xl font-bold text-stone-900">
                Mind Mapping & Topic Correlation
              </h2>
              <p className="text-xs text-stone-500">
                Visualizing how life aspects (Career, Health, Relationships) correlate with your emotional states
              </p>
            </div>
          </div>

          {/* Search bar */}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search topic or life area..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-stone-50 border border-stone-200 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Category Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto pt-4 pb-1">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
              selectedCategory === 'all'
                ? 'bg-stone-900 text-white shadow-xs'
                : 'bg-stone-100 hover:bg-stone-200 text-stone-600'
            }`}
          >
            All Life Areas
          </button>

          {categories.map((cat) => {
            const isSelected = selectedCategory === cat;
            const style = CATEGORY_COLORS[cat];
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-all border ${
                  isSelected
                    ? `${style.bg} ${style.text} ${style.border} font-bold shadow-2xs`
                    : 'bg-stone-50 hover:bg-stone-100 text-stone-600 border-stone-200/70'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Map Visualizer */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Visual Map Canvas (2 cols) */}
        <div className="lg:col-span-2 bg-stone-950 rounded-2xl p-4 sm:p-6 shadow-xs relative overflow-hidden border border-stone-800">
          <div className="flex items-center justify-between text-xs text-stone-400 pb-2">
            <span className="font-semibold uppercase tracking-wider text-teal-400">
              Interactive Relationship Topology
            </span>
            <span className="text-[11px]">Click a node to inspect reflections</span>
          </div>

          <div className="w-full overflow-x-auto flex justify-center py-2">
            <svg viewBox="0 0 760 440" className="w-full max-w-[760px] h-[360px] select-none">
              <defs>
                <radialGradient id="centerGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#0d9488" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#0d9488" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Center Glow */}
              <circle cx="380" cy="220" r="90" fill="url(#centerGlow)" />

              {/* Center Core Node: Mindful Self */}
              <g className="cursor-default">
                <circle cx="380" cy="220" r="32" fill="#18181b" stroke="#2dd4bf" strokeWidth="2.5" />
                <text x="380" y="217" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="bold">
                  Mindful
                </text>
                <text x="380" y="231" textAnchor="middle" fill="#2dd4bf" fontSize="9" fontWeight="600">
                  Mind
                </text>
              </g>

              {/* Connection Lines from Center to Topic Nodes */}
              {mapNodes.map((node) => {
                const style = CATEGORY_COLORS[node.category] || CATEGORY_COLORS['Personal Growth'];
                const isSelected = selectedTag === node.tag;

                return (
                  <g key={`line-${node.tag}`}>
                    <line
                      x1="380"
                      y1="220"
                      x2={node.x}
                      y2={node.y}
                      stroke={isSelected ? '#ffffff' : style.stroke}
                      strokeWidth={isSelected ? '2.5' : '1.2'}
                      strokeOpacity={isSelected ? '0.9' : '0.4'}
                      strokeDasharray={node.avgStress >= 60 ? '4 3' : 'none'}
                    />
                  </g>
                );
              })}

              {/* Topic Nodes */}
              {mapNodes.map((node) => {
                const style = CATEGORY_COLORS[node.category] || CATEGORY_COLORS['Personal Growth'];
                const isSelected = selectedTag === node.tag;

                return (
                  <g
                    key={`node-${node.tag}`}
                    onClick={() => setSelectedTag(node.tag)}
                    className="cursor-pointer group"
                  >
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={node.size / 2}
                      fill={style.fill}
                      stroke={isSelected ? '#ffffff' : style.stroke}
                      strokeWidth={isSelected ? '3' : '2'}
                      className="transition-all duration-300 group-hover:scale-110"
                    />

                    {/* Stress indicator ring if high stress */}
                    {node.avgStress >= 65 && (
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={node.size / 2 + 4}
                        fill="none"
                        stroke="#ef4444"
                        strokeWidth="1.5"
                        strokeDasharray="2 2"
                        className="animate-spin"
                        style={{ transformOrigin: `${node.x}px ${node.y}px`, animationDuration: '8s' }}
                      />
                    )}

                    <text
                      x={node.x}
                      y={node.y + 3}
                      textAnchor="middle"
                      fill="#18181b"
                      fontSize={node.size > 40 ? '11' : '9.5'}
                      fontWeight="bold"
                    >
                      {node.tag.length > 12 ? `${node.tag.slice(0, 10)}...` : node.tag}
                    </text>

                    <title>{`${node.tag} (${node.category}) • ${node.entries.length} reflections • Avg Stress: ${node.avgStress}%`}</title>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="flex items-center justify-between text-[11px] text-stone-400 pt-2 border-t border-stone-800">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse" />
              <span>Dashed/Red = Elevated Somatic Tension</span>
            </span>
            <span>{filteredTags.length} topics mapped</span>
          </div>
        </div>

        {/* Selected Topic Details & Reflection List (1 col) */}
        <div className="bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs space-y-4">
          
          {activeTagData ? (
            <>
              <div className="pb-3 border-b border-stone-100">
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                  {activeTagData.category}
                </span>
                <h3 className="font-serif-display font-bold text-lg text-stone-900 mt-1.5">
                  {activeTagData.tag}
                </h3>
                <div className="flex items-center gap-3 text-xs text-stone-500 mt-1">
                  <span>{activeTagData.entries.length} entries</span>
                  <span>•</span>
                  <span className={`font-semibold ${activeTagData.avgStress >= 60 ? 'text-red-600' : 'text-emerald-600'}`}>
                    Avg Stress: {activeTagData.avgStress}%
                  </span>
                </div>
              </div>

              {/* Entries tagged with this topic */}
              <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
                <h4 className="text-xs font-bold text-stone-700 uppercase tracking-wider">
                  Associated Journal Reflections:
                </h4>
                {activeTagData.entries.map((entry) => (
                  <div
                    key={entry.id}
                    className="p-3 rounded-xl bg-stone-50 border border-stone-100 hover:border-indigo-200 transition-all text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-stone-900 line-clamp-1">{entry.title}</span>
                      <span className="text-[10px] text-stone-400">
                        {new Date(entry.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-stone-600 line-clamp-2 italic">
                      "{entry.content}"
                    </p>

                    {onSelectEntry && (
                      <button
                        type="button"
                        onClick={() => onSelectEntry(entry)}
                        className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 pt-1"
                      >
                        <span>Open Reflection</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="text-center py-12 space-y-3">
              <Sparkles className="w-8 h-8 text-indigo-500 mx-auto opacity-70" />
              <h3 className="font-serif-display font-bold text-stone-800 text-sm">
                Explore Topic Topology
              </h3>
              <p className="text-xs text-stone-500 leading-relaxed">
                Click any circle on the mind map to see how that aspect of your life affects your mental wellbeing and explore matching entries.
              </p>
            </div>
          )}

        </div>

      </div>

    </div>
  );
};
