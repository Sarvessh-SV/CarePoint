import React from 'react';
import { Activity, Stethoscope } from 'lucide-react';
import { cn } from '@/lib/utils';

interface LogoProps {
  className?: string;
  iconClassName?: string;
  textClassName?: string;
  showText?: boolean;
}

export function Logo({ className, iconClassName, textClassName, showText = true }: LogoProps) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div className="relative flex items-center justify-center w-8 h-8 md:w-10 md:h-10 rounded-xl bg-blue-50 dark:bg-blue-900/20 text-primary shrink-0">
        <Stethoscope className={cn("w-5 h-5 md:w-6 md:h-6 absolute -translate-x-0.5", iconClassName)} />
        <div className="absolute right-0.5 bottom-0.5 md:right-1 md:bottom-1 bg-background rounded-full p-0.5">
          <Activity className={cn("w-3 h-3 md:w-3.5 md:h-3.5 text-primary", iconClassName)} strokeWidth={3} />
        </div>
      </div>
      {showText && (
        <span className={cn("font-bold text-lg md:text-xl tracking-tight text-foreground", textClassName)}>
          Care<span className="text-primary">Point</span>
        </span>
      )}
    </div>
  );
}
