import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import QRCode from 'qrcode';

import { Clinic, Patient, Consultation, AuditLog, Counter, Doctor } from './models';

dotenv.config();

function formatConsultationHours(start: string, end: string) {
  if (!start || !end) return '';
  const formatTime12 = (time24: string) => {
    const [hStr, mStr] = time24.split(':');
    let h = parseInt(hStr, 10);
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12;
    h = h ? h : 12; // 0 should be 12
    return `${String(h).padStart(2, '0')}:${mStr} ${ampm}`;
  };
  return `${formatTime12(start)} - ${formatTime12(end)}`;
}

const app = express();
const allowedOrigins = [process.env.FRONTEND_URL, 'http://localhost:3000'].filter(Boolean) as string[];

// Helper to obtain the frontend base URL for generating QR codes and redirects
function getFrontendBaseUrl(): string {
  return process.env.FRONTEND_URL || process.env.NEXT_PUBLIC_FRONTEND_URL || 'http://localhost:3000';
}

app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json());

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST']
  }
});

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/queuecare_prod';

// Helper for Atomic Token Generation scoped to Clinic
async function getNextToken(clinicId: string, isEmergency: boolean = false) {
  const counterId = isEmergency ? `${clinicId}:token_emergency` : `${clinicId}:token`;
  const prefix = isEmergency ? 'E-' : 'A-';
  const counter = await Counter.findByIdAndUpdate(
    counterId,
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return `${prefix}${String(counter.seq).padStart(3, '0')}`;
}

// Helper for Audit Logging scoped to Clinic
async function logAudit(clinicId: string, actionType: string, tokenNumber?: string, metadata?: any) {
  await AuditLog.create({
    clinicId,
    actionType,
    user: 'System',
    tokenNumber,
    metadata
  });
}

// Broadcast queue state to a specific clinic room
async function broadcastState(clinicId: string = 'legacy') {
  try {
    const patients = await Patient.find({ clinicId, status: { $in: ['waiting', 'in_consultation', 'skipped'] } })
      .populate('doctorId')
      .sort({ isEmergency: -1, addedAt: 1 });
      
    const doctors = await Doctor.find({ clinicId, isActive: true });
    const clinic = await Clinic.findOne({ clinicId });
    
    // Calculate stats for Analytics
    const totalPatientsToday = await Patient.countDocuments({
      clinicId,
      addedAt: { $gte: new Date(new Date().setHours(0,0,0,0)) }
    });
    const completedCount = await Patient.countDocuments({ clinicId, status: 'completed' });
    const skippedCount = await Patient.countDocuments({ clinicId, status: 'skipped' });

    const consultations = await Consultation.find({ clinicId });
    let averageConsultationMinutes = 5;
    if (consultations.length > 0) {
      const totalTimeSeconds = consultations.reduce((acc, curr) => acc + curr.actualDuration, 0);
      const avgSeconds = totalTimeSeconds / consultations.length;
      averageConsultationMinutes = Math.max(1, Math.round(avgSeconds / 60));
    }

    let queueIndices: Record<string, number> = {};
    const patientData = patients.map(p => {
      const docIdStr = p.doctorId ? (p.doctorId as any)._id.toString() : 'unassigned';
      if (queueIndices[docIdStr] === undefined) queueIndices[docIdStr] = 0;

      let doctorAvgTime = averageConsultationMinutes;
      let doctorStatus = 'available';
      if (p.doctorId) {
        doctorAvgTime = (p.doctorId as any).averageConsultationTime || 5;
        doctorStatus = (p.doctorId as any).status || 'available';
      }
      
      let estWait = 0;
      if (p.status === 'in_consultation' || p.status === 'skipped') {
        estWait = 0;
      } else {
        estWait = queueIndices[docIdStr] * doctorAvgTime;
        queueIndices[docIdStr]++;
      }

      return {
        id: p._id.toString(),
        name: p.name,
        token: p.tokenNumber,
        status: p.status,
        isEmergency: p.isEmergency,
        doctorId: p.doctorId ? (p.doctorId as any)._id : null,
        doctorInfo: p.doctorId ? {
          name: (p.doctorId as any).name,
          specialization: (p.doctorId as any).specialization,
          designation: (p.doctorId as any).designation,
          averageConsultationTime: doctorAvgTime,
          consultationHours: formatConsultationHours((p.doctorId as any).consultationStart || '09:00', (p.doctorId as any).consultationEnd || '17:00'),
          status: doctorStatus
        } : null,
        estimatedWaitTime: estWait,
        queuePosition: p.status === 'waiting' ? queueIndices[docIdStr] : 0,
        totalWaitingForDoctor: 0,
        checkInStatus: p.checkInStatus,
        consultationStartTime: p.consultationStartTime ? p.consultationStartTime.toISOString() : null
      };
    });

    patientData.forEach(p => {
      const docIdStr = p.doctorId ? p.doctorId.toString() : 'unassigned';
      p.totalWaitingForDoctor = queueIndices[docIdStr] || 0;
    });

    const formattedDoctors = doctors.map(d => {
      const docObj = d.toObject();
      docObj.consultationHours = formatConsultationHours(docObj.consultationStart || '09:00', docObj.consultationEnd || '17:00');
      return docObj;
    });

    io.to(clinicId).emit('queue_update', {
      patients: patientData,
      doctors: formattedDoctors,
      averageWaitTime: averageConsultationMinutes,
      totalPatientsToday,
      completedCount,
      skippedCount,
      announcement: clinic?.announcement || '',
      timezone: clinic?.timezone || 'Asia/Kolkata',
      contactNumber: clinic?.contactNumber || '+91 9876543210'
    });
  } catch (error) {
    console.error(`Error broadcasting state for clinic ${clinicId}:`, error);
  }
}

// Initialize MongoDB connection with retry logic (max 3 attempts)
async function startDB() {
  const maxRetries = 3;
  let attempt = 0;
  let connected = false;
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('❌ MONGODB_URI not set. Exiting.');
    process.exit(1);
  }
  while (attempt < maxRetries && !connected) {
    try {
      await mongoose.connect(uri);
      console.log('✅ Connected to MongoDB');
      connected = true;
    } catch (err) {
      attempt++;
      console.error(`❌ MongoDB connection failed (attempt ${attempt}):`, err);
      if (attempt < maxRetries) {
        const delay = Math.pow(2, attempt) * 1000; // exponential backoff
        console.log(`⏳ Retrying in ${delay}ms...`);
        await new Promise(res => setTimeout(res, delay));
      } else {
        console.error('❌ Max connection attempts reached. Exiting.');
        process.exit(1);
      }
    }
  }

  // Initialize Legacy Clinic if not exists
  let clinic = await Clinic.findOne({ clinicId: 'legacy' });
  if (!clinic) {
    clinic = await Clinic.create({
      clinicId: 'legacy',
      name: 'QueueCare Legacy Clinic',
      receptionistName: 'Legacy Staff',
      clinicType: 'Clinic',
      pin: '1234'
    });
  }

  // Generate QR Code for legacy clinic if missing
  if (!clinic.qrCodeUrl) {
    const frontendUrl = process.env.FRONTEND_URL || `${process.env.NEXT_PUBLIC_FRONTEND_URL || 'http://localhost:3000'}/queue`;
    const qrDataUrl = await QRCode.toDataURL(`${frontendUrl}`);
    clinic.qrCodeUrl = qrDataUrl;
    await clinic.save();
  }

  // Initialize Doctors for legacy clinic if none exists
  const legacyDoctorCount = await Doctor.countDocuments({ clinicId: 'legacy' });
  if (legacyDoctorCount === 0) {
    await Doctor.create({
      clinicId: 'legacy',
      name: 'Dr. Sarah Johnson',
      designation: 'Senior Cardiologist',
      specialization: 'Cardiology',
      consultationHours: '09:00 AM - 01:00 PM, 04:00 PM - 08:00 PM',
      roomNumber: '101',
      averageConsultationTime: 12
    });
    await Doctor.create({
      clinicId: 'legacy',
      name: 'Dr. Robert Lee',
      designation: 'General Physician',
      specialization: 'General Medicine',
      consultationHours: '10:00 AM - 05:00 PM',
      roomNumber: '102',
      averageConsultationTime: 7
    });
  }
}



