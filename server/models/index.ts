import mongoose from 'mongoose';

// Counter Schema for Atomic Token Generation
const counterSchema = new mongoose.Schema({
  _id: { type: String, required: true }, // e.g., 'token'
  seq: { type: Number, default: 0 }
});

export const Counter = mongoose.model('Counter', counterSchema);

// Clinic Schema
const clinicSchema = new mongoose.Schema({
  clinicId: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  receptionistName: { type: String, required: true },
  clinicType: { type: String, required: true },
  pin: { type: String, required: true },
  timezone: { type: String, default: 'Asia/Kolkata' },
  contactNumber: { type: String, default: '+91 9876543210' },
  isActive: { type: Boolean, default: true },
  qrCodeUrl: { type: String }, // To store generated QR Code URI
  averageConsultationTime: { type: Number, default: 5 }, // in minutes
  announcement: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
});

export const Clinic = mongoose.model('Clinic', clinicSchema);

// Doctor Schema
const doctorSchema = new mongoose.Schema({
  clinicId: { type: String, default: 'legacy' },
  name: { type: String, required: true },
  designation: { type: String },
  specialization: { type: String },
  consultationStart: { type: String, default: '09:00' },
  consultationEnd: { type: String, default: '17:00' },
  consultationHours: { type: String },
  roomNumber: { type: String },
  averageConsultationTime: { type: Number, default: 5 }, // in minutes
  isActive: { type: Boolean, default: true },
  status: { type: String, enum: ['available', 'break', 'unavailable'], default: 'available' }
});

export const Doctor = mongoose.model('Doctor', doctorSchema);

// Patient Schema
const patientSchema = new mongoose.Schema({
  clinicId: { type: String, default: 'legacy' },
  name: { type: String, required: true },
  tokenNumber: { type: String, required: true }, // remove unique constraint since tokens repeat across clinics
  status: { type: String, enum: ['waiting', 'in_consultation', 'completed', 'skipped'], default: 'waiting' },
  checkInStatus: { type: String, enum: ['checked_in', 'not_arrived'], default: 'checked_in' },
  addedAt: { type: Date, default: Date.now },
  consultationStartTime: { type: Date },
  consultationEndTime: { type: Date },
  estimatedWaitTime: { type: Number },
  isEmergency: { type: Boolean, default: false },
  doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor' }
});

export const Patient = mongoose.model('Patient', patientSchema);

// Consultation Schema
const consultationSchema = new mongoose.Schema({
  clinicId: { type: String, default: 'legacy' },
  tokenNumber: { type: String, required: true },
  startTime: { type: Date, required: true },
  endTime: { type: Date, required: true },
  actualDuration: { type: Number, required: true } // in seconds
});

export const Consultation = mongoose.model('Consultation', consultationSchema);

// Audit Log Schema
const auditLogSchema = new mongoose.Schema({
  clinicId: { type: String, default: 'legacy' },
  actionType: { type: String, required: true }, // e.g., 'PATIENT_ADDED', 'CALL_NEXT', 'SKIP_TOKEN'
  timestamp: { type: Date, default: Date.now },
  user: { type: String, default: 'System' }, // e.g., 'Receptionist', 'Admin'
  tokenNumber: { type: String },
  metadata: { type: mongoose.Schema.Types.Mixed }
});

export const AuditLog = mongoose.model('AuditLog', auditLogSchema);
