'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Users, CheckCircle2, XCircle, AlertTriangle, Clock, 
  BarChart3, Zap, TrendingUp, Activity 
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface Analytics {
  totalPatientsToday: number;
  completedCount: number;
  skippedCount: number;
  emergencyCount: number;
  averageConsultationTime: number; // in seconds
  averageWaitTime: number; // in minutes
  peakHour: string;
  efficiencyScore: number;
  fastestConsultation: number; // in seconds
  longestConsultation: number; // in seconds
  totalConsultationTimeToday: number; // in seconds
}

interface AuditLog {
  _id: string;
  actionType: string;
  timestamp: string;
  user: string;
  tokenNumber?: string;
  metadata?: Record<string, unknown>;
}

const ACTION_COLORS: Record<string, string> = {
  PATIENT_ADDED: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
  CALL_NEXT: 'text-green-400 bg-green-500/10 border-green-500/20',
  SKIP_PATIENT: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20',
  CONSULTATION_COMPLETED: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  QUEUE_RESET: 'text-red-400 bg-red-500/10 border-red-500/20',
};

const ACTION_LABELS: Record<string, string> = {
  PATIENT_ADDED: 'Patient Added',
  CALL_NEXT: 'Call Next',
  SKIP_PATIENT: 'Patient Skipped',
  CONSULTATION_COMPLETED: 'Consultation Done',
  QUEUE_RESET: 'Queue Reset',
};

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export default function AdminPage() {
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [analyticsRes, logsRes] = await Promise.all([
        fetch(`${API_URL}/api/analytics`),
        fetch(`${API_URL}/api/audit-logs`),
      ]);
      const analyticsData = await analyticsRes.json();
      const logsData = await logsRes.json();
      setAnalytics(analyticsData);
      setAuditLogs(logsData);
    } catch (err) {
      console.error('Failed to fetch admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 15000); // Refresh every 15s
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
          className="w-12 h-12 border-4 border-violet-500 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  const formatSeconds = (totalSeconds: number) => {
    if (!totalSeconds || totalSeconds <= 0) return '00:00';
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    if (hours > 0) {
      return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    }
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  };

  const statCards = analytics ? [
    { icon: Users, label: 'Total Patients Today', value: analytics.totalPatientsToday, color: 'text-blue-400', bg: 'bg-blue-500/10 border-blue-500/20' },
    { icon: CheckCircle2, label: 'Completed', value: analytics.completedCount, color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20' },
    { icon: XCircle, label: 'Skipped', value: analytics.skippedCount, color: 'text-yellow-400', bg: 'bg-yellow-500/10 border-yellow-500/20' },
    { icon: AlertTriangle, label: 'Emergency', value: analytics.emergencyCount, color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/20' },
    { icon: Clock, label: 'Avg Consultation', value: formatSeconds(analytics.averageConsultationTime), color: 'text-violet-400', bg: 'bg-violet-500/10 border-violet-500/20' },
    { icon: Clock, label: 'Avg Wait Time', value: `${analytics.averageWaitTime}m`, color: 'text-cyan-400', bg: 'bg-cyan-500/10 border-cyan-500/20' },
    { icon: TrendingUp, label: 'Peak Hour', value: analytics.peakHour || 'N/A', color: 'text-orange-400', bg: 'bg-orange-500/10 border-orange-500/20' },
    { icon: Zap, label: 'Efficiency Score', value: `${analytics.efficiencyScore}%`, color: 'text-green-400', bg: 'bg-green-500/10 border-green-500/20' },
    { icon: Clock, label: 'Fastest Consultation', value: formatSeconds(analytics.fastestConsultation), color: 'text-emerald-300', bg: 'bg-emerald-500/10 border-emerald-500/20' },
    { icon: Clock, label: 'Longest Consultation', value: formatSeconds(analytics.longestConsultation), color: 'text-rose-400', bg: 'bg-rose-500/10 border-rose-500/20' },
    { icon: Clock, label: 'Total Consult Time Today', value: formatSeconds(analytics.totalConsultationTimeToday), color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/20' },
  ] : [];

  return (
    <div className="min-h-screen bg-zinc-950 text-white p-6 lg:p-10">
      <div className="max-w-7xl mx-auto space-y-10">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-black tracking-tight bg-gradient-to-r from-violet-400 to-cyan-400 bg-clip-text text-transparent">
              Admin Insights
            </h1>
            <p className="text-zinc-500 mt-1">Real-time analytics from MongoDB • Auto-refreshes every 15s</p>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-green-500/10 border border-green-500/20 rounded-full text-green-400 text-sm">
            <Activity className="w-4 h-4 animate-pulse" />
            Live Data
          </div>
        </div>

        {/* Stats Grid */}
        {analytics && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {statCards.map((card, i) => (
              <motion.div
                key={card.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.07 }}
              >
                <Card className={`border ${card.bg} bg-zinc-900/50 backdrop-blur-sm`}>
                  <CardContent className="p-6 flex flex-col gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${card.bg}`}>
                      <card.icon className={`w-5 h-5 ${card.color}`} />
                    </div>
                    <div className={`text-3xl font-black ${card.color}`}>{card.value}</div>
                    <div className="text-xs text-zinc-500 uppercase tracking-wider">{card.label}</div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}

        {/* Efficiency Score Bar */}
        {analytics && (
          <Card className="bg-zinc-900/50 border-zinc-800">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-zinc-200">
                <BarChart3 className="w-5 h-5 text-violet-400" />
                Queue Efficiency Score
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between text-sm text-zinc-400">
                <span>Based on completions vs. total today</span>
                <span className="font-bold text-green-400">{analytics.efficiencyScore}%</span>
              </div>
              <div className="h-4 bg-zinc-800 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${analytics.efficiencyScore}%` }}
                  transition={{ duration: 1.2, ease: 'easeOut' }}
                  className={`h-full rounded-full ${
                    analytics.efficiencyScore >= 80 ? 'bg-gradient-to-r from-green-500 to-emerald-400' :
                    analytics.efficiencyScore >= 50 ? 'bg-gradient-to-r from-yellow-500 to-orange-400' :
                    'bg-gradient-to-r from-red-600 to-red-400'
                  }`}
                />
              </div>
            </CardContent>
          </Card>
        )}

        {/* Audit Log Timeline */}
        <Card className="bg-zinc-900/50 border-zinc-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-zinc-200">
              <Activity className="w-5 h-5 text-cyan-400" />
              Activity Timeline
            </CardTitle>
          </CardHeader>
          <CardContent>
            {auditLogs.length === 0 ? (
              <p className="text-center text-zinc-600 py-8">No activity recorded yet.</p>
            ) : (
              <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                {auditLogs.map((log, i) => {
                  const colorClass = ACTION_COLORS[log.actionType] || 'text-zinc-400 bg-zinc-800 border-zinc-700';
                  const label = ACTION_LABELS[log.actionType] || log.actionType;
                  return (
                    <motion.div
                      key={log._id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: Math.min(i * 0.03, 0.5) }}
                      className={`flex items-center gap-4 p-4 rounded-xl border ${colorClass}`}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-sm">{label}</div>
                        {log.tokenNumber && (
                          <div className="text-xs opacity-70">Token: {log.tokenNumber}</div>
                        )}
                      </div>
                      <div className="text-xs opacity-60 whitespace-nowrap">
                        {new Date(log.timestamp).toLocaleTimeString()}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
