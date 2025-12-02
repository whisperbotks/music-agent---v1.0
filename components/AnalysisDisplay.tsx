import React from 'react';
import { VideoAnalysis } from '../types';

interface AnalysisDisplayProps {
  analysis: VideoAnalysis | null;
  loading: boolean;
}

const AnalysisDisplay: React.FC<AnalysisDisplayProps> = ({ analysis, loading }) => {
  if (loading) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center p-8 space-y-4 animate-pulse">
        <div className="h-4 bg-slate-700 rounded w-3/4"></div>
        <div className="h-4 bg-slate-700 rounded w-1/2"></div>
        <div className="h-32 bg-slate-700 rounded w-full mt-4"></div>
        <p className="text-slate-400 text-sm">Gemini is watching your video and composing thoughts...</p>
      </div>
    );
  }

  if (!analysis) {
    return (
      <div className="w-full h-full flex items-center justify-center p-8 text-slate-500 border-2 border-dashed border-slate-700 rounded-xl">
        <p>Upload a video to see the magic happen.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6 bg-slate-800/50 rounded-xl border border-slate-700 shadow-xl overflow-y-auto max-h-[600px]">
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-teal-400 mb-2">Video Summary</h3>
        <p className="text-slate-200 leading-relaxed">{analysis.summary}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-slate-900/50 p-4 rounded-lg border border-slate-700/50">
          <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-400 mb-2">Mood & Atmosphere</h3>
          <p className="text-sm text-slate-300">{analysis.mood}</p>
        </div>
        <div className="bg-slate-900/50 p-4 rounded-lg border border-slate-700/50">
          <h3 className="text-xs font-bold uppercase tracking-wider text-pink-400 mb-2">Suggested Music</h3>
          <p className="text-sm text-slate-300">{analysis.suggestedMusic}</p>
        </div>
      </div>

      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-2">Detected Sound Effects</h3>
        <div className="flex flex-wrap gap-2">
          {analysis.soundEffects.map((sf, idx) => (
            <span key={idx} className="px-3 py-1 bg-amber-900/30 text-amber-200 text-xs rounded-full border border-amber-700/30">
              {sf}
            </span>
          ))}
        </div>
      </div>

      <div className="pt-4 border-t border-slate-700">
        <h3 className="text-xs font-bold uppercase tracking-wider text-sky-400 mb-2">Narrative Script (For Audio Gen)</h3>
        <div className="bg-slate-950 p-4 rounded-lg font-mono text-sm text-slate-400 italic">
          "{analysis.narrativeScript}"
        </div>
      </div>
    </div>
  );
};

export default AnalysisDisplay;
