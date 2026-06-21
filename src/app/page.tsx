'use client';

import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/Logo';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { PlusCircle, Key, MonitorPlay, Heart } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Home() {
  const { t } = useTranslation();

  return (
    <div className="relative flex flex-col min-h-screen bg-zinc-50 dark:bg-black items-center justify-center p-4 overflow-hidden">
      {/* Background elements */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-blue-500/5 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-blue-600/5 blur-[120px] rounded-full pointer-events-none" />

      <div className="absolute top-4 right-4 z-10">
        <LanguageSwitcher />
      </div>
      
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-xl text-center space-y-10 z-10"
      >
        <div className="space-y-4">
          <div className="flex justify-center mb-6">
            <Logo className="scale-125 md:scale-150" />
          </div>
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Welcome to <span className="text-blue-600 dark:text-blue-400">CarePoint</span>
          </h1>
          <p className="text-lg md:text-xl text-zinc-600 dark:text-zinc-400 max-w-md mx-auto font-medium">
            Smart Clinic Queue & Patient Flow Management
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 max-w-md mx-auto">
          <Link href="/create-clinic" passHref>
            <Button size="lg" className="w-full h-16 text-lg rounded-2xl gap-3 shadow-md hover:shadow-lg transition-all duration-300">
              <PlusCircle className="w-6 h-6" />
              Create New Clinic
            </Button>
          </Link>
          
          <Link href="/access-clinic" passHref>
            <Button size="lg" variant="outline" className="w-full h-16 text-lg rounded-2xl gap-3 border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm hover:shadow-md transition-all duration-300">
              <Key className="w-6 h-6 text-blue-500" />
              Access Existing Clinic
            </Button>
          </Link>

          <Link href="/queue" passHref>
            <Button size="lg" variant="ghost" className="w-full h-16 text-base rounded-2xl gap-3 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-900/50 transition-all duration-200">
              <MonitorPlay className="w-5 h-5" />
              Global Patient View (Legacy)
            </Button>
          </Link>
        </div>

        <footer className="pt-8 text-xs text-zinc-400 dark:text-zinc-600 flex items-center justify-center gap-1">
          Made with <Heart className="w-3.5 h-3.5 text-red-500 fill-red-500" /> for modern healthcare teams
        </footer>
      </motion.div>
    </div>
  );
}
