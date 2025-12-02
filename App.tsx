import React, { useState, useRef } from 'react';
import { extractFramesFromVideo } from './utils/frameExtractor';
import { analyzeVideoContent, generateAudioFromScript } from './services/geminiService';
import AnalysisDisplay from './components/AnalysisDisplay';
import AudioPlayer from './components/AudioPlayer';
import { VideoAnalysis, AnalysisStatus, AudioStatus, FrameData } from './types';

const App: React.FC = () => {
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [frames, setFrames] = useState<FrameData[]>([]);
  const [analysis, setAnalysis] = useState<VideoAnalysis | null>(null);
  const [analysisStatus, setAnalysisStatus] = useState<AnalysisStatus>(AnalysisStatus.IDLE);
  const [audioStatus, setAudioStatus] = useState<AudioStatus>(AudioStatus.IDLE);
  const [audioBase64, setAudioBase64] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Reset state
    setVideoFile(file);
    setVideoUrl(URL.createObjectURL(file));
    setAnalysis(null);
    setAudioBase64(null);
    setAnalysisStatus(AnalysisStatus.EXTRACTING_FRAMES);
    setAudioStatus(AudioStatus.IDLE);

    try {
      // 1. Extract Frames
      const extractedFrames = await extractFramesFromVideo(file, 6);
      setFrames(extractedFrames);
      
      // 2. Analyze
      setAnalysisStatus(AnalysisStatus.ANALYZING);
      const result = await analyzeVideoContent(extractedFrames);
      setAnalysis(result);
      setAnalysisStatus(AnalysisStatus.COMPLETED);

    } catch (error) {
      console.error("Workflow failed", error);
      setAnalysisStatus(AnalysisStatus.ERROR);
    }
  };

  const handleGenerateAudio = async () => {
    if (!analysis) return;
    
    setAudioStatus(AudioStatus.GENERATING);
    try {
      const audio = await generateAudioFromScript(analysis.narrativeScript, analysis.mood);
      setAudioBase64(audio);
      setAudioStatus(AudioStatus.COMPLETED);
    } catch (error) {
      console.error("Audio generation failed", error);
      setAudioStatus(AudioStatus.ERROR);
    }
  };

  const triggerUpload = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col overflow-hidden relative">
      {/* Header */}
      <header className="px-8 py-6 border-b border-slate-800 bg-slate-900/80 backdrop-blur-md sticky top-0 z-10 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-teal-400 to-indigo-500 flex items-center justify-center font-bold text-white">
            G
          </div>
          <h1 className="text-xl font-bold tracking-tight">Gemini Video Soundscape</h1>
        </div>
        <div>
          <button 
            onClick={() => window.location.reload()}
            className="text-sm font-medium text-slate-400 hover:text-white transition-colors"
          >
            New Project
          </button>
        </div>
      </header>

      <main className="flex-1 flex flex-col md:flex-row h-[calc(100vh-80px)] overflow-hidden">
        
        {/* Left Column: Visuals */}
        <div className="w-full md:w-1/2 p-6 flex flex-col gap-6 overflow-y-auto border-r border-slate-800">
          
          {/* Upload Area */}
          {!videoUrl && (
             <div 
              onClick={triggerUpload}
              className="flex-1 flex flex-col items-center justify-center border-2 border-dashed border-slate-700 rounded-2xl bg-slate-800/20 hover:bg-slate-800/40 hover:border-teal-500/50 transition-all cursor-pointer group p-12"
            >
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                accept="video/*" 
                className="hidden" 
              />
              <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-teal-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-slate-200">Upload Video</h3>
              <p className="text-slate-500 mt-2 text-center max-w-xs">Drag and drop or click to upload your video for AI analysis and soundscape generation.</p>
            </div>
          )}

          {/* Video Preview */}
          {videoUrl && (
            <div className="relative rounded-xl overflow-hidden bg-black shadow-2xl aspect-video shrink-0">
               <video 
                 src={videoUrl} 
                 className="w-full h-full object-contain" 
                 controls 
               />
            </div>
          )}

          {/* Extracted Frames Preview */}
          {frames.length > 0 && (
            <div className="space-y-2">
               <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Analysis Frames</h3>
               <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin">
                 {frames.map((frame, idx) => (
                   <img 
                    key={idx} 
                    src={`data:image/jpeg;base64,${frame.data}`} 
                    alt={`Frame ${idx}`} 
                    className="h-16 w-auto rounded border border-slate-700 object-cover"
                   />
                 ))}
               </div>
            </div>
          )}
        </div>

        {/* Right Column: Analysis & Audio */}
        <div className="w-full md:w-1/2 p-6 bg-slate-900 flex flex-col relative">
          
          <div className="flex-1 overflow-y-auto mb-20">
            {analysisStatus === AnalysisStatus.EXTRACTING_FRAMES && (
               <div className="flex items-center justify-center h-full text-slate-400 gap-3">
                 <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-teal-500"></div>
                 Extracting frames for Gemini...
               </div>
            )}
            
            {(analysisStatus === AnalysisStatus.ANALYZING || analysisStatus === AnalysisStatus.COMPLETED) && (
              <AnalysisDisplay 
                analysis={analysis} 
                loading={analysisStatus === AnalysisStatus.ANALYZING} 
              />
            )}

            {analysisStatus === AnalysisStatus.ERROR && (
               <div className="p-4 bg-red-900/20 border border-red-500/50 rounded-lg text-red-300">
                 An error occurred during analysis. Please try again.
               </div>
            )}
          </div>

          {/* Bottom Action Area */}
          <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-slate-900 via-slate-900 to-transparent">
            {analysis && audioStatus === AudioStatus.IDLE && (
              <button
                onClick={handleGenerateAudio}
                className="w-full py-4 bg-gradient-to-r from-teal-500 to-indigo-600 rounded-xl font-bold text-lg shadow-lg shadow-teal-500/20 hover:shadow-teal-500/40 transform hover:-translate-y-0.5 transition-all flex items-center justify-center gap-3"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
                </svg>
                Generate Audio Soundscape
              </button>
            )}

            {audioStatus === AudioStatus.GENERATING && (
              <div className="w-full py-4 bg-slate-800 rounded-xl font-bold text-lg border border-slate-700 flex items-center justify-center gap-3 text-slate-300">
                 <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-indigo-500"></div>
                 Composing audio...
              </div>
            )}
          </div>

        </div>
      </main>

      {/* Audio Player Overlay */}
      <div className={`fixed bottom-0 left-0 right-0 z-50 transition-transform duration-500 ${audioBase64 ? 'translate-y-0' : 'translate-y-full'}`}>
        <AudioPlayer 
          audioBase64={audioBase64} 
          onClose={() => setAudioBase64(null)} 
        />
      </div>

    </div>
  );
};

export default App;
