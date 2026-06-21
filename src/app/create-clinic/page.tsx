'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Logo } from '@/components/Logo';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { Stethoscope, ArrowLeft, ArrowRight, ShieldCheck, Copy, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export default function CreateClinicPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [receptionistName, setReceptionistName] = useState('');
  const [clinicType, setClinicType] = useState('Clinic');
  const [pin, setPin] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [createdClinic, setCreatedClinic] = useState<any>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !receptionistName.trim() || !contactNumber.trim() || pin.length !== 4) {
      toast.error('Please fill all fields and enter a 4-digit PIN');
      return;
    }
    
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';

    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/clinics`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, receptionistName, clinicType, pin, contactNumber, timezone })
      });
      if (res.ok) {
        const data = await res.json();
        setCreatedClinic(data);
        // Save auth state for this specific clinic in sessionStorage
        sessionStorage.setItem(`carepoint_clinic_access_${data.clinicId}`, 'true');
        toast.success('Clinic registered successfully!');
      } else {
        toast.error('Failed to create clinic. Please try again.');
      }
    } catch (err) {
      console.error(err);
      toast.error('Server error creating clinic.');
    } finally {
      setLoading(false);
    }
  };

  const copyClinicId = () => {
    if (!createdClinic) return;
    navigator.clipboard.writeText(createdClinic.clinicId);
    setCopiedLink(true);
    toast.success('Clinic ID copied!');
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div className="relative flex flex-col min-h-screen bg-zinc-50 dark:bg-black items-center justify-center p-4 overflow-hidden">
      {/* Background decoration */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-blue-500/5 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-blue-600/5 blur-[120px] rounded-full pointer-events-none" />

      <div className="absolute top-4 right-4 z-10">
        <LanguageSwitcher />
      </div>

      <div className="absolute top-4 left-4 z-10">
        <Button variant="ghost" className="gap-2 rounded-xl" onClick={() => router.push('/')}>
          <ArrowLeft className="w-4 h-4" /> Back
        </Button>
      </div>

      <AnimatePresence mode="wait">
        {!createdClinic ? (
          <motion.div
            key="form"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="w-full max-w-md z-10"
          >
            <Card className="border-zinc-200 dark:border-zinc-800 shadow-xl rounded-2xl bg-white/80 dark:bg-zinc-900/80 backdrop-blur-md">
              <CardHeader className="text-center pb-4">
                <div className="flex justify-center mb-4">
                  <Logo />
                </div>
                <CardTitle className="text-2xl font-bold">Register Clinic</CardTitle>
                <CardDescription>Get started with a dedicated workspace in seconds</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="clinicName">Clinic / Hospital Name</Label>
                    <Input 
                      id="clinicName" 
                      placeholder="e.g. Apollo Clinic Chennai" 
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required 
                      className="rounded-xl h-11"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="receptionistName">Receptionist Name</Label>
                    <Input 
                      id="receptionistName" 
                      placeholder="e.g. Gowtham S" 
                      value={receptionistName}
                      onChange={(e) => setReceptionistName(e.target.value)}
                      required 
                      className="rounded-xl h-11"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="contactNumber">Reception Contact Number</Label>
                    <Input 
                      id="contactNumber" 
                      placeholder="e.g. +91 9876543210" 
                      value={contactNumber}
                      onChange={(e) => setContactNumber(e.target.value)}
                      required 
                      className="rounded-xl h-11"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="clinicType">Clinic Type</Label>
                    <select
                      id="clinicType"
                      value={clinicType}
                      onChange={(e) => setClinicType(e.target.value)}
                      className="w-full flex h-11 rounded-xl border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <option value="Clinic">Clinic / General Practice</option>
                      <option value="Hospital">Hospital / Medical Center</option>
                      <option value="Diagnostic Center">Diagnostic / Scan Center</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="pin">4-Digit Access PIN</Label>
                    <Input 
                      id="pin" 
                      type="password"
                      maxLength={4}
                      placeholder="e.g. 1234" 
                      value={pin}
                      onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                      required 
                      className="rounded-xl h-11 text-center tracking-widest text-lg font-bold"
                    />
                    <p className="text-[11px] text-zinc-500">This PIN is required to access your dashboard later.</p>
                  </div>

                  <Button type="submit" className="w-full h-11 rounded-xl font-semibold mt-6 gap-2" disabled={loading}>
                    {loading ? 'Creating Clinic...' : 'Register Workspace'}
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </form>
              </CardContent>
            </Card>
          </motion.div>
        ) : (
          <motion.div
            key="success"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md z-10"
          >
            <Card className="border-emerald-200 dark:border-emerald-950/30 shadow-2xl rounded-3xl bg-white dark:bg-zinc-900 overflow-hidden">
              <div className="bg-emerald-500/10 dark:bg-emerald-500/5 py-8 border-b border-emerald-100 dark:border-emerald-950/20 text-center flex flex-col items-center">
                <div className="w-12 h-12 rounded-full bg-emerald-500 text-white flex items-center justify-center mb-3">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <CardTitle className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">Clinic Configured!</CardTitle>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">Here is your clinic access card</p>
              </div>
              <CardContent className="p-6 space-y-6">
                <div className="bg-zinc-50 dark:bg-zinc-950 p-5 rounded-2xl border space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-zinc-500 font-semibold uppercase">Clinic ID</span>
                    <button 
                      onClick={copyClinicId}
                      className="flex items-center gap-1.5 px-3 py-1 bg-white dark:bg-zinc-900 border text-xs font-bold rounded-lg hover:bg-zinc-50 transition-colors"
                    >
                      {copiedLink ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                      <span className="font-mono">{createdClinic.clinicId}</span>
                    </button>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-zinc-500 font-semibold uppercase">PIN</span>
                    <span className="font-mono font-bold text-zinc-800 dark:text-zinc-200">•••• (stored)</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-zinc-500 font-semibold uppercase">Name</span>
                    <span className="font-semibold text-zinc-800 dark:text-zinc-200 text-sm truncate max-w-[200px]">{createdClinic.name}</span>
                  </div>
                </div>

                <div className="flex flex-col items-center border border-dashed rounded-2xl p-4 bg-zinc-50/50 dark:bg-zinc-950/20">
                  <span className="text-xs text-zinc-500 font-semibold uppercase mb-3">Patient Display QR Code</span>
                  <img src={createdClinic.qrCodeUrl} alt="QR Code" className="w-36 h-36 rounded-xl border p-1.5 bg-white" />
                  <p className="text-[10px] text-zinc-400 text-center mt-3 max-w-[240px]">Patients can scan this QR code inside your clinic to view their live place in queue.</p>
                </div>
              </CardContent>
              <CardFooter className="px-6 pb-6 pt-0">
                <Button 
                  onClick={() => router.push(`/clinic/${createdClinic.clinicId}/receptionist`)}
                  className="w-full h-12 rounded-xl font-bold text-base shadow-lg"
                >
                  Enter Clinic Dashboard
                </Button>
              </CardFooter>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
