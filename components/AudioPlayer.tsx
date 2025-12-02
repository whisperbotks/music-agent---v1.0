import React, { useEffect, useRef, useState } from 'react';
import { convertPCMToAudioBuffer } from '../services/geminiService';

interface AudioPlayerProps {
  audioBase64: string | null;
  onClose: () => void;
}

const AudioPlayer: React.FC<AudioPlayerProps> = ({ audioBase64, onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const analyzerRef = useRef<AnalyserNode | null>(null);
  const animationRef = useRef<number>(0);

  useEffect(() => {
    if (audioBase64) {
      playAudio(audioBase64);
    }
    return () => {
      stopAudio();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audioBase64]);

  const stopAudio = () => {
    if (sourceRef.current) {
      try {
        sourceRef.current.stop();
      } catch (e) {
        // Ignore errors if already stopped
      }
      sourceRef.current = null;
    }
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }
    setIsPlaying(false);
  };

  const playAudio = async (base64: string) => {
    stopAudio();
    
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({
          sampleRate: 24000 // Match Gemini TTS sample rate
        });
      }
      
      const ctx = audioContextRef.current;
      
      // Convert PCM directly to AudioBuffer
      const audioBuffer = convertPCMToAudioBuffer(base64, ctx, 24000);
      
      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;
      
      const analyzer = ctx.createAnalyser();
      analyzer.fftSize = 256;
      source.connect(analyzer);
      analyzer.connect(ctx.destination);
      
      sourceRef.current = source;
      analyzerRef.current = analyzer;
      
      source.onended = () => setIsPlaying(false);
      source.start();
      setIsPlaying(true);
      
      drawVisualizer();
    } catch (err) {
      console.error("Error playing audio", err);
    }
  };

  const drawVisualizer = () => {
    if (!canvasRef.current || !analyzerRef.current) return;
    
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const analyzer = analyzerRef.current;
    
    if (!ctx) return;
    
    const bufferLength = analyzer.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    
    const draw = () => {
      animationRef.current = requestAnimationFrame(draw);
      analyzer.getByteFrequencyData(dataArray);
      
      ctx.fillStyle = 'rgb(15, 23, 42)'; // Slate 900
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      const barWidth = (canvas.width / bufferLength) * 2.5;
      let barHeight;
      let x = 0;
      
      for (let i = 0; i < bufferLength; i++) {
        barHeight = dataArray[i] / 2;
        
        // Gradient color
        const r = barHeight + 25 * (i / bufferLength);
        const g = 250 * (i / bufferLength);
        const b = 50;
        
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);
        
        x += barWidth + 1;
      }
    };
    
    draw();
  };

  if (!audioBase64) return null;

  return (
    <div className="w-full bg-slate-900 border-t border-slate-700 p-4 flex flex-col items-center shadow-2xl animate-in slide-in-from-bottom duration-500">
      <div className="flex w-full justify-between items-center mb-2">
        <h4 className="text-teal-400 font-bold text-sm tracking-wider uppercase">Audio Soundscape</h4>
        <button onClick={onClose} className="text-slate-500 hover:text-white transition-colors">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
          </svg>
        </button>
      </div>
      <canvas ref={canvasRef} width={600} height={100} className="w-full h-24 bg-slate-800 rounded-md mb-4" />
      <div className="flex gap-4">
        <button 
          onClick={() => isPlaying ? stopAudio() : playAudio(audioBase64)}
          className={`px-6 py-2 rounded-full font-bold flex items-center gap-2 transition-all ${isPlaying ? 'bg-red-500 hover:bg-red-600' : 'bg-teal-500 hover:bg-teal-600'} text-white shadow-lg`}
        >
          {isPlaying ? (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              Stop
            </>
          ) : (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
              </svg>
              Replay
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default AudioPlayer;