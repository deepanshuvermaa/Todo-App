import React from 'react';
import { motion } from 'framer-motion';
import BrandMark from '@/components/BrandMark';

const LoadingScreen = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F5F4F0] dark:bg-[#09090B]">
      <div className="flex flex-col items-center gap-4 text-center">
        <motion.div
          animate={{ scale: [0.96, 1.03, 0.96], opacity: [0.85, 1, 0.85] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
        >
          <BrandMark size={52} />
        </motion.div>
        <div className="space-y-1">
          <p className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            LIFE Workspace
          </p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono">
            Initializing local vault...
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoadingScreen;
