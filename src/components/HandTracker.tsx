import React, { useRef, useEffect, useState } from 'react';
import Webcam from 'react-webcam';
import { Hands, Results } from '@mediapipe/hands';
import { Camera } from '@mediapipe/camera_utils';
import { Point, GestureType, HandData } from '../types';

interface HandTrackerProps {
  onUpdate: (hands: HandData[]) => void;
}

export const HandTracker: React.FC<HandTrackerProps> = ({ onUpdate }) => {
  const webcamRef = useRef<Webcam>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const hands = new Hands({
      locateFile: (file) => {
        return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
      },
    });

    hands.setOptions({
      maxNumHands: 2,
      modelComplexity: 1,
      minDetectionConfidence: 0.7,
      minTrackingConfidence: 0.7,
    });

    hands.onResults((results: Results) => {
      if (results.multiHandLandmarks && results.multiHandedness) {
        const handsData: HandData[] = results.multiHandLandmarks.map((landmarks, index) => {
          const points: Point[] = landmarks.map(l => ({ 
            x: 1 - l.x, 
            y: l.y, 
            z: l.z 
          }));
          const gesture = detectGesture(landmarks);
          const side = results.multiHandedness[index].label === 'Left' ? 'left' : 'right';
          return { points, gesture, id: index, side };
        });
        onUpdate(handsData);
      } else {
        onUpdate([]);
      }
      setIsLoading(false);
    });

    if (webcamRef.current && webcamRef.current.video) {
      const camera = new Camera(webcamRef.current.video, {
        onFrame: async () => {
          if (webcamRef.current && webcamRef.current.video) {
            await hands.send({ image: webcamRef.current.video });
          }
        },
        width: 640,
        height: 480,
      });
      camera.start();
    }
  }, []);

  const detectGesture = (landmarks: any[]): GestureType => {
    const thumbTip = landmarks[4];
    const indexTip = landmarks[8];
    const middleTip = landmarks[12];
    const ringTip = landmarks[16];
    const pinkyTip = landmarks[20];

    const isIndexExtended = indexTip.y < landmarks[6].y;
    const isMiddleExtended = middleTip.y < landmarks[10].y;
    const isRingExtended = ringTip.y < landmarks[14].y;
    const isPinkyExtended = pinkyTip.y < landmarks[18].y;
    
    const extendedCount = [isIndexExtended, isMiddleExtended, isRingExtended, isPinkyExtended].filter(Boolean).length;

    if (extendedCount === 0) return 'fist';
    if (extendedCount === 1 && isIndexExtended) return 'point';
    if (extendedCount === 2 && isIndexExtended && isMiddleExtended) return 'peace';
    if (extendedCount === 2 && isIndexExtended && isPinkyExtended) {
        // Check if thumb is also extended for Spiderman
        const isThumbExtended = Math.abs(thumbTip.x - landmarks[2].x) > 0.1;
        return isThumbExtended ? 'spiderman' : 'rock';
    }
    if (extendedCount >= 4) return 'open';

    const distThumbIndex = Math.sqrt(Math.pow(thumbTip.x - indexTip.x, 2) + Math.pow(thumbTip.y - indexTip.y, 2));
    if (distThumbIndex < 0.05) return 'ok';

    return 'none';
  };

  return (
    <div className="fixed bottom-4 right-4 w-48 h-36 rounded-xl overflow-hidden border-2 border-white/20 shadow-2xl z-50 group hover:w-96 hover:h-72 transition-all duration-500">
      <Webcam
        ref={webcamRef}
        mirrored
        audio={false}
        disablePictureInPicture={true}
        forceScreenshotSourceSize={false}
        imageSmoothing={true}
        onUserMedia={() => {}}
        onUserMediaError={() => {}}
        screenshotFormat="image/webp"
        screenshotQuality={0.92}
        className="w-full h-full object-cover"
        videoConstraints={{ width: 640, height: 480, facingMode: 'user' }}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent pointer-events-none" />
      <div className="absolute bottom-2 left-2 text-[8px] text-white/40 font-mono uppercase">Neural Engine Active</div>
      {isLoading && (
        <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center gap-2">
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-[10px] text-blue-400 font-mono animate-pulse">Syncing with Cosmos...</span>
        </div>
      )}
    </div>
  );
};
