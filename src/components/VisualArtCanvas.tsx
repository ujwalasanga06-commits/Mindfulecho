import React from 'react';
import { Sparkles } from 'lucide-react';

interface VisualArtCanvasProps {
  prompt?: string;
  themeColors?: {
    primary: string;
    secondary: string;
    accent: string;
    style: string;
  };
  mood: string;
  className?: string;
  interactive?: boolean;
}

export const VisualArtCanvas: React.FC<VisualArtCanvasProps> = ({
  prompt,
  themeColors = {
    primary: '#0d9488',
    secondary: '#14b8a6',
    accent: '#f59e0b',
    style: 'watercolor-swirl',
  },
  mood,
  className = 'w-full h-32 rounded-xl',
  interactive = false,
}) => {
  const c1 = themeColors.primary || '#0d9488';
  const c2 = themeColors.secondary || '#14b8a6';
  const c3 = themeColors.accent || '#f59e0b';
  const style = themeColors.style || 'watercolor-swirl';

  return (
    <div
      className={`relative overflow-hidden group ${className}`}
      style={{
        background: `radial-gradient(circle at 30% 20%, ${c1}33, transparent 60%), radial-gradient(circle at 80% 80%, ${c2}40, transparent 60%), linear-gradient(135deg, ${c1}15, ${c2}25)`,
      }}
    >
      {/* SVG Generative Artwork */}
      <svg
        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
        viewBox="0 0 400 200"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id={`grad1-${mood}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={c1} stopOpacity="0.8" />
            <stop offset="50%" stopColor={c2} stopOpacity="0.6" />
            <stop offset="100%" stopColor={c3} stopOpacity="0.7" />
          </linearGradient>

          <linearGradient id={`grad2-${mood}`} x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={c3} stopOpacity="0.5" />
            <stop offset="100%" stopColor={c1} stopOpacity="0.4" />
          </linearGradient>

          <filter id={`blur-${mood}`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="8" />
          </filter>
        </defs>

        {style.includes('celestial') || mood === 'Hopeful' ? (
          <>
            {/* Celestial stars and nebula rings */}
            <circle cx="200" cy="100" r="70" fill={`url(#grad1-${mood})`} opacity="0.6" filter={`url(#blur-${mood})`} />
            <circle cx="120" cy="60" r="45" fill={c2} opacity="0.4" filter={`url(#blur-${mood})`} />
            <circle cx="280" cy="140" r="55" fill={c3} opacity="0.5" filter={`url(#blur-${mood})`} />
            <circle cx="200" cy="100" r="25" fill="#ffffff" opacity="0.85" />
            <circle cx="200" cy="100" r="35" stroke={c3} strokeWidth="1.5" fill="none" opacity="0.7" strokeDasharray="4 2" />
            <circle cx="80" cy="40" r="2" fill="#ffffff" opacity="0.9" />
            <circle cx="330" cy="50" r="2.5" fill="#ffffff" opacity="0.9" />
            <circle cx="310" cy="160" r="1.5" fill="#ffffff" opacity="0.8" />
            <circle cx="70" cy="150" r="2" fill="#ffffff" opacity="0.8" />
          </>
        ) : style.includes('storm') || mood === 'Overwhelmed' || mood === 'Stressed' ? (
          <>
            {/* Storm clarity prism waves */}
            <path
              d="M-20,180 Q60,40 180,120 T380,60 T420,190 L420,220 L-20,220 Z"
              fill={`url(#grad1-${mood})`}
              opacity="0.7"
              filter={`url(#blur-${mood})`}
            />
            <path
              d="M0,160 Q100,80 220,150 T400,90 L400,200 L0,200 Z"
              fill={`url(#grad2-${mood})`}
              opacity="0.5"
            />
            <line x1="200" y1="0" x2="200" y2="200" stroke={c3} strokeWidth="2" opacity="0.6" strokeDasharray="6 4" />
            <circle cx="200" cy="60" r="18" fill={c3} opacity="0.8" />
          </>
        ) : (
          <>
            {/* Organic Watercolor harmonic waves */}
            <path
              d="M-50,120 C50,40 120,180 220,90 C320,0 350,140 450,80 L450,220 L-50,220 Z"
              fill={`url(#grad1-${mood})`}
              opacity="0.65"
              filter={`url(#blur-${mood})`}
            />
            <path
              d="M-20,150 C80,90 150,190 260,110 C370,30 380,160 440,130 L440,220 L-20,220 Z"
              fill={`url(#grad2-${mood})`}
              opacity="0.5"
            />
            <circle cx="90" cy="70" r="30" fill={c3} opacity="0.45" filter={`url(#blur-${mood})`} />
            <circle cx="310" cy="120" r="40" fill={c1} opacity="0.4" filter={`url(#blur-${mood})`} />
          </>
        )}
      </svg>

      {/* Subtle overlay badge */}
      <div className="absolute top-2 right-2 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/30 backdrop-blur-md text-white text-[11px] font-medium opacity-90 transition-opacity group-hover:opacity-100">
        <Sparkles className="w-3 h-3 text-amber-300 animate-pulse" />
        <span className="capitalize">{mood} Art</span>
      </div>

      {prompt && interactive && (
        <div className="absolute inset-0 bg-stone-900/80 backdrop-blur-sm p-4 flex flex-col justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 text-white">
          <p className="text-xs font-serif-display italic text-stone-200 line-clamp-3">
            "{prompt}"
          </p>
          <span className="text-[10px] text-teal-300 mt-2 flex items-center gap-1">
            <Sparkles className="w-3 h-3" /> AI Multimodal Visualization
          </span>
        </div>
      )}
    </div>
  );
};