startDB();

io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id}`);
  
  // Join legacy room by default
  socket.join('legacy');
  socket.data.clinicId = 'legacy';
  broadcastState('legacy');

  socket.on('join_clinic', ({ clinicId }) => {
    socket.leave(socket.data.clinicId || 'legacy');
    socket.data.clinicId = clinicId;
    socket.join(clinicId);
    console.log(`Socket ${socket.id} joined clinic room: ${clinicId}`);
    broadcastState(clinicId);
  });

  socket.on('add_patient', async (data, callback) => {
    const clinicId = socket.data.clinicId || 'legacy';
    try {
      const isEmergency = data.isEmergency || false;
      const doctorId = data.doctorId;

      const tokenNumber = await getNextToken(clinicId, isEmergency);
      const patient = new Patient({
        clinicId,
        name: data.name,
        tokenNumber,
        status: 'waiting',
        isEmergency,
        doctorId
      });
      await patient.save();
      
      const actionType = isEmergency ? 'EMERGENCY_INSERT' : 'PATIENT_ADDED';
      await logAudit(clinicId, actionType, tokenNumber, { name: data.name, doctorId });
      
      broadcastState(clinicId);
      if (callback) callback({ success: true, token: tokenNumber });
    } catch (error) {
      console.error(error);
      if (callback) callback({ success: false, error: 'Failed to add patient' });
    }
  });

  socket.on('complete_consultation', async (data, callback) => {
    const clinicId = socket.data.clinicId || 'legacy';
    try {
      const doctorId = data?.doctorId;
      if (!doctorId) {
        if (callback) callback({ success: false, error: 'Doctor ID is required to complete consultation.' });
        return;
      }
      const currentPatient = await Patient.findOneAndUpdate(
        { clinicId, status: 'in_consultation', doctorId },
        { status: 'completed', consultationEndTime: new Date() },
        { new: true }
      );

      let durationSeconds = 0;
      if (currentPatient && currentPatient.consultationStartTime) {
        const startTime = currentPatient.consultationStartTime;
        const endTime = currentPatient.consultationEndTime!;
        durationSeconds = Math.max(1, Math.round((endTime.getTime() - startTime.getTime()) / 1000));
        
        await Consultation.create({
          clinicId,
          tokenNumber: currentPatient.tokenNumber,
          startTime,
          endTime,
          actualDuration: durationSeconds
        });
        await logAudit(clinicId, 'CONSULTATION_COMPLETED', currentPatient.tokenNumber, { actualDuration: durationSeconds, doctorId });
      }
      broadcastState(clinicId);
      if (callback) callback({ success: true, duration: durationSeconds, token: currentPatient?.tokenNumber });
    } catch (error) {
      console.error(error);
      if (callback) callback({ success: false, error: 'Failed to complete consultation' });
    }
  });

  socket.on('call_next', async (data, callback) => {
    const clinicId = socket.data.clinicId || 'legacy';
    try {
      const doctorId = data?.doctorId;
      if (!doctorId) {
         if (callback) callback({ success: false, error: 'Doctor ID is required to call next.' });
         return;
      }

      const activeConsultation = await Patient.findOne({ clinicId, status: 'in_consultation', doctorId });
      if (activeConsultation) {
        if (callback) callback({ success: false, error: 'A consultation is already in progress. Complete it first.' });
        return;
      }

      const nextPatient = await Patient.findOneAndUpdate(
        { clinicId, status: 'waiting', doctorId },
        { status: 'in_consultation', consultationStartTime: new Date() },
        { sort: { isEmergency: -1, addedAt: 1 }, new: true }
      );

      if (nextPatient) {
        await logAudit(clinicId, 'CALL_NEXT', nextPatient.tokenNumber, { doctorId });
        broadcastState(clinicId);
        if (callback) callback({ success: true, patient: nextPatient });
      } else {
        broadcastState(clinicId);
        if (callback) callback({ success: true, queueEmpty: true, message: 'No more patients waiting in the queue for this doctor.' });
      }
    } catch (error) {
      console.error(error);
      if (callback) callback({ success: false, error: 'Failed to call next' });
    }
  });

  socket.on('skip_patient', async (data, callback) => {
    const clinicId = socket.data.clinicId || 'legacy';
    try {
      const patient = await Patient.findOneAndUpdate(
        { clinicId, tokenNumber: data.token, status: { $in: ['waiting', 'in_consultation'] } },
        { status: 'skipped' },
        { new: true }
      );
      if (patient) {
        await logAudit(clinicId, 'SKIP_PATIENT', data.token);
        broadcastState(clinicId);
        if (callback) callback({ success: true });
      } else {
        if (callback) callback({ success: false, error: 'Patient not found or already skipped/completed' });
      }
    } catch (error) {
      if (callback) callback({ success: false, error: 'Failed to skip patient' });
    }
  });

  socket.on('recall_patient', async (data, callback) => {
    const clinicId = socket.data.clinicId || 'legacy';
    try {
      const patient = await Patient.findOneAndUpdate(
        { clinicId, tokenNumber: data.token, status: 'skipped' },
        { status: 'waiting', checkInStatus: 'checked_in' },
        { new: true }
      );
      if (patient) {
        await logAudit(clinicId, 'RECALL_PATIENT', data.token);
        broadcastState(clinicId);
        if (callback) callback({ success: true });
      } else {
        if (callback) callback({ success: false, error: 'Patient not found or not skipped' });
      }
    } catch (error) {
      if (callback) callback({ success: false, error: 'Failed to recall patient' });
    }
  });

  socket.on('checkin_patient', async (data, callback) => {
    const clinicId = socket.data.clinicId || 'legacy';
    try {
      const patient = await Patient.findOneAndUpdate(
        { clinicId, tokenNumber: data.token },
        { checkInStatus: data.status },
        { new: true }
      );
      if (patient) {
        await logAudit(clinicId, 'CHECKIN_UPDATED', data.token, { status: data.status });
        broadcastState(clinicId);
        if (callback) callback({ success: true });
      } else {
        if (callback) callback({ success: false, error: 'Patient not found' });
      }
    } catch (error) {
      if (callback) callback({ success: false, error: 'Failed to update check-in' });
    }
  });

  socket.on('set_announcement', async (data, callback) => {
    const clinicId = socket.data.clinicId || 'legacy';
    try {
      const clinic = await Clinic.findOne({ clinicId });
      if (clinic) {
        clinic.announcement = data.text;
        await clinic.save();
        broadcastState(clinicId);
        if (callback) callback({ success: true });
      }
    } catch (error) {
      if (callback) callback({ success: false, error: 'Failed to set announcement' });
    }
  });

  socket.on('reset_queue', async (callback) => {
    const clinicId = socket.data.clinicId || 'legacy';
    try {
      await Patient.deleteMany({ clinicId });
      // Reset counters for this clinic
      await Counter.deleteMany({ _id: { $in: [`${clinicId}:token`, `${clinicId}:token_emergency`] } });
      await logAudit(clinicId, 'QUEUE_RESET');
      broadcastState(clinicId);
      if (callback) callback({ success: true });
    } catch (error) {
      if (callback) callback({ success: false });
    }
  });

  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${socket.id}`);
  });
});

