'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Logo } from '@/components/Logo';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { ArrowLeft, KeyRound } from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export default function AccessClinicPage() {
  const router = useRouter();
  const [clinicId, setClinicId] = useState('');
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clinicId.trim() || pin.length !== 4) {
      toast.error('Please enter a valid Clinic ID and 4-digit PIN');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/clinics/access`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clinicId: clinicId.toUpperCase(), pin })
      });

      if (res.ok) {
        // Save access session
        sessionStorage.setItem(`carepoint_clinic_access_${clinicId.toUpperCase()}`, 'true');
        toast.success('Access granted!');
        router.push(`/clinic/${clinicId.toUpperCase()}/receptionist`);
      } else {
        toast.error('Invalid Clinic ID or PIN. Please try again.');
      }
    } catch (err) {
      console.error(err);
      toast.error('Connection error accessing clinic.');
    } finally {
      setLoading(false);
    }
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

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-sm z-10"
      >
        <Card className="border-zinc-200 dark:border-zinc-800 shadow-xl rounded-2xl bg-white/80 dark:bg-zinc-900/80 backdrop-blur-md">
          <CardHeader className="text-center pb-4">
            <div className="flex justify-center mb-4">
              <Logo />
            </div>
            <CardTitle className="text-2xl font-bold flex items-center justify-center gap-2">
              <KeyRound className="w-6 h-6 text-blue-500" /> Access Workspace
            </CardTitle>
            <CardDescription>Enter Clinic ID and PIN to manage your clinic queue</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="clinicId">Clinic ID</Label>
                <Input 
                  id="clinicId" 
                  placeholder="e.g. CP1234" 
                  value={clinicId}
                  onChange={(e) => setClinicId(e.target.value)}
                  required 
                  className="rounded-xl h-11 uppercase font-mono tracking-wider font-semibold text-center"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pin">4-Digit PIN</Label>
                <Input 
                  id="pin" 
                  type="password"
                  maxLength={4}
                  placeholder="••••" 
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                  required 
                  className="rounded-xl h-11 text-center tracking-widest text-lg font-bold"
                />
              </div>

              <Button type="submit" className="w-full h-11 rounded-xl font-semibold mt-4" disabled={loading}>
                {loading ? 'Verifying...' : 'Access Dashboard'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
