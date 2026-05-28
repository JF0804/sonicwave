import { useEffect, useRef } from 'react';
import { audioPlayer } from '../services/WebAudioService';
import { useAudioEffectsStore } from '../store/audioEffectsStore';

export function AuraVisualizer() {
  const { visualizer } = useAudioEffectsStore();
  const containerRef = useRef<HTMLDivElement>(null);
  const reqRef = useRef<number>(0);

  useEffect(() => {
    if (!visualizer || !containerRef.current) {
      if (reqRef.current) cancelAnimationFrame(reqRef.current);
      if (containerRef.current) {
        containerRef.current.style.opacity = '0';
      }
      return;
    }

    containerRef.current.style.opacity = '1';
    const dataArray = new Uint8Array(256);

    const animate = () => {
      audioPlayer.getFrequencyData(dataArray);

      // Focus on sub-bass and bass 
      let bassSum = 0;
      for (let i = 1; i <= 8; i++) {
        bassSum += dataArray[i];
      }
      const bassAvg = Math.max(0, bassSum / 8);

      // Normalize roughly 0 to 1
      const intensity = Math.min(1, bassAvg / 255);

      if (containerRef.current) {
        // Map intensity to scale and brightness
        const scale = 1 + (intensity * 0.4);
        const opacity = 0.2 + (intensity * 0.6);
        
        containerRef.current.style.transform = `scale(${scale})`;
        containerRef.current.style.opacity = opacity.toString();
        // Dynamic color shift based on intensity
        const r = 140 + (intensity * 115);
        const g = 50 + (intensity * 100);
        const b = 230 + (intensity * 25);
        containerRef.current.style.background = `radial-gradient(circle, rgba(${r},${g},${b},0.8) 0%, rgba(79,70,229,0.3) 50%, rgba(0,0,0,0) 100%)`;
      }

      reqRef.current = requestAnimationFrame(animate);
    };

    reqRef.current = requestAnimationFrame(animate);

    return () => {
      if (reqRef.current) cancelAnimationFrame(reqRef.current);
    };
  }, [visualizer]);

  return (
    <div
      ref={containerRef}
      style={{
        position: 'fixed',
        top: '50%',
        left: '50%',
        width: '40vw',
        height: '40vw',
        maxWidth: '500px',
        maxHeight: '500px',
        marginLeft: 'max(-20vw, -250px)',
        marginTop: 'max(-20vw, -250px)',
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(147,51,234,0.6) 0%, rgba(79,70,229,0.3) 50%, rgba(0,0,0,0) 100%)',
        filter: 'blur(80px)',
        pointerEvents: 'none',
        zIndex: 0,
        transition: 'opacity 1s ease',
        opacity: 0,
        mixBlendMode: 'screen',
      }}
    />
  );
}
