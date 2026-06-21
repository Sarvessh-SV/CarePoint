import { useState, useEffect, useCallback, useRef } from 'react';
import { io, Socket } from 'socket.io-client';

export interface Doctor {
  _id: string;
  name: string;
  designation: string;
  specialization: string;
  consultationHours: string;
  roomNumber: string;
  averageConsultationTime: number;
  status?: string;
}

export interface Patient {
  id: string;
  token: string;
  name: string;
  status: 'waiting' | 'in_consultation' | 'completed' | 'skipped';
  estimatedWaitTime: number;
  consultationStartTime?: string | null;
  isEmergency?: boolean;
  doctorId?: string | null;
  doctorInfo?: any;
  queuePosition?: number;
  checkInStatus?: 'checked_in' | 'not_arrived';
  totalWaitingForDoctor?: number;
}

export interface QueueState {
  averageWaitTime: number;
  totalPatientsToday: number;
  completedCount: number;
  skippedCount: number;
  patients: Patient[];
  doctors: Doctor[];
  announcement?: string;
}

const DEFAULT_STATE: QueueState = {
  averageWaitTime: 5,
  totalPatientsToday: 0,
  completedCount: 0,
  skippedCount: 0,
  patients: [],
  doctors: [],
};

const SOCKET_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export function useClinicQueue(clinicId: string) {
  const [state, setState] = useState<QueueState>(DEFAULT_STATE);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!clinicId) return;

    const socket = io(SOCKET_URL);
    socketRef.current = socket;

    socket.on('connect', () => {
      setIsConnected(true);
      setIsLoaded(true);
      // Join clinic-specific room immediately
      socket.emit('join_clinic', { clinicId });
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    socket.on('queue_update', (newState: QueueState) => {
      setState(newState);
    });

    return () => {
      socket.disconnect();
    };
  }, [clinicId]);

  const addPatient = useCallback((name: string, phone: string, isEmergency: boolean = false, doctorId?: string) => {
    return new Promise((resolve, reject) => {
      if (!socketRef.current?.connected) return reject(new Error('Disconnected'));
      socketRef.current.emit('add_patient', { name, phone, isEmergency, doctorId }, (res: any) => {
        if (res.success) resolve(res.token);
        else reject(new Error(res.error));
      });
    });
  }, []);

  const completeConsultation = useCallback((doctorId: string) => {
    return new Promise((resolve, reject) => {
      if (!socketRef.current?.connected) return reject(new Error('Disconnected'));
      socketRef.current.emit('complete_consultation', { doctorId }, (res: any) => {
        if (res.success) resolve(true);
        else reject(new Error(res.error));
      });
    });
  }, []);

  const callNext = useCallback((doctorId: string) => {
    return new Promise((resolve, reject) => {
      if (!socketRef.current?.connected) return reject(new Error('Disconnected'));
      socketRef.current.emit('call_next', { doctorId }, (res: any) => {
        if (res.success) {
          if (res.queueEmpty) resolve({ queueEmpty: true, message: res.message });
          else resolve(res.patient);
        } else {
          reject(new Error(res.error || res.message));
        }
      });
    });
  }, []);

  const skipPatient = useCallback((token: string) => {
    return new Promise((resolve, reject) => {
      if (!socketRef.current?.connected) return reject(new Error('Disconnected'));
      socketRef.current.emit('skip_patient', { token }, (res: any) => {
        if (res.success) resolve(true);
        else reject(new Error(res.error));
      });
    });
  }, []);

  const recallPatient = useCallback((token: string) => {
    return new Promise((resolve, reject) => {
      if (!socketRef.current?.connected) return reject(new Error('Disconnected'));
      socketRef.current.emit('recall_patient', { token }, (res: any) => {
        if (res.success) resolve(true);
        else reject(new Error(res.error));
      });
    });
  }, []);

  const updateCheckInStatus = useCallback((token: string, status: 'checked_in' | 'not_arrived') => {
    return new Promise((resolve, reject) => {
      if (!socketRef.current?.connected) return reject(new Error('Disconnected'));
      socketRef.current.emit('checkin_patient', { token, status }, (res: any) => {
        if (res.success) resolve(true);
        else reject(new Error(res.error));
      });
    });
  }, []);

  const setAnnouncement = useCallback((text: string) => {
    return new Promise((resolve, reject) => {
      if (!socketRef.current?.connected) return reject(new Error('Disconnected'));
      socketRef.current.emit('set_announcement', { text }, (res: any) => {
        if (res.success) resolve(true);
        else reject(new Error(res.error));
      });
    });
  }, []);

  const resetQueue = useCallback(() => {
    return new Promise((resolve, reject) => {
      if (!socketRef.current?.connected) return reject(new Error('Disconnected'));
      socketRef.current.emit('reset_queue', (res: any) => {
        if (res.success) resolve(true);
        else reject(new Error(res.error));
      });
    });
  }, []);

  return {
    state,
    isLoaded,
    isConnected,
    addPatient,
    completeConsultation,
    callNext,
    skipPatient,
    recallPatient,
    updateCheckInStatus,
    setAnnouncement,
    resetQueue,
  };
}
