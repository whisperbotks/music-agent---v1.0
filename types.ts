export interface VideoAnalysis {
  summary: string;
  mood: string;
  suggestedMusic: string;
  soundEffects: string[];
  narrativeScript: string;
}

export enum AnalysisStatus {
  IDLE = 'IDLE',
  EXTRACTING_FRAMES = 'EXTRACTING_FRAMES',
  ANALYZING = 'ANALYZING',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR',
}

export enum AudioStatus {
  IDLE = 'IDLE',
  GENERATING = 'GENERATING',
  PLAYING = 'PLAYING',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR',
}

export interface FrameData {
  time: number;
  data: string; // Base64
}
