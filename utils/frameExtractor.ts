import { FrameData } from '../types';

export const extractFramesFromVideo = async (
  videoFile: File,
  numFrames: number = 5
): Promise<FrameData[]> => {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const frames: FrameData[] = [];
    const url = URL.createObjectURL(videoFile);

    if (!ctx) {
      reject(new Error('Canvas context not available'));
      return;
    }

    video.src = url;
    video.crossOrigin = 'anonymous';
    video.muted = true;
    video.playsInline = true;

    video.onloadedmetadata = async () => {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const duration = video.duration;
      const interval = duration / (numFrames + 1);

      try {
        for (let i = 1; i <= numFrames; i++) {
          const currentTime = interval * i;
          await seekToTime(video, currentTime);
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.6); // Compress slightly
          // Remove prefix for API usage later, but keep for now if needed for preview
          const base64Data = dataUrl.split(',')[1]; 
          frames.push({
            time: currentTime,
            data: base64Data,
          });
        }
        URL.revokeObjectURL(url);
        resolve(frames);
      } catch (error) {
        URL.revokeObjectURL(url);
        reject(error);
      }
    };

    video.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Error loading video'));
    };
  });
};

const seekToTime = (video: HTMLVideoElement, time: number): Promise<void> => {
  return new Promise((resolve) => {
    const onSeeked = () => {
      video.removeEventListener('seeked', onSeeked);
      resolve();
    };
    video.addEventListener('seeked', onSeeked);
    video.currentTime = time;
  });
};
