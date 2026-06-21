'use client';

import { useState, useEffect, useRef } from 'react';
import { Clock, ChevronUp, ChevronDown } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';

interface TimePickerProps {
  value: string; // "HH:mm" (24h format)
  onChange: (value: string) => void;
  label?: string;
}

export function TimePicker({ value, onChange, label }: TimePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Parse initial 24h value
  const parse24h = (val: string) => {
    const [hStr, mStr] = (val || '09:00').split(':');
    let h = parseInt(hStr, 10);
    const m = parseInt(mStr, 10);
    const period = h >= 12 ? 'PM' : 'AM';
    h = h % 12;
    h = h === 0 ? 12 : h;
    return { hour: h, minute: m, period };
  };

  const initialTime = parse24h(value);
  const [hour, setHour] = useState(initialTime.hour);
  const [minute, setMinute] = useState(initialTime.minute);
  const [period, setPeriod] = useState<string>(initialTime.period);
  const [mode, setMode] = useState<'hours' | 'minutes'>('hours');

  // Keep state synced with prop value
  useEffect(() => {
    const parsed = parse24h(value);
    setHour(parsed.hour);
    setMinute(parsed.minute);
    setPeriod(parsed.period);
  }, [value]);

  // Click outside to close
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Update parent value
  const updateTime = (newH: number, newM: number, newP: string) => {
    let h24 = newH;
    if (newP === 'PM' && newH !== 12) h24 += 12;
    if (newP === 'AM' && newH === 12) h24 = 0;
    const formatted = `${String(h24).padStart(2, '0')}:${String(newM).padStart(2, '0')}`;
    onChange(formatted);
  };

  const handleHourSelect = (h: number) => {
    setHour(h);
    updateTime(h, minute, period);
    // Switch to minutes mode after selecting hour
    setMode('minutes');
  };

  const handleMinuteSelect = (m: number) => {
    setMinute(m);
    updateTime(hour, m, period);
  };

  const togglePeriod = (p: string) => {
    setPeriod(p);
    updateTime(hour, minute, p);
  };

  const adjustMinute = (amount: number) => {
    let newM = minute + amount;
    if (newM >= 60) newM = 0;
    if (newM < 0) newM = 59;
    setMinute(newM);
    updateTime(hour, newM, period);
  };

  const adjustHour = (amount: number) => {
    let newH = hour + amount;
    if (newH > 12) newH = 1;
    if (newH < 1) newH = 12;
    setHour(newH);
    updateTime(newH, minute, period);
  };

  // Convert current selection to user-friendly display
  const displayTime = () => {
    return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')} ${period}`;
  };

  // Clock Hand angles
  const hourAngle = hour * 30; // 360 / 12 = 30 deg per hour
  const minuteAngle = minute * 6; // 360 / 60 = 6 deg per minute
  const activeAngle = mode === 'hours' ? hourAngle : minuteAngle;

  const hoursArray = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  const minutesArray = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

  return (
    <div className="relative inline-block w-full" ref={containerRef}>
      {label && <label className="text-xs font-semibold text-zinc-500 mb-1 block">{label}</label>}
      <Button
        type="button"
        variant="outline"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between h-10 px-3 py-2 text-sm border-zinc-200 dark:border-zinc-800 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-900 bg-white dark:bg-zinc-950 shadow-sm"
      >
        <span className="font-semibold">{displayTime()}</span>
        <Clock className="w-4 h-4 text-zinc-400" />
      </Button>

      {isOpen && (
        <Card className="absolute left-0 mt-2 p-4 w-72 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl rounded-2xl z-50 flex flex-col items-center">
          {/* Header - Digital Display */}
          <div className="flex items-center justify-between w-full pb-3 border-b border-zinc-100 dark:border-zinc-800 mb-4">
            <div className="flex items-center gap-1 font-mono text-2xl font-bold">
              {/* Hour Display */}
              <button
                type="button"
                onClick={() => setMode('hours')}
                className={`px-1.5 py-0.5 rounded-lg transition-colors ${mode === 'hours' ? 'bg-blue-500 text-white' : 'hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-850 dark:text-zinc-200'}`}
              >
                {String(hour).padStart(2, '0')}
              </button>
              <span className="text-zinc-400 animate-pulse">:</span>
              {/* Minute Display */}
              <button
                type="button"
                onClick={() => setMode('minutes')}
                className={`px-1.5 py-0.5 rounded-lg transition-colors ${mode === 'minutes' ? 'bg-blue-500 text-white' : 'hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-850 dark:text-zinc-200'}`}
              >
                {String(minute).padStart(2, '0')}
              </button>
            </div>
            
            {/* AM/PM selector */}
            <div className="flex bg-zinc-100 dark:bg-zinc-800 p-0.5 rounded-lg border">
              <button
                type="button"
                onClick={() => togglePeriod('AM')}
                className={`px-2 py-1 text-xs font-bold rounded-md transition-all ${period === 'AM' ? 'bg-white dark:bg-zinc-700 shadow-sm text-blue-600 dark:text-blue-400' : 'text-zinc-500'}`}
              >
                AM
              </button>
              <button
                type="button"
                onClick={() => togglePeriod('PM')}
                className={`px-2 py-1 text-xs font-bold rounded-md transition-all ${period === 'PM' ? 'bg-white dark:bg-zinc-700 shadow-sm text-blue-600 dark:text-blue-400' : 'text-zinc-500'}`}
              >
                PM
              </button>
            </div>
          </div>

          {/* Clock Dial Container */}
          <div className="relative w-48 h-48 rounded-full bg-zinc-50 dark:bg-zinc-950/80 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center mb-4 select-none">
            {/* Center Pivot Dot */}
            <div className="absolute w-2.5 h-2.5 rounded-full bg-blue-500 z-10" />

            {/* Clock Hand */}
            <div
              className="absolute bottom-1/2 left-[calc(50%-1px)] w-[2px] bg-blue-500 origin-bottom z-0 transition-transform duration-200"
              style={{
                height: mode === 'hours' ? '54px' : '64px',
                transform: `rotate(${activeAngle}deg)`,
              }}
            />

            {/* Circular Items */}
            {mode === 'hours' ? (
              hoursArray.map((h, i) => {
                const angle = (i * 30 * Math.PI) / 180;
                const radius = 62; // distance from center
                const x = radius * Math.sin(angle);
                const y = -radius * Math.cos(angle);
                const isSelected = hour === h;

                return (
                  <button
                    key={h}
                    type="button"
                    onClick={() => handleHourSelect(h)}
                    style={{
                      transform: `translate(${x}px, ${y}px)`,
                    }}
                    className={`absolute w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                      isSelected
                        ? 'bg-blue-500 text-white font-extrabold shadow-md'
                        : 'text-zinc-650 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-800'
                    }`}
                  >
                    {h}
                  </button>
                );
              })
            ) : (
              minutesArray.map((m, i) => {
                const angle = (i * 30 * Math.PI) / 180;
                const radius = 66;
                const x = radius * Math.sin(angle);
                const y = -radius * Math.cos(angle);
                // Highlight nearest 5 minutes
                const isSelected = Math.round(minute / 5) * 5 === m || (minute === 59 && m === 0);

                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => handleMinuteSelect(m)}
                    style={{
                      transform: `translate(${x}px, ${y}px)`,
                    }}
                    className={`absolute w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold transition-all ${
                      isSelected
                        ? 'bg-blue-500 text-white font-extrabold shadow-md'
                        : 'text-zinc-605 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-800'
                    }`}
                  >
                    {String(m).padStart(2, '0')}
                  </button>
                );
              })
            )}
          </div>

          {/* Fine Tuning Controls */}
          <div className="flex items-center justify-between w-full border-t border-zinc-150 dark:border-zinc-800 pt-3">
            <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Fine Tune</span>
            <div className="flex gap-2">
              <div className="flex flex-col items-center border rounded-lg bg-zinc-50 dark:bg-zinc-950 px-1 py-0.5">
                <span className="text-[9px] text-zinc-500 font-bold uppercase">Hour</span>
                <div className="flex gap-1 items-center mt-0.5">
                  <button type="button" onClick={() => adjustHour(-1)} className="p-0.5 hover:bg-zinc-200 dark:hover:bg-zinc-800 rounded"><ChevronDown className="w-3.5 h-3.5" /></button>
                  <span className="text-xs font-bold w-4 text-center">{hour}</span>
                  <button type="button" onClick={() => adjustHour(1)} className="p-0.5 hover:bg-zinc-200 dark:hover:bg-zinc-800 rounded"><ChevronUp className="w-3.5 h-3.5" /></button>
                </div>
              </div>
              <div className="flex flex-col items-center border rounded-lg bg-zinc-50 dark:bg-zinc-950 px-1 py-0.5">
                <span className="text-[9px] text-zinc-500 font-bold uppercase">Min</span>
                <div className="flex gap-1 items-center mt-0.5">
                  <button type="button" onClick={() => adjustMinute(-1)} className="p-0.5 hover:bg-zinc-200 dark:hover:bg-zinc-800 rounded"><ChevronDown className="w-3.5 h-3.5" /></button>
                  <span className="text-xs font-bold w-4 text-center">{minute}</span>
                  <button type="button" onClick={() => adjustMinute(1)} className="p-0.5 hover:bg-zinc-200 dark:hover:bg-zinc-800 rounded"><ChevronUp className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