// REST API for Multi-Clinic Onboarding
app.post('/api/clinics', async (req, res) => {
  try {
    const { name, receptionistName, clinicType, pin, timezone, contactNumber } = req.body;
    
    // Generate unique Clinic ID (e.g., CP1234)
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const clinicId = `CP${randomNum}`;

    // Create the clinic record
    const clinic = new Clinic({
      clinicId,
      name,
      receptionistName,
      clinicType,
      pin,
      timezone: timezone || 'Asia/Kolkata',
      contactNumber: contactNumber || '+91 9876543210'
    });

    // Generate Clinic QR Code URL
    const frontendUrl = `${getFrontendBaseUrl()}`;
    const qrCodeData = `${frontendUrl}/clinic/${clinicId}/queue`;
    const qrCodeUrl = await QRCode.toDataURL(qrCodeData);
    clinic.qrCodeUrl = qrCodeUrl;
    
    await clinic.save();
    res.json(clinic);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to create clinic' });
  }
});

app.post('/api/clinics/access', async (req, res) => {
  try {
    const { clinicId, pin } = req.body;
    const clinic = await Clinic.findOne({ clinicId, pin });
    if (clinic) {
      res.json({ success: true, clinic });
    } else {
      res.status(401).json({ success: false, error: 'Invalid Clinic ID or PIN' });
    }
  } catch (error) {
    res.status(500).json({ error: 'Server error accessing clinic' });
  }
});

