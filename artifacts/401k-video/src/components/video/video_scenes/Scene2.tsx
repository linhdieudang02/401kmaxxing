import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

export function Scene2() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 300),
      setTimeout(() => setPhase(2), 1000),
      setTimeout(() => setPhase(3), 1800),
      setTimeout(() => setPhase(4), 2600),
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  const profiles = [
    { title: "Conservative", desc: "Capital preservation", color: "bg-lavender" },
    { title: "Moderate", desc: "Balanced growth", color: "bg-primary text-white" },
    { title: "Aggressive", desc: "Maximum return", color: "bg-accent text-white" },
  ];

  return (
    <motion.div 
      className="absolute inset-0 flex flex-col items-center justify-center overflow-hidden"
      initial={{ opacity: 0, y: '20vh' }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: '-20vw' }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="absolute inset-0 z-0 opacity-10">
        <img 
          src={`${import.meta.env.BASE_URL}images/light-finance.png`} 
          className="w-full h-full object-cover"
        />
      </div>

      <motion.div 
        className="relative z-10 flex flex-col items-center w-full max-w-[80vw]"
      >
        <motion.h2 
          className="text-[4vw] font-display font-extrabold text-primary mb-12 text-center"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: phase >= 1 ? 1 : 0, y: phase >= 1 ? 0 : -20 }}
          transition={{ type: 'spring', stiffness: 200, damping: 20 }}
        >
          Take control in <span className="text-accent">3 steps</span>
        </motion.h2>

        <div className="flex gap-8 w-full justify-center">
          {profiles.map((p, i) => (
            <motion.div 
              key={p.title}
              className={`rounded-3xl p-8 shadow-xl flex-1 max-w-[20vw] border border-primary/10 ${p.color}`}
              initial={{ opacity: 0, y: 50, scale: 0.9 }}
              animate={{ 
                opacity: phase >= i + 2 ? 1 : 0, 
                y: phase >= i + 2 ? 0 : 50,
                scale: phase >= i + 2 ? (i === 1 ? 1.05 : 1) : 0.9
              }}
              transition={{ type: 'spring', stiffness: 250, damping: 20 }}
            >
              <div className="text-[1.8vw] font-bold mb-2">{p.title}</div>
              <div className="text-[1.2vw] opacity-80">{p.desc}</div>
              <div className="mt-6 h-2 w-12 bg-current opacity-30 rounded-full" />
            </motion.div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}
