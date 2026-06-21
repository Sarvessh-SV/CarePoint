'use client';

import React, { useEffect, useState } from 'react';
import { Timer } from 'lucide-react';

interface ConsultationTimerProps {
  startTime: string | null | undefined;
  className?: string;
  label?: string;
  averageConsultationTime?: number; // in minutes
}

export function ConsultationTimer({ startTime, className = '', label = 'Elapsed Time', averageConsultationTime }: ConsultationTimerProps) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!startTime) {
      setElapsed(0);
      return;
    }

    const calculateElapsed = () => {
      const startMs = new Date(startTime).getTime();
      const diffSecs = Math.max(0, Math.floor((Date.now() - startMs) / 1000));
      setElapsed(diffSecs);
    };

    // Run immediately
    calculateElapsed();

    const interval = setInterval(calculateElapsed, 1000);
    return () => clearInterval(interval);
  }, [startTime]);

  const formatTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  if (!startTime) return null;

  return (
    <div className={`flex flex-col items-center gap-2 ${className}`}>
      <div className="flex items-center gap-2 text-zinc-600 dark:text-zinc-400 font-semibold">
        <Timer className="w-5 h-5 animate-pulse text-violet-500" />
        <span>{label}:</span>
        <span className="font-mono text-xl text-zinc-900 dark:text-zinc-100 bg-zinc-100 dark:bg-zinc-800 px-3 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 shadow-sm">
          {formatTime(elapsed)}
        </span>
      </div>
      {averageConsultationTime && (
        <div className="text-sm font-medium mt-1">
          {elapsed > averageConsultationTime * 60 ? (
            <span className="text-orange-500 bg-orange-50 dark:bg-orange-950/30 px-2 py-1 rounded-md border border-orange-200 dark:border-orange-900/50">
              🟠 Taking Longer Than Average
            </span>
          ) : (
            <span className="text-emerald-500 bg-emerald-50 dark:bg-emerald-950/30 px-2 py-1 rounded-md border border-emerald-200 dark:border-emerald-900/50">
              🟢 On Track
            </span>
          )}
        </div>
      )}
    </div>
  );
}
