'use client';

import { useEffect, useState, useRef } from 'react';
import { useParams } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { useClinicQueue } from '@/lib/clinic-queue-store';
import { ConsultationTimer } from '@/components/ConsultationTimer';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { Button } from '@/components/ui/button';
import { Volume2, VolumeX, Wifi, WifiOff, Clock, Users, Stethoscope, UserRound, BadgeCheck, Bell, Megaphone, Sofa } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { motion, AnimatePresence } from 'framer-motion';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export default function ScopedPatientQueueDisplay() {
  const params = useParams();
  const clinicId = params.clinicId as string;
  const { t, i18n } = useTranslation();
  const { state, isLoaded, isConnected } = useClinicQueue(clinicId);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [clinicName, setClinicName] = useState('CarePoint');
  const [clinicDetails, setClinicDetails] = useState<any>({});
  const prevTokensRef = useRef<Record<string, string>>({});

  // Live Clock
  const [currentTime, setCurrentTime] = useState<Date | null>(null);
  useEffect(() => {
    setCurrentTime(new Date());
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  const activeTimezone = clinicDetails?.timezone || (state as any)?.timezone || 'Asia/Kolkata';
  const timeStr = currentTime ? currentTime.toLocaleTimeString('en-US', { timeZone: activeTimezone, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }) : '';
  const dateStr = currentTime ? currentTime.toLocaleDateString('en-US', { timeZone: activeTimezone, day: 'numeric', month: 'short', year: 'numeric' }) : '';

  useEffect(() => {
    if (!clinicId) return;
    fetch(`${API_URL}/api/clinics/${clinicId}`)
      .then(res => res.json())
      .then(data => {
        if (data.name) setClinicName(data.name);
        setClinicDetails(data);
      })
      .catch(console.error);
  }, [clinicId]);

  useEffect(() => {
    if (!isLoaded || !audioEnabled) return;

    const currentTokens: Record<string, string> = {};
    state.patients.filter(p => p.status === 'in_consultation').forEach(p => {
      currentTokens[p.id] = p.token;
    });

    // Check for newly called tokens
    Object.entries(currentTokens).forEach(([id, token]) => {
      if (prevTokensRef.current[id] !== token) {
        const text = t('queue.pleaseProceed', { token: token });
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = i18n.language;
        utterance.rate = 0.85;
        window.speechSynthesis.speak(utterance);
      }
    });

    prevTokensRef.current = currentTokens;
  }, [state.patients, isLoaded, audioEnabled, t, i18n.language]);

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
          className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  const waitingPatients = state.patients.filter(p => p.status === 'waiting');
  // Only display upcoming waiting patients, sorting by emergency then time is handled by backend
  const upcomingTokens = waitingPatients.slice(0, 6);
  
  const activeDoctors = state.doctors.filter(d => d.status === 'available' || state.patients.some(p => p.doctorId === d._id));

  return (
    <div className="min-h-screen bg-black text-white flex flex-col relative overflow-hidden">
      {/* Background glow effects */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-blue-500/10 blur-[150px] rounded-full pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-purple-500/10 blur-[150px] rounded-full pointer-events-none" />

      {/* Reconnecting Overlay */}
      <AnimatePresence>
        {!isConnected && isLoaded && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center"
          >
            <div className="text-center p-12 bg-zinc-900 border border-red-900/50 rounded-3xl shadow-2xl">
              <WifiOff className="w-20 h-20 mx-auto mb-6 text-red-400" />
              <h2 className="text-3xl font-bold text-red-300 mb-3">Connection Lost</h2>
              <p className="text-zinc-400">Reconnecting to live queue...</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <header className="flex justify-between items-center p-6 lg:p-10 z-10">
        <div className="flex items-center gap-4">
          <div className="flex flex-col">
            <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-zinc-100 flex items-center gap-3">
              <Logo showText={false} className="scale-110" />
              {clinicName}
            </h1>
            <div className="flex items-center gap-3 ml-12">
              <p className="text-xs text-zinc-500 tracking-wider uppercase">Live Queue Display</p>
              {clinicDetails?.contactNumber && (
                <a href={`tel:${clinicDetails.contactNumber}`} className="text-[11px] font-medium text-blue-400 hover:text-blue-300 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20 transition-colors">
                  📞 {clinicDetails.contactNumber}
                </a>
              )}
            </div>
          </div>
          <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold ${isConnected ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
            {isConnected ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            {isConnected ? 'Live' : 'Offline'}
          </div>
        </div>
        <div className="flex items-center gap-6">
          <div className="hidden lg:flex flex-col items-end">
            <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">{dateStr}</div>
            <div className="text-xl font-black font-mono text-zinc-100 leading-none mt-0.5">{timeStr}</div>
            <div className="text-[9px] font-semibold text-zinc-500 mt-1">🌍 {activeTimezone}</div>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setAudioEnabled(!audioEnabled)}
              className={`p-3 rounded-full transition-colors ${audioEnabled ? 'bg-zinc-800 text-green-400' : 'bg-red-500/20 text-red-400'}`}
            >
              {audioEnabled ? <Volume2 className="w-6 h-6" /> : <VolumeX className="w-6 h-6" />}
            </button>
            <LanguageSwitcher />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col lg:flex-row p-6 lg:p-10 gap-8 z-10 overflow-hidden">
        
        {/* Left Side: Doctors on Duty & Now Serving Grid */}
        <div className="flex-[2] flex flex-col gap-6 overflow-y-auto pr-2 custom-scrollbar">
          
          <h2 className="text-2xl font-bold text-zinc-400 tracking-widest uppercase mb-2 flex items-center gap-3 font-mono">
            <Stethoscope className="w-6 h-6" /> Now Serving
          </h2>

          {activeDoctors.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 bg-zinc-900/30 rounded-3xl border border-zinc-800 border-dashed">
              <Stethoscope className="w-16 h-16 text-zinc-700 mb-4" />
              <div className="text-xl font-medium text-zinc-500">No Doctors Currently on Duty</div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {activeDoctors.map(doc => {
                const docPatients = state.patients.filter(p => p.doctorId === doc._id);
                const currentPatient = docPatients.find(p => p.status === 'in_consultation');
                const docWaitingCount = docPatients.filter(p => p.status === 'waiting').length;

                return (
                  <div key={doc._id} className="bg-zinc-900/60 backdrop-blur-md border border-zinc-800 rounded-3xl overflow-hidden flex flex-col">
                    {/* Doctor Header */}
                    <div className="bg-zinc-800/80 p-5 flex items-start justify-between border-b border-zinc-700/50">
                      <div>
                        <h3 className="text-xl font-bold text-white flex items-center gap-2.5">
                          <UserRound className="w-5 h-5 text-blue-400" /> {doc.name}
                        </h3>
                        <p className="text-xs text-zinc-400 font-medium">{doc.specialization} • Rm {doc.roomNumber}</p>
                        <p className="text-[10px] text-zinc-500 mt-1 flex items-center gap-1.5"><Clock className="w-3 h-3"/> {doc.consultationHours} ({activeTimezone})</p>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        {doc.status === 'available' ? (
                          <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[11px] font-semibold border border-emerald-500/20">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Available
                          </div>
                        ) : doc.status === 'break' ? (
                          <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-yellow-500/20 text-yellow-400 text-[11px] font-semibold border border-yellow-500/20">
                            🟡 On Break
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-red-500/20 text-red-400 text-[11px] font-semibold border border-red-500/20">
                            🔴 Unavailable
                          </div>
                        )}
                        <div className="text-[10px] text-zinc-500 bg-zinc-900 px-2 py-0.5 rounded-md">
                          Est {doc.averageConsultationTime}m/pt
                        </div>
                      </div>
                    </div>

                    {/* Current Patient View */}
                    <div className="p-8 flex-1 flex flex-col items-center justify-center relative min-h-[220px]">
                      {currentPatient ? (
                        <AnimatePresence mode="wait">
                          <motion.div
                            key={currentPatient.id}
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            className="w-full text-center"
                          >
                            <div className={`text-6xl lg:text-7xl font-black mb-2 tracking-tight ${currentPatient.isEmergency ? 'text-red-500 drop-shadow-[0_0_20px_rgba(239,68,68,0.5)]' : 'text-white'}`}>
                              {currentPatient.token}
                            </div>
                            <div className={`text-xl font-semibold ${currentPatient.isEmergency ? 'text-red-400' : 'text-zinc-300'}`}>
                              {currentPatient.name}
                            </div>
                            {currentPatient.isEmergency && (
                              <div className="mt-3 inline-flex items-center text-[11px] font-bold text-red-500 bg-red-500/10 px-3 py-1 rounded-full border border-red-500/20 animate-pulse">
                                🚨 Priority Case
                              </div>
                            )}
                            <div className="mt-5 flex justify-center">
                              <ConsultationTimer
                                startTime={currentPatient.consultationStartTime}
                                averageConsultationTime={doc.averageConsultationTime}
                                className={`text-xs px-3.5 py-1.5 rounded-xl bg-zinc-950/80 border shadow-lg ${currentPatient.isEmergency ? 'border-red-900/50 text-red-400' : 'border-zinc-800 text-zinc-400'}`}
                              />
                            </div>
                          </motion.div>
                        </AnimatePresence>
                      ) : (
                        <div className="w-full max-w-sm flex flex-col items-center justify-center space-y-2 opacity-95 bg-zinc-900/50 rounded-2xl border border-zinc-800 p-6 text-center my-auto">
                          <BadgeCheck className="w-12 h-12 text-blue-400 mb-1" />
                          <div className="text-lg font-bold text-zinc-200">Doctor Available</div>
                          <div className="text-zinc-400 text-xs">Waiting for next consultation</div>
                          <div className="text-xs font-bold text-blue-400 mt-3 bg-blue-500/10 px-3.5 py-1 rounded-full border border-blue-500/20">{docWaitingCount} in queue</div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Side: Upcoming Global Queue List */}
        <div className="flex-1 max-w-md flex flex-col bg-zinc-900/40 backdrop-blur-md border border-zinc-800 rounded-3xl overflow-hidden">
          <div className="p-6 bg-zinc-800/50 border-b border-zinc-800 flex justify-between items-center">
            <h3 className="text-xl font-bold text-zinc-200">
              {t('queue.upcoming')}
            </h3>
            <div className="flex items-center gap-2 text-xs text-zinc-400 bg-zinc-900 px-3 py-1 rounded-full border border-zinc-700">
              <Users className="w-3.5 h-3.5" /> {waitingPatients.length} Waiting
            </div>
          </div>
          
          <div className="flex-1 p-6 flex flex-col gap-4 overflow-y-auto custom-scrollbar">
            <AnimatePresence>
              {upcomingTokens.map((patient, i) => (
                <motion.div
                  key={patient.id}
                  initial={{ opacity: 0, x: 50 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -50 }}
                  transition={{ delay: i * 0.1 }}
                  className={`flex items-center justify-between p-4 rounded-2xl border ${patient.isEmergency ? 'bg-red-950/30 border-red-900/50 shadow-[0_0_15px_rgba(239,68,68,0.1)]' : 'bg-zinc-800/40 border-zinc-700/50'}`}
                >
                  <div className="flex items-center gap-4 w-full">
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${patient.isEmergency ? 'bg-red-900 text-red-300' : 'bg-zinc-700 text-zinc-300'}`}>
                      {patient.queuePosition}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className={`text-xl font-bold flex flex-wrap items-center gap-1.5 ${patient.isEmergency ? 'text-red-400' : 'text-white'}`}>
                        {patient.token}
                        {patient.isEmergency && <span className="text-[9px] uppercase font-black tracking-wider bg-red-500 text-white px-1.5 py-0.5 rounded-sm">🚨 Priority</span>}
                      </div>
                      {patient.doctorInfo && (
                        <div className="text-[11px] font-medium text-zinc-400 mt-0.5 flex items-center gap-1">
                          <UserRound className="w-3 h-3 text-blue-400" /> {patient.doctorInfo.name}
                        </div>
                      )}
                      <div className="mt-2 text-[10px] w-full pr-4">
                        <div className="flex justify-between text-zinc-500 mb-0.5">
                          <span>Queue Progress</span>
                          <span>Pos {patient.queuePosition} / {patient.totalWaitingForDoctor || Math.max(patient.queuePosition || 1, 1)}</span>
                        </div>
                        <div className="w-full h-1 bg-zinc-700/50 rounded-full overflow-hidden">
                          <div className="h-full bg-blue-500 rounded-full" style={{ width: `${Math.max(5, 100 - ((patient.queuePosition! - 1) / Math.max(patient.totalWaitingForDoctor || 1, 1) * 100))}%` }}></div>
                        </div>
                      </div>
                      {patient.queuePosition === 1 && (
                        <div className="mt-2 text-[10px] font-bold text-yellow-500 animate-pulse flex items-center gap-1">
                          <Bell className="w-3 h-3" /> You're Next
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="text-right shrink-0 bg-zinc-950/50 px-3 py-1.5 rounded-xl border border-zinc-800">
                    <div className="text-[9px] text-zinc-500 uppercase tracking-widest mb-0.5">Wait Time</div>
                    <div className="text-base font-mono font-semibold text-zinc-300">~{patient.estimatedWaitTime}<span className="text-xs">m</span></div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            {upcomingTokens.length === 0 && (
              <div className="flex-1 flex flex-col items-center justify-center text-zinc-500 space-y-4 py-12">
                <Sofa className="w-16 h-16 opacity-50 mb-2" />
                <div className="text-lg font-medium">Waiting room is empty</div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Audio Setup Overlay if not enabled */}
      {!audioEnabled && (
        <div
          className="absolute inset-0 z-40 bg-black/80 backdrop-blur-sm flex items-center justify-center cursor-pointer"
          onClick={() => setAudioEnabled(true)}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-zinc-900 border border-zinc-800 p-8 rounded-3xl text-center max-w-md shadow-2xl"
          >
            <Volume2 className="w-16 h-16 mx-auto mb-6 text-zinc-400" />
            <h2 className="text-2xl font-bold mb-4">{t('queue.enableAudio')}</h2>
            <p className="text-zinc-400 mb-8">
              Tap anywhere to enable voice announcements for token calls.
            </p>
            <Button size="lg" className="w-full text-lg h-14 rounded-xl">
              Enable Audio & Start
            </Button>
          </motion.div>
        </div>
      )}
      {state.announcement && (
        <div className="bg-red-500 text-white font-bold py-3 overflow-hidden whitespace-nowrap z-50 fixed bottom-0 left-0 right-0 border-t-2 border-red-700 shadow-[0_-5px_15px_rgba(239,68,68,0.2)] flex items-center">
           <div className="animate-[marquee_20s_linear_infinite] inline-flex items-center gap-12 text-lg">
             <span className="flex items-center gap-2"><Megaphone className="w-5 h-5" /> {state.announcement}</span>
             <span className="flex items-center gap-2"><Megaphone className="w-5 h-5" /> {state.announcement}</span>
             <span className="flex items-center gap-2"><Megaphone className="w-5 h-5" /> {state.announcement}</span>
           </div>
        </div>
      )}
    </div>
  );
}