app.get('/api/clinics/:clinicId', async (req, res) => {
  try {
    const clinic = await Clinic.findOne({ clinicId: req.params.clinicId });
    if (clinic) {
      res.json(clinic);
    } else {
      res.status(404).json({ error: 'Clinic not found' });
    }
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.put('/api/clinics/:clinicId', async (req, res) => {
  try {
    const { name, receptionistName, clinicType, pin, timezone, contactNumber } = req.body;
    const clinic = await Clinic.findOneAndUpdate(
      { clinicId: req.params.clinicId },
      { name, receptionistName, clinicType, pin, timezone, contactNumber },
      { new: true }
    );
    if (clinic) {
      broadcastState(req.params.clinicId);
      res.json(clinic);
    } else {
      res.status(404).json({ error: 'Clinic not found' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to update clinic' });
  }
});

app.get('/api/clinics/:clinicId/doctors', async (req, res) => {
  try {
    const doctors = await Doctor.find({ clinicId: req.params.clinicId });
    const formattedDoctors = doctors.map(d => {
      const docObj = d.toObject();
      docObj.consultationHours = formatConsultationHours(docObj.consultationStart || '09:00', docObj.consultationEnd || '17:00');
      return docObj;
    });
    res.json(formattedDoctors);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch doctors' });
  }
});

app.post('/api/clinics/:clinicId/doctors', async (req, res) => {
  try {
    const doctor = new Doctor({
      clinicId: req.params.clinicId,
      ...req.body
    });
    await doctor.save();
    broadcastState(req.params.clinicId);
    const docObj = doctor.toObject();
    docObj.consultationHours = formatConsultationHours(docObj.consultationStart || '09:00', docObj.consultationEnd || '17:00');
    res.json(docObj);
  } catch (err) {
    res.status(500).json({ error: 'Failed to add doctor' });
  }
});

app.put('/api/clinics/:clinicId/doctors/:id', async (req, res) => {
  try {
    const doctor = await Doctor.findOneAndUpdate(
      { clinicId: req.params.clinicId, _id: req.params.id },
      req.body,
      { new: true }
    );
    if (!doctor) {
      return res.status(404).json({ error: 'Doctor not found' });
    }
    broadcastState(req.params.clinicId);
    const docObj = doctor.toObject();
    docObj.consultationHours = formatConsultationHours(docObj.consultationStart || '09:00', docObj.consultationEnd || '17:00');
    res.json(docObj);

  } catch (err) {
    res.status(500).json({ error: 'Failed to update doctor' });
  }
});

app.delete('/api/clinics/:clinicId/doctors/:id', async (req, res) => {
  try {
    await Doctor.findOneAndDelete({ clinicId: req.params.clinicId, _id: req.params.id });
    broadcastState(req.params.clinicId);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete doctor' });
  }
});

app.get('/api/clinics/:clinicId/analytics', async (req, res) => {
  const clinicId = req.params.clinicId;
  try {
    const totalPatientsToday = await Patient.countDocuments({
      clinicId,
      addedAt: { $gte: new Date(new Date().setHours(0,0,0,0)) }
    });
    const completedCount = await Patient.countDocuments({ clinicId, status: 'completed' });
    const skippedCount = await Patient.countDocuments({ clinicId, status: 'skipped' });
    const emergencyCount = await AuditLog.countDocuments({ clinicId, actionType: 'EMERGENCY_INSERT' });
    
    const completedEmergencyCount = await Patient.countDocuments({ clinicId, isEmergency: true, status: 'completed' });
    
    const consultations = await Consultation.find({ clinicId });
    
    let fastestConsultation = 0;
    let longestConsultation = 0;
    let averageConsultationTime = 300; // default 5 minutes in seconds
    let totalConsultationTimeToday = 0;

    if (consultations.length > 0) {
      const durations = consultations.map(c => c.actualDuration);
      fastestConsultation = Math.min(...durations);
      longestConsultation = Math.max(...durations);
      const totalSeconds = durations.reduce((acc, curr) => acc + curr, 0);
      averageConsultationTime = Math.round(totalSeconds / consultations.length);

      const startOfDay = new Date(new Date().setHours(0,0,0,0));
      const consultationsToday = consultations.filter(c => c.endTime >= startOfDay);
      totalConsultationTimeToday = consultationsToday.reduce((acc, curr) => acc + curr.actualDuration, 0);
    }

    const averageWaitTime = Math.max(0, (totalPatientsToday - completedCount - skippedCount) * Math.round(averageConsultationTime / 60));

    const logs = await AuditLog.find({ clinicId, actionType: 'PATIENT_ADDED', timestamp: { $gte: new Date(new Date().setHours(0,0,0,0)) } });
    const hours: Record<number, number> = {};
    logs.forEach(log => {
      const hour = new Date(log.timestamp).getHours();
      hours[hour] = (hours[hour] || 0) + 1;
    });
    let peakHour = 'N/A';
    let maxCount = 0;
    for (const [hour, count] of Object.entries(hours)) {
      if (count > maxCount) {
        maxCount = count;
        peakHour = `${hour}:00 - ${parseInt(hour)+1}:00`;
      }
    }

    const doctors = await Doctor.find({ clinicId, isActive: true });
    const doctorStats = await Promise.all(doctors.map(async (doc) => {
      const patientsSeen = await Patient.countDocuments({ clinicId, doctorId: doc._id, status: 'completed' });
      
      const docPatients = await Patient.find({ clinicId, doctorId: doc._id, status: 'completed' });
      const tokens = docPatients.map(p => p.tokenNumber);
      const docCons = await Consultation.find({ clinicId, tokenNumber: { $in: tokens } });
      
      let docTotalSec = 0;
      docCons.forEach(c => docTotalSec += c.actualDuration);
      const docAvgSec = docCons.length > 0 ? Math.round(docTotalSec / docCons.length) : 0;
      const expectedSec = doc.averageConsultationTime * 60;
      const efficiency = expectedSec > 0 && docAvgSec > 0 ? Math.min(100, Math.round((expectedSec / docAvgSec) * 100)) : 100;
      const docEmergency = await Patient.countDocuments({ clinicId, doctorId: doc._id, isEmergency: true });
      
      return {
        id: doc._id,
        name: doc.name,
        patientsSeen,
        averageConsultationTime: docAvgSec,
        totalConsultationTime: docTotalSec,
        emergencyCases: docEmergency,
        efficiencyScore: efficiency
      };
    }));

    res.json({
      totalPatientsToday,
      completedCount,
      skippedCount,
      emergencyCount,
      fastestConsultation,
      longestConsultation,
      averageConsultationTime,
      totalConsultationTimeToday,
      averageWaitTime,
      peakHour,
      efficiencyScore: totalPatientsToday > 0 ? Math.round((completedCount / totalPatientsToday) * 100) : 100,
      emergencyStats: {
        total: emergencyCount,
        completed: completedEmergencyCount
      },
      doctorStats
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

app.get('/api/clinics/:clinicId/audit-logs', async (req, res) => {
  try {
    const logs = await AuditLog.find({ clinicId: req.params.clinicId }).sort({ timestamp: -1 }).limit(100);
    res.json(logs);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch audit logs' });
  }
});

// Legacy endpoints (Backward compatibility)
app.get('/api/clinic', async (req, res) => {
  const clinic = await Clinic.findOne({ clinicId: 'legacy' });
  res.json(clinic || { name: 'CarePoint Legacy', qrCodeUrl: '' });
});

app.get('/api/doctors', async (req, res) => {
  const doctors = await Doctor.find({ clinicId: 'legacy' });
  res.json(doctors);
});

app.post('/api/doctors', async (req, res) => {
  try {
    const doctor = await Doctor.create({ clinicId: 'legacy', ...req.body });
    broadcastState('legacy');
    res.json(doctor);
  } catch (err) {
    res.status(500).json({ error: 'Failed to add doctor' });
  }
});

app.put('/api/doctors/:id', async (req, res) => {
  try {
    const doctor = await Doctor.findOneAndUpdate({ clinicId: 'legacy', _id: req.params.id }, req.body, { new: true });
    broadcastState('legacy');
    res.json(doctor);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update doctor' });
  }
});

app.delete('/api/doctors/:id', async (req, res) => {
  try {
    await Doctor.findOneAndDelete({ clinicId: 'legacy', _id: req.params.id });
    broadcastState('legacy');
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete doctor' });
  }
});

app.get('/api/analytics', async (req, res) => {
  // Scoped to legacy
  res.redirect(`/api/clinics/legacy/analytics`);
});

app.get('/api/audit-logs', async (req, res) => {
  res.redirect(`/api/clinics/legacy/audit-logs`);
});

const PORT = process.env.PORT || 4000;
httpServer.listen(PORT, () => {
  console.log(`🚀 Backend running on port ${PORT}`);
});
