'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { useClinicQueue } from '@/lib/clinic-queue-store';
import { ConsultationTimer } from '@/components/ConsultationTimer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { TimePicker } from '@/components/TimePicker';
import { LogOut, UserPlus, Play, CheckCircle2, WifiOff, XCircle, BarChart3, Stethoscope, Activity, Settings, UserCircle, Users, Megaphone, Plus, PlusCircle } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';

const formatActionBadge = (type: string) => {
  switch (type) {
    case 'CONSULTATION_COMPLETED': return { icon: '✅', label: 'Consultation Completed', bg: 'bg-emerald-50 dark:bg-emerald-950/30', border: 'border-emerald-200 dark:border-emerald-800', text: 'text-emerald-700 dark:text-emerald-400' };
    case 'EMERGENCY_ADDED': return { icon: '🚨', label: 'Emergency Added', bg: 'bg-red-50 dark:bg-red-950/30', border: 'border-red-200 dark:border-red-800', text: 'text-red-700 dark:text-red-400' };
    case 'EMERGENCY_INSERT': return { icon: '🚨', label: 'Emergency Inserted', bg: 'bg-red-50 dark:bg-red-950/30', border: 'border-red-200 dark:border-red-800', text: 'text-red-700 dark:text-red-400' };
    case 'CONSULTATION_STARTED': return { icon: '⏱', label: 'Consultation Started', bg: 'bg-blue-50 dark:bg-blue-950/30', border: 'border-blue-200 dark:border-blue-800', text: 'text-blue-700 dark:text-blue-400' };
    case 'PATIENT_CHECKED_IN': return { icon: '✔', label: 'Patient Checked In', bg: 'bg-emerald-50 dark:bg-emerald-950/30', border: 'border-emerald-200 dark:border-emerald-800', text: 'text-emerald-700 dark:text-emerald-400' };
    case 'PATIENT_ADDED': return { icon: '📝', label: 'Patient Added', bg: 'bg-zinc-100 dark:bg-zinc-800/50', border: 'border-zinc-200 dark:border-zinc-700', text: 'text-zinc-700 dark:text-zinc-300' };
    case 'PATIENT_SKIPPED': return { icon: '⏭', label: 'Patient Skipped', bg: 'bg-orange-50 dark:bg-orange-950/30', border: 'border-orange-200 dark:border-orange-800', text: 'text-orange-700 dark:text-orange-400' };
    case 'CALL_NEXT': return { icon: '📢', label: 'Call Next', bg: 'bg-purple-50 dark:bg-purple-950/30', border: 'border-purple-200 dark:border-purple-800', text: 'text-purple-700 dark:text-purple-400' };
    default: 
      const label = type.replace(/_/g, ' ').replace(/\w\S*/g, (txt) => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase());
      return { icon: '📌', label, bg: 'bg-zinc-100 dark:bg-zinc-800/50', border: 'border-zinc-200 dark:border-zinc-700', text: 'text-zinc-700 dark:text-zinc-300' };
  }
};

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export default function ScopedReceptionistDashboard() {
  const params = useParams();
  const router = useRouter();
  const clinicId = params.clinicId as string;
  const { t } = useTranslation();
  
  // Scoped authorization check
  useEffect(() => {
    if (!clinicId) return;
    const hasAccess = sessionStorage.getItem(`carepoint_clinic_access_${clinicId}`);
    if (!hasAccess) {
      toast.error('Session expired or access denied.');
      router.push('/access-clinic');
    }
  }, [clinicId, router]);

  const { 
    state, 
    isLoaded, 
    isConnected, 
    addPatient, 
    completeConsultation, 
    callNext, 
    skipPatient, 
    recallPatient, 
    updateCheckInStatus, 
    setAnnouncement 
  } = useClinicQueue(clinicId);
  
  const [activeTab, setActiveTab] = useState<'queue' | 'doctors' | 'insights' | 'settings'>('queue');
  const [loading, setLoading] = useState(false);
  const [clinicDetails, setClinicDetails] = useState<any>({});
  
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

  // Settings Form
  const [settingName, setSettingName] = useState('');
  const [settingReceptionist, setSettingReceptionist] = useState('');
  const [settingType, setSettingType] = useState('');
  const [settingPin, setSettingPin] = useState('');
  const [settingTimezone, setSettingTimezone] = useState('');
  const [settingContact, setSettingContact] = useState('');

  useEffect(() => {
    if (clinicDetails && Object.keys(clinicDetails).length > 0) {
      setSettingName(clinicDetails.name || '');
      setSettingReceptionist(clinicDetails.receptionistName || '');
      setSettingType(clinicDetails.clinicType || 'Clinic');
      setSettingPin(clinicDetails.pin || '');
      setSettingTimezone(clinicDetails.timezone || 'Asia/Kolkata');
      setSettingContact(clinicDetails.contactNumber || '');
    }
  }, [clinicDetails]);

  // Patient Form
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [isEmergency, setIsEmergency] = useState(false);
  const [selectedDoctorId, setSelectedDoctorId] = useState<string>('');

  // Doctor Form
  const [docName, setDocName] = useState('');
  const [docDesignation, setDocDesignation] = useState('');
  const [docSpecialization, setDocSpecialization] = useState('');
  const [docStart, setDocStart] = useState('09:00');
  const [docEnd, setDocEnd] = useState('17:00');
  const [docRoom, setDocRoom] = useState('');
  const [docDuration, setDocDuration] = useState(5);

  // Announcement
  const [announcementText, setAnnouncementText] = useState('');

  // Insights
  const [analytics, setAnalytics] = useState<any>(null);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);

  useEffect(() => {
    if (!clinicId) return;
    fetch(`${API_URL}/api/clinics/${clinicId}`)
      .then(res => res.json())
      .then(data => setClinicDetails(data))
      .catch(console.error);
  }, [clinicId]);

  useEffect(() => {
    if (!clinicId) return;
    if (activeTab === 'insights') {
      fetch(`${API_URL}/api/clinics/${clinicId}/analytics`).then(res => res.json()).then(setAnalytics).catch(console.error);
      fetch(`${API_URL}/api/clinics/${clinicId}/audit-logs`).then(res => res.json()).then(setAuditLogs).catch(console.error);
    }
  }, [activeTab, clinicId]);

  const playBeep = (isEmergencyAlert: boolean = false) => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const playTone = (freq: number, startTime: number, duration: number) => {
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        oscillator.type = 'sine';
        oscillator.frequency.value = freq;
        gainNode.gain.setValueAtTime(0.1, startTime);
        oscillator.start(startTime);
        oscillator.stop(startTime + duration);
      };
      
      const now = audioCtx.currentTime;
      if (isEmergencyAlert) {
        playTone(900, now, 0.15);
        playTone(900, now + 0.25, 0.15);
      } else {
        playTone(880, now, 0.15);
      }
    } catch (e) {
      console.error('AudioContext error:', e);
    }
  };

  const handleCallNext = async (doctorId: string) => {
    if (loading || !isConnected) return;
    setLoading(true);
    try {
      const res: any = await callNext(doctorId);
      if (res && res.queueEmpty) {
        toast.success('✅ No more patients waiting for this doctor.');
      } else {
        playBeep(res?.isEmergency);
      }
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : 'Failed to call next patient.');
    } finally {
      setLoading(false);
    }
  };

  const handleComplete = async (doctorId: string) => {
    if (loading || !isConnected) return;
    setLoading(true);
    try {
      const res: any = await completeConsultation(doctorId);
      if (res && res.duration) {
        const mins = Math.floor(res.duration / 60);
        const secs = res.duration % 60;
        toast.success(`Consultation Completed\nPatient: ${res.token}\nDuration: ${mins}m ${secs}s`, { duration: 6000 });
      } else {
        toast.success('Consultation completed');
      }
    } catch (error) {
      console.error(error);
      toast.error('Failed to complete consultation.');
    } finally {
      setLoading(false);
    }
  };

  const handleSkipPatient = async (token: string) => {
    if (loading || !isConnected) return;
    if (!window.confirm(`Are you sure you want to skip token ${token}?`)) return;
    setLoading(true);
    try {
      await skipPatient(token);
    } catch (error) {
      console.error(error);
      toast.error('Failed to skip patient.');
    } finally {
      setLoading(false);
    }
  };

  const handleRecall = async (token: string) => {
    if (loading || !isConnected) return;
    setLoading(true);
    try {
      await recallPatient(token);
      toast.success('Patient recalled successfully');
    } catch (error) {
      console.error(error);
      toast.error('Failed to recall patient.');
    } finally {
      setLoading(false);
    }
  };

  const handleSetAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || !isConnected) return;
    setLoading(true);
    try {
      await setAnnouncement(announcementText);
      toast.success('Announcement broadcasted successfully');
      setAnnouncementText('');
    } catch (error) {
      console.error(error);
      toast.error('Failed to set announcement.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddPatient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !selectedDoctorId || loading || !isConnected) return;
    setLoading(true);
    try {
      await addPatient(name, phone, isEmergency, selectedDoctorId);
      playBeep(isEmergency);
      setName('');
      setPhone('');
      setIsEmergency(false);
      setSelectedDoctorId('');
      toast.success('Patient added to queue');
    } catch (error) {
      console.error(error);
      toast.error('Failed to add patient.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docName.trim() || loading) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/clinics/${clinicId}/doctors`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: docName,
          designation: docDesignation,
          specialization: docSpecialization,
          consultationStart: docStart,
          consultationEnd: docEnd,
          roomNumber: docRoom,
          averageConsultationTime: docDuration
        })
      });
      if (!res.ok) throw new Error('Failed to add doctor');
      setDocName(''); setDocDesignation(''); setDocSpecialization(''); setDocStart('09:00'); setDocEnd('17:00'); setDocRoom(''); setDocDuration(5);
      toast.success('Doctor added successfully');
    } catch (err) {
      toast.error('Failed to add doctor');
    } finally {
      setLoading(false);
    }
  };

  const updateDoctorStatus = async (id: string, status: string) => {
    try {
      const res = await fetch(`${API_URL}/api/clinics/${clinicId}/doctors/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      if (!res.ok) throw new Error('Failed to update doctor status');
      toast.success(`Doctor status updated to ${status}`);
    } catch (err) {
      toast.error('Failed to update doctor status');
    }
  };

  const deleteDoctor = async (id: string) => {
    if (!window.confirm('Delete this doctor?')) return;
    try {
      const res = await fetch(`${API_URL}/api/clinics/${clinicId}/doctors/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete doctor');
      toast.success('Doctor deleted');
    } catch (err) {
      toast.error('Failed to delete doctor');
    }
  };

  const handleUpdateSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/clinics/${clinicId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: settingName,
          receptionistName: settingReceptionist,
          clinicType: settingType,
          pin: settingPin,
          timezone: settingTimezone,
          contactNumber: settingContact
        })
      });
      if (res.ok) {
        const updated = await res.json();
        setClinicDetails(updated);
        toast.success('Settings updated successfully');
      } else {
        toast.error('Failed to update settings');
      }
    } catch (err) {
      toast.error('Error updating settings');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem(`carepoint_clinic_access_${clinicId}`);
    router.push('/');
  };

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-black flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
          className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  const totalWaiting = state.patients.filter(p => p.status === 'waiting').length;
  let queueHealth = { text: '🟢 Queue Healthy', color: 'text-emerald-500 bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200' };
  if (totalWaiting > 15) queueHealth = { text: '🔴 Queue Congested', color: 'text-red-500 bg-red-50 dark:bg-red-900/20 border-red-200' };
  else if (totalWaiting > 5) queueHealth = { text: '🟡 Moderate Wait', color: 'text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200' };

  const hasDoctors = state.doctors.length > 0;
  const queueUrl = typeof window !== 'undefined' ? `${window.location.origin}/clinic/${clinicId}/queue` : '';

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <header className="flex flex-col sm:flex-row justify-between items-center bg-white dark:bg-zinc-900 p-4 rounded-2xl shadow-sm border border-zinc-200 dark:border-zinc-800 gap-4">
          <div className="flex items-center gap-4">
            <Logo showText={false} />
            <div>
              <h1 className="text-xl font-bold flex items-center gap-2">
                {clinicDetails.name || 'Receptionist Dashboard'}
                <Badge variant="outline" className="font-mono bg-zinc-100 dark:bg-zinc-850 font-bold">{clinicId}</Badge>
              </h1>
              <p className="text-xs text-zinc-500">Receptionist: {clinicDetails.receptionistName} • 📞 {clinicDetails.contactNumber || 'No contact set'}</p>
            </div>
            {/* Live Clock Component */}
            <div className="hidden lg:flex flex-col items-center justify-center px-4 py-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 ml-4">
               <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">{dateStr}</div>
               <div className="text-base font-black font-mono text-zinc-800 dark:text-zinc-100 leading-none mt-0.5">{timeStr}</div>
               <div className="text-[9px] font-semibold text-zinc-400 mt-0.5">🌍 {activeTimezone}</div>
            </div>
            {hasDoctors && (
              <div className={`px-3 py-1 rounded-full text-xs font-bold border ${queueHealth.color} hidden md:block`}>
                {queueHealth.text}
              </div>
            )}
            {!isConnected && (
              <Badge variant="destructive" className="animate-pulse gap-1">
                <WifiOff className="w-3 h-3" /> Disconnected
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-4">
            <LanguageSwitcher />
            <Button variant="ghost" size="icon" onClick={handleLogout} title={t('dashboard.logout')}>
              <LogOut className="w-5 h-5" />
            </Button>
          </div>
        </header>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2">
          <Button 
            variant={activeTab === 'queue' ? 'default' : 'outline'} 
            onClick={() => setActiveTab('queue')}
            className="rounded-full"
          >
            <Users className="w-4 h-4 mr-2" /> Queue Management
          </Button>
          <Button 
            variant={activeTab === 'doctors' ? 'default' : 'outline'} 
            onClick={() => setActiveTab('doctors')}
            className="rounded-full"
          >
            <Stethoscope className="w-4 h-4 mr-2" /> Doctor Management
          </Button>
          <Button 
            variant={activeTab === 'insights' ? 'default' : 'outline'} 
            onClick={() => setActiveTab('insights')}
            className="rounded-full"
          >
            <BarChart3 className="w-4 h-4 mr-2" /> Insights
          </Button>
          <Button 
            variant={activeTab === 'settings' ? 'default' : 'outline'} 
            onClick={() => setActiveTab('settings')}
            className="rounded-full"
          >
            <Settings className="w-4 h-4 mr-2" /> Settings
          </Button>
        </div>

        {/* Tab 1: Queue Management */}
        {activeTab === 'queue' && (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Quick Add Patient */}
            <div className="lg:col-span-1 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <UserPlus className="w-5 h-5" /> Quick Add Patient
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleAddPatient} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Patient Name</Label>
                      <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required disabled={loading || !isConnected || !hasDoctors} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="doctor">Assign Doctor</Label>
                      <select
                        id="doctor"
                        value={selectedDoctorId}
                        onChange={(e) => setSelectedDoctorId(e.target.value)}
                        required
                        className="w-full flex h-10 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                        disabled={loading || !isConnected || state.doctors.length === 0}
                      >
                        <option value="">{state.doctors.length === 0 ? 'Add doctor first...' : 'Select Doctor...'}</option>
                        {state.doctors.filter(d => d.status === 'available').map((doc) => (
                          <option key={doc._id} value={doc._id}>
                            {doc.name} ({doc.averageConsultationTime}m/pt)
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex items-center gap-2 py-2">
                      <input 
                        type="checkbox" 
                        id="emergency" 
                        checked={isEmergency}
                        onChange={(e) => setIsEmergency(e.target.checked)}
                        disabled={loading || !isConnected || !hasDoctors}
                        className="w-4 h-4 rounded border-zinc-300 text-primary focus:ring-primary"
                      />
                      <Label htmlFor="emergency" className="text-red-500 font-medium cursor-pointer flex items-center gap-1">
                        🚨 Priority/Emergency
                      </Label>
                    </div>
                    <Button type="submit" className="w-full" disabled={loading || !isConnected || !selectedDoctorId || !hasDoctors}>
                      {loading ? 'Processing...' : 'Generate Token'}
                    </Button>
                  </form>
                </CardContent>
              </Card>
              
              {clinicDetails.qrCodeUrl && (
                <Card>
                  <CardHeader className="py-4">
                    <CardTitle className="text-center text-sm text-zinc-500 font-medium">Patient View QR</CardTitle>
                  </CardHeader>
                  <CardContent className="flex justify-center pb-6">
                    <div className="bg-white p-2 rounded-xl border flex flex-col items-center">
                      <img src={clinicDetails.qrCodeUrl} alt="QR Code" className="w-32 h-32" />
                      <div className="text-[10px] text-zinc-500 mt-2 text-center w-full max-w-[12rem] break-all">{queueUrl}</div>
                      <div className="flex gap-2 w-full mt-3">
                        <Button variant="outline" size="sm" className="flex-1 h-7 text-[10px]" onClick={() => { navigator.clipboard.writeText(queueUrl); toast.success('Link Copied!'); }}>Copy Link</Button>
                        <Button variant="outline" size="sm" className="flex-1 h-7 text-[10px]" onClick={() => window.open(`/clinic/${clinicId}/queue`, '_blank')}>Test QR</Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Doctor Queues Grid */}
            <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 items-start">
              {!hasDoctors ? (
                <div className="col-span-full flex flex-col items-center justify-center p-16 bg-white dark:bg-zinc-900 border border-dashed rounded-3xl text-center space-y-4 shadow-sm border-zinc-200 dark:border-zinc-800">
                  <div className="w-16 h-16 rounded-full bg-blue-50 dark:bg-blue-950/20 text-blue-500 flex items-center justify-center">
                    <Stethoscope className="w-8 h-8" />
                  </div>
                  <h3 className="text-xl font-bold text-zinc-800 dark:text-zinc-200">No doctors have been added yet.</h3>
                  <p className="text-zinc-500 max-w-sm text-sm">Add doctors, their departments, consultation durations, and rooms to begin managing patient visits.</p>
                  <Button onClick={() => setActiveTab('doctors')} className="rounded-xl px-6 h-11 gap-2 font-semibold">
                    <Plus className="w-4 h-4" /> Add Doctor
                  </Button>
                </div>
              ) : (
                state.doctors.filter(d => d.status === 'available' || state.patients.some(p => p.doctorId === d._id)).map(doctor => {
                  const docPatients = state.patients.filter(p => p.doctorId === doctor._id);
                  const currentPatient = docPatients.find(p => p.status === 'in_consultation');
                  const waitingList = docPatients.filter(p => p.status === 'waiting');
                  const skippedList = docPatients.filter(p => p.status === 'skipped');
                  
                  return (
                    <Card key={doctor._id} className="border-2 border-zinc-100 dark:border-zinc-800 flex flex-col h-full">
                      <div className="p-4 bg-zinc-50 dark:bg-zinc-900 border-b border-zinc-100 dark:border-zinc-800 rounded-t-xl">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <h3 className="font-bold text-lg">{doctor.name}</h3>
                            <p className="text-xs text-zinc-500">{doctor.specialization} • Rm {doctor.roomNumber}</p>
                          </div>
                          {doctor.status === 'available' ? (
                            <Badge variant="outline" className="bg-emerald-50 text-emerald-600 border-emerald-200 text-[10px] px-1.5 py-0">🟢 Available</Badge>
                          ) : doctor.status === 'break' ? (
                            <Badge variant="outline" className="bg-yellow-50 text-yellow-600 border-yellow-200 text-[10px] px-1.5 py-0">🟡 On Break</Badge>
                          ) : (
                            <Badge variant="outline" className="bg-red-50 text-red-600 border-red-200 text-[10px] px-1.5 py-0">🔴 Unavailable</Badge>
                          )}
                        </div>
                        <div className="flex gap-2 mt-2">
                          <Button 
                            onClick={() => handleComplete(doctor._id)} 
                            disabled={loading || !isConnected || !currentPatient}
                            variant="outline"
                            className="flex-1 gap-1.5 bg-white dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 text-xs px-2"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                            Complete
                          </Button>
                          <Button 
                            onClick={() => handleCallNext(doctor._id)} 
                            disabled={loading || !isConnected || !!currentPatient || doctor.status !== 'available' || waitingList.length === 0}
                            className="flex-1 gap-1.5 text-xs px-2"
                          >
                            <Play className="w-3.5 h-3.5" />
                            Call Next
                          </Button>
                        </div>
                      </div>
                      
                      <div className="p-4 flex-1 space-y-4">
                        {/* Now Serving */}
                        <div>
                          <div className="text-xs uppercase tracking-wider text-zinc-500 mb-2 font-semibold font-mono">Now Serving</div>
                          {currentPatient ? (
                            <div className={`p-4 rounded-xl border ${currentPatient.isEmergency ? 'border-red-500 bg-red-50 dark:bg-red-950/20' : 'border-primary/20 bg-primary/5 dark:bg-primary/10'}`}>
                              <div className={`text-3xl font-black ${currentPatient.isEmergency ? 'text-red-500' : 'text-primary'}`}>
                                {currentPatient.token}
                              </div>
                              <div className="font-semibold text-sm mt-0.5">{currentPatient.name}</div>
                              {currentPatient.isEmergency && <Badge className="bg-red-500 mt-2 animate-pulse text-[9px] h-5">🚨 Priority Case</Badge>}
                              <ConsultationTimer startTime={currentPatient.consultationStartTime} averageConsultationTime={doctor.averageConsultationTime} className="mt-3 text-sm scale-90 origin-left" />
                            </div>
                          ) : (
                            <div className="text-zinc-400 text-xs italic">No active consultation</div>
                          )}
                        </div>
                        
                        {/* Waiting List */}
                        <div>
                          <div className="text-xs uppercase tracking-wider text-zinc-500 mb-2 font-semibold flex justify-between font-mono">
                            <span>Waiting Queue</span>
                            <span>{waitingList.length}</span>
                          </div>
                          <div className="space-y-2">
                            <AnimatePresence>
                              {waitingList.map((patient) => (
                                <motion.div
                                  key={patient.id}
                                  initial={{ opacity: 0, y: 10 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  exit={{ opacity: 0, scale: 0.95 }}
                                  className={`flex items-center justify-between p-3 rounded-lg border ${patient.isEmergency ? 'border-red-200 bg-red-50/50 dark:bg-red-900/10 dark:border-red-800/30' : 'border-zinc-100 dark:border-zinc-800 bg-white dark:bg-zinc-950'}`}
                                >
                                  <div className="flex items-center gap-3">
                                    <div className={`font-bold ${patient.isEmergency ? 'text-red-600' : ''}`}>{patient.token}</div>
                                    <div className="text-sm">
                                      <div className="font-medium flex items-center gap-1 text-xs">
                                        {patient.name}
                                        {patient.isEmergency && <span className="text-xs" title="Emergency">🚨</span>}
                                      </div>
                                      <div className="text-[10px] text-zinc-500 mb-1">Wait: ~{patient.estimatedWaitTime}m</div>
                                      <Button 
                                        variant={patient.checkInStatus === 'checked_in' ? 'default' : 'outline'} 
                                        size="sm" 
                                        className={`h-5 text-[9px] px-2 py-0 ${patient.checkInStatus === 'checked_in' ? 'bg-emerald-500 hover:bg-emerald-600' : 'text-yellow-600 border-yellow-500'}`}
                                        onClick={() => updateCheckInStatus(patient.token, patient.checkInStatus === 'checked_in' ? 'not_arrived' : 'checked_in')}
                                      >
                                        {patient.checkInStatus === 'checked_in' ? '✓ Checked In' : 'Not Arrived'}
                                      </Button>
                                    </div>
                                  </div>
                                  <Button variant="ghost" size="icon" className="h-6 w-6 text-red-400 hover:text-red-600" onClick={() => handleSkipPatient(patient.token)} title="Skip Patient">
                                    <XCircle className="w-4 h-4" />
                                  </Button>
                                </motion.div>
                              ))}
                            </AnimatePresence>
                            {waitingList.length === 0 && (
                              <div className="text-center text-zinc-400 text-xs py-3 border border-dashed rounded-lg">Queue is empty</div>
                            )}
                            
                            {skippedList.length > 0 && (
                              <div className="mt-4 pt-4 border-t border-zinc-100 dark:border-zinc-800">
                                <div className="text-xs uppercase tracking-wider text-zinc-500 mb-2 font-semibold flex justify-between font-mono">
                                  <span>Skipped / Absent</span>
                                  <span>{skippedList.length}</span>
                                </div>
                                <div className="space-y-2">
                                  {skippedList.map((patient) => (
                                    <div key={patient.id} className="flex items-center justify-between p-3 rounded-lg border border-orange-200 bg-orange-50/50 dark:bg-orange-900/10 dark:border-orange-800/30">
                                      <div className="flex items-center gap-3 opacity-70">
                                        <div className="font-bold text-orange-600 text-sm">{patient.token}</div>
                                        <div className="text-sm">
                                          <div className="font-medium text-xs">{patient.name}</div>
                                        </div>
                                      </div>
                                      <Button variant="outline" size="sm" className="h-6 text-[10px] px-2 bg-white dark:bg-zinc-900 border-zinc-300" onClick={() => handleRecall(patient.token)}>
                                        Recall
                                      </Button>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </Card>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Doctor Management */}
        {activeTab === 'doctors' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1 space-y-6">
              <Card className="overflow-visible">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <UserCircle className="w-5 h-5" /> Add New Doctor
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleAddDoctor} className="space-y-4">
                    <div className="space-y-2">
                      <Label>Doctor Name</Label>
                      <Input value={docName} onChange={e => setDocName(e.target.value)} required placeholder="e.g. Dr. Gowtham" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Designation</Label>
                        <Input value={docDesignation} onChange={e => setDocDesignation(e.target.value)} placeholder="e.g. Senior Consultant" />
                      </div>
                      <div className="space-y-2">
                        <Label>Specialization</Label>
                        <Input value={docSpecialization} onChange={e => setDocSpecialization(e.target.value)} placeholder="e.g. Pediatrics" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <TimePicker label="Start Time" value={docStart} onChange={setDocStart} />
                      <TimePicker label="End Time" value={docEnd} onChange={setDocEnd} />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Room Number</Label>
                        <Input value={docRoom} onChange={e => setDocRoom(e.target.value)} placeholder="e.g. 201" />
                      </div>
                      <div className="space-y-2">
                        <Label>Est. Duration (min)</Label>
                        <Input type="number" min={1} value={docDuration} onChange={e => setDocDuration(Number(e.target.value))} required />
                      </div>
                    </div>
                    <Button type="submit" className="w-full">Save Doctor</Button>
                  </form>
                </CardContent>
              </Card>
            </div>
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle>Manage Doctors</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {state.doctors.map(doc => (
                    <div key={doc._id} className="flex flex-col sm:flex-row items-center justify-between p-4 rounded-xl border bg-white dark:bg-zinc-950 gap-4">
                      <div>
                        <div className="font-bold text-lg">{doc.name}</div>
                        <div className="text-sm text-zinc-500">{doc.designation} • {doc.specialization} • Rm {doc.roomNumber}</div>
                        <div className="text-sm font-medium mt-1 text-violet-500">Configured Time: {doc.averageConsultationTime} min/patient</div>
                      </div>
                      <div className="flex items-center gap-3 w-full sm:w-auto">
                        <select
                          className="flex h-9 w-full sm:w-[130px] rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm"
                          value={doc.status || 'available'}
                          onChange={(e) => updateDoctorStatus(doc._id, e.target.value)}
                        >
                          <option value="available">🟢 Available</option>
                          <option value="break">🟡 On Break</option>
                          <option value="unavailable">🔴 Unavailable</option>
                        </select>
                        <Button variant="destructive" size="icon" onClick={() => deleteDoctor(doc._id)} title="Delete Doctor">
                          <XCircle className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                  {state.doctors.length === 0 && (
                    <div className="text-center py-12 text-zinc-400">
                      <Stethoscope className="w-12 h-12 mx-auto opacity-20 mb-2" />
                      <p>No doctors registered to this clinic yet.</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {/* Tab 3: Insights */}
        {activeTab === 'insights' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center hide-print">
              <h2 className="text-2xl font-bold">Insights & Analytics</h2>
              <Button onClick={() => window.print()} variant="outline" className="gap-2"><BarChart3 className="w-4 h-4"/> Export Daily Report</Button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 hide-print">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm font-semibold text-zinc-500 uppercase tracking-wider">Clinic Announcement</CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSetAnnouncement} className="flex gap-2">
                    <Input 
                      placeholder="e.g. Doctor is delayed by 15 mins..." 
                      value={announcementText} 
                      onChange={e => setAnnouncementText(e.target.value)} 
                    />
                    <Button type="submit" disabled={loading}>Broadcast</Button>
                  </form>
                  {state.announcement && (
                    <div className="mt-4 p-3 bg-blue-50 text-blue-600 border border-blue-200 rounded-lg text-sm flex justify-between items-center">
                      <div className="flex items-center gap-2"><Megaphone className="w-4 h-4" /> {state.announcement}</div>
                      <Button type="button" variant="ghost" size="sm" className="h-6" onClick={() => setAnnouncement('')}>Clear</Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="bg-blue-50/50 dark:bg-blue-900/10 border-blue-100 dark:border-blue-900/30">
                <CardContent className="p-6 text-center">
                  <div className="text-sm text-blue-600 dark:text-blue-400 font-semibold mb-2">Total Patients Today</div>
                  <div className="text-4xl font-black">{analytics?.totalPatientsToday || 0}</div>
                </CardContent>
              </Card>
              <Card className="bg-emerald-50/50 dark:bg-emerald-900/10 border-emerald-100 dark:border-emerald-900/30">
                <CardContent className="p-6 text-center">
                  <div className="text-sm text-emerald-600 dark:text-emerald-400 font-semibold mb-2">Completed</div>
                  <div className="text-4xl font-black">{analytics?.completedCount || 0}</div>
                </CardContent>
              </Card>
              <Card className="bg-red-50/50 dark:bg-red-900/10 border-red-100 dark:border-red-900/30">
                <CardContent className="p-6 text-center">
                  <div className="text-sm text-red-600 dark:text-red-400 font-semibold mb-2">Emergencies Today</div>
                  <div className="text-4xl font-black">{analytics?.emergencyCount || 0}</div>
                </CardContent>
              </Card>
              <Card className="bg-violet-50/50 dark:bg-violet-900/10 border-violet-100 dark:border-violet-900/30">
                <CardContent className="p-6 text-center">
                  <div className="text-sm text-violet-600 dark:text-violet-400 font-semibold mb-2">Efficiency Score</div>
                  <div className="text-4xl font-black">{analytics?.efficiencyScore || 100}%</div>
                </CardContent>
              </Card>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
               {analytics?.doctorStats?.map((doc: any) => (
                  <Card key={doc.id} className="border-2">
                     <CardHeader className="py-4 bg-zinc-50 dark:bg-zinc-900 border-b">
                       <CardTitle className="text-base">{doc.name}</CardTitle>
                     </CardHeader>
                     <CardContent className="space-y-3 pt-4 text-sm font-medium">
                        <div className="flex justify-between text-zinc-600 dark:text-zinc-400"><span>Patients Seen:</span> <span className="text-black dark:text-white">{doc.patientsSeen}</span></div>
                        <div className="flex justify-between text-zinc-600 dark:text-zinc-400"><span>Emergency Cases:</span> <span className="text-red-500">{doc.emergencyCases}</span></div>
                        <div className="flex justify-between text-zinc-600 dark:text-zinc-400"><span>Avg Consultation:</span> <span className="text-black dark:text-white">{doc.averageConsultationTime}s</span></div>
                        <div className="flex justify-between pt-2 border-t text-zinc-600 dark:text-zinc-400"><span>Efficiency Score:</span> <span className="font-bold text-violet-500 text-lg">{doc.efficiencyScore}%</span></div>
                     </CardContent>
                  </Card>
               ))}
            </div>

            <Card className="hide-print">
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><Activity className="w-5 h-5" /> Live Audit Log</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
                  {[...auditLogs].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).map((log: any) => {
                    const badge = formatActionBadge(log.actionType);
                    return (
                      <div key={log._id} className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 rounded-xl border bg-white dark:bg-zinc-950/50 shadow-sm transition-all hover:shadow-md hover:border-zinc-300 dark:hover:border-zinc-700">
                        <div className={`shrink-0 flex items-center gap-2 px-3 py-1.5 rounded-lg border text-sm font-bold ${badge.bg} ${badge.border} ${badge.text} min-w-[200px]`}>
                          <span className="text-base">{badge.icon}</span>
                          <span>{badge.label}</span>
                        </div>
                        <div className="flex-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2 min-w-0 w-full">
                          <div className="flex flex-col min-w-0">
                            {log.tokenNumber && <span className="font-bold text-base truncate">Token: {log.tokenNumber}</span>}
                            {log.metadata?.doctorName && <span className="text-sm text-zinc-500 truncate">Doctor: {log.metadata.doctorName}</span>}
                            {!log.metadata?.doctorName && log.metadata?.name && <span className="text-sm text-zinc-500 truncate">Patient: {log.metadata.name}</span>}
                          </div>
                          <div className="text-xs font-semibold text-zinc-400 whitespace-nowrap shrink-0 sm:text-right">
                            {formatDistanceToNow(new Date(log.timestamp), { addSuffix: true })}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {auditLogs.length === 0 && (
                    <div className="text-center text-zinc-500 py-12 flex flex-col items-center">
                      <Activity className="w-12 h-12 opacity-20 mb-3" />
                      <div className="text-lg font-medium">No activity yet.</div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Tab 4: Settings */}
        {activeTab === 'settings' && (
          <div className="max-w-2xl mx-auto">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><Settings className="w-5 h-5" /> Clinic Settings</CardTitle>
                <CardDescription>Update your clinic's public profile and configurations.</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleUpdateSettings} className="space-y-5">
                  <div className="space-y-2">
                    <Label>Clinic Name</Label>
                    <Input value={settingName} onChange={e => setSettingName(e.target.value)} required />
                  </div>
                  <div className="space-y-2">
                    <Label>Receptionist Name</Label>
                    <Input value={settingReceptionist} onChange={e => setSettingReceptionist(e.target.value)} required />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Clinic Type</Label>
                      <select
                        value={settingType}
                        onChange={(e) => setSettingType(e.target.value)}
                        className="w-full flex h-10 rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <option value="Clinic">Clinic</option>
                        <option value="Hospital">Hospital</option>
                        <option value="Diagnostic Center">Diagnostic Center</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <Label>Dashboard Access PIN</Label>
                      <Input type="password" maxLength={4} value={settingPin} onChange={e => setSettingPin(e.target.value.replace(/\D/g, ''))} required />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Reception Contact Number</Label>
                    <Input value={settingContact} onChange={e => setSettingContact(e.target.value)} placeholder="+91 9876543210" required />
                  </div>
                  <div className="space-y-2">
                    <Label>Clinic Timezone</Label>
                    <select
                      value={settingTimezone}
                      onChange={(e) => setSettingTimezone(e.target.value)}
                      className="w-full flex h-10 rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                      <option value="Asia/Singapore">Asia/Singapore (SGT)</option>
                      <option value="Asia/Dubai">Asia/Dubai (GST)</option>
                      <option value="Europe/London">Europe/London (GMT)</option>
                      <option value="America/New_York">America/New_York (EST)</option>
                      <option value="America/Los_Angeles">America/Los_Angeles (PST)</option>
                      <option value="Australia/Sydney">Australia/Sydney (AEST)</option>
                    </select>
                    <p className="text-xs text-zinc-500">Live clocks and patient schedules will use this timezone.</p>
                  </div>
                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading ? 'Saving...' : 'Save Settings'}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
