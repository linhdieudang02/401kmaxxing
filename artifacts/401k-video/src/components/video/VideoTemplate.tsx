import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useVideoPlayer } from '@/lib/video';
import { Scene1 } from './video_scenes/Scene1';
import { Scene2 } from './video_scenes/Scene2';
import { Scene3 } from './video_scenes/Scene3';
import { Scene4 } from './video_scenes/Scene4';
import { Scene5 } from './video_scenes/Scene5';
import { Scene6 } from './video_scenes/Scene6';
import logoSrc from "@assets/401kmaxxing_logo_1778636656737.png";

export const SCENE_DURATIONS: Record<string, number> = {
  hook: 3500,
  onboarding: 4000,
  regime: 5000,
  optimization: 5000,
  signals: 4000,
  outro: 4500,
};

const SCENE_COMPONENTS: Record<string, React.ComponentType> = {
  hook: Scene1,
  onboarding: Scene2,
  regime: Scene3,
  optimization: Scene4,
  signals: Scene5,
  outro: Scene6,
};

const SCENE_START_SEC: Record<string, number> = (() => {
  const out: Record<string, number> = {};
  let cumulativeMs = 0;
  for (const [key, ms] of Object.entries(SCENE_DURATIONS)) {
    out[key] = cumulativeMs / 1000;
    cumulativeMs += ms;
  }
  return out;
})();

const DARK_SCENES = new Set([0, 2, 4, 5]);

export default function VideoTemplate() {
  const { currentScene, currentSceneKey } = useVideoPlayer({ durations: SCENE_DURATIONS });
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const SceneComponent = SCENE_COMPONENTS[currentSceneKey];
  const isDark = DARK_SCENES.has(currentScene);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = 0.45;
    const targetTime = SCENE_START_SEC[currentSceneKey] ?? 0;
    if (Math.abs(audio.currentTime - targetTime) > 0.18) {
      audio.currentTime = targetTime;
    }
    audio.play().catch(() => {});
  }, [currentSceneKey]);

  return (
    <>
      <div
        className="relative w-full h-screen overflow-hidden font-body"
        style={{ backgroundColor: '#1C0F2E' }}
      >
        {/* Persistent background — animates between dark/light per scene */}
        <motion.div
          className="absolute inset-0 z-0"
          initial={{ backgroundColor: '#1C0F2E' }}
          animate={{ backgroundColor: isDark ? '#1C0F2E' : '#F0EBF8' }}
          transition={{ duration: 0.9, ease: [0.4, 0, 0.2, 1] }}
        />

        {/* Persistent ambient glow blobs */}
        <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
          <motion.div
            className="absolute rounded-full blur-[80px]"
            style={{ width: '60vw', height: '60vw', top: '-10vh', left: '-10vw' }}
            animate={{
              backgroundColor: isDark ? 'rgba(255,61,143,0.18)' : 'rgba(255,61,143,0.08)',
              x: [0, 80, 0],
              y: [0, 40, 0],
            }}
            transition={{ x: { duration: 14, repeat: Infinity, ease: 'easeInOut' }, y: { duration: 18, repeat: Infinity, ease: 'easeInOut' }, backgroundColor: { duration: 0.9 } }}
          />
          <motion.div
            className="absolute rounded-full blur-[100px]"
            style={{ width: '50vw', height: '50vw', bottom: '-5vh', right: '-10vw' }}
            animate={{
              backgroundColor: isDark ? 'rgba(100,60,200,0.22)' : 'rgba(200,180,240,0.18)',
              x: [0, -60, 0],
              y: [0, -30, 0],
            }}
            transition={{ x: { duration: 16, repeat: Infinity, ease: 'easeInOut' }, y: { duration: 12, repeat: Infinity, ease: 'easeInOut' }, backgroundColor: { duration: 0.9 } }}
          />
        </div>

        {/* Persistent pink accent line — transforms across scenes */}
        <motion.div
          className="absolute z-10 h-[2px] bg-accent rounded-full"
          animate={{
            width: ['8vw', '12vw', '6vw', '15vw', '10vw', '20vw'][currentScene] ?? '10vw',
            left: ['8vw', '5vw', '10vw', '7vw', '25vw', '40vw'][currentScene] ?? '8vw',
            top: ['88vh', '10vh', '87vh', '12vh', '89vh', '50vh'][currentScene] ?? '88vh',
            opacity: currentScene === 5 ? 0 : 0.8,
          }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        />

        {/* Persistent floating square motif */}
        <motion.div
          className="absolute z-10 border border-accent/30 rounded-xl"
          animate={{
            width: ['6vw', '4vw', '8vw', '5vw', '3vw', '10vw'][currentScene] ?? '6vw',
            height: ['6vw', '4vw', '8vw', '5vw', '3vw', '10vw'][currentScene] ?? '6vw',
            right: ['5vw', '8vw', '5vw', '3vw', '6vw', '45vw'][currentScene] ?? '5vw',
            bottom: ['15vh', '20vh', '12vh', '18vh', '14vh', '45vh'][currentScene] ?? '15vh',
            rotate: [0, 20, 45, 10, 60, 90][currentScene] ?? 0,
            opacity: 0.5,
          }}
          transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
        />

        {/* Persistent logo badge */}
        <motion.div
          className="absolute top-5 left-6 z-50 rounded-xl overflow-hidden shadow-lg"
          style={{ width: '8vw', maxWidth: '120px', minWidth: '72px' }}
          animate={{ opacity: currentScene === 5 ? 0 : 1 }}
          transition={{ duration: 0.5 }}
        >
          <img src={logoSrc} className="w-full h-auto object-contain" />
        </motion.div>

        {/* Scene foreground — only scene-specific content mounts/unmounts here */}
        <AnimatePresence mode="popLayout">
          {SceneComponent && <SceneComponent key={currentSceneKey} />}
        </AnimatePresence>
      </div>

      <audio
        ref={audioRef}
        src={`${import.meta.env.BASE_URL}audio/bg_music.mp3`}
        preload="auto"
        autoPlay
      />
    </>
  );
}
