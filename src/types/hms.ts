export type UserRole = 'admin' | 'doctor' | 'receptionist' | 'pharmacist' | 'patient';

export interface User {
  id: string;
  staffId?: string;
  name: string;
  email: string;
  role: UserRole;
  doctorId?: string;
  department?: string;
  avatar?: string;
  phone?: string;
  active?: boolean;
}

export interface StaffAccount extends User {
  staffId: string;
  password?: string;
  createdAt: string;
  active: boolean;
}

export interface DepartmentInfo {
  id: string;
  name: string;
  headDoctor: string;
  floor: string;
  phoneExt: string;
  description: string;
}

export interface Doctor {
  id: string;
  userId: string;
  name: string;
  email: string;
  specialization: string;
  department: string;
  qualification: string;
  consultationFee: number; // BDT (৳)
  availableDays: string[];
  availableSlots: string[];
  experienceYears: number;
  rating: number;
  roomNumber: string;
  status: 'available' | 'in-consultation' | 'off-duty';
  avatar: string;
  bio?: string;
}

export interface PatientVitals {
  bloodPressure: string; // e.g. "120/80"
  heartRate: number; // bpm
  temperature: number; // °F
  spO2: number; // %
  respiratoryRate: number; // breaths/min
  weightKg: number;
  heightCm: number;
  recordedAt: string;
}

export interface PrescriptionItem {
  medicineId?: string;
  medicineName: string;
  dosage: string;
  frequency: string;
  durationDays: number;
  quantity?: number;
  unitPrice?: number;
  instructions: string;
}

export interface ConsultationRecord {
  id: string;
  rxCode?: string;
  dispensePin?: string;
  trackingCode?: string;
  tokenNumber?: number;
  appointmentId: string;
  patientId: string;
  patientName?: string;
  patientAge?: number;
  patientGender?: string;
  patientPhone?: string;
  patientBloodGroup?: string;
  patientAllergies?: string[];
  doctorId: string;
  doctorName: string;
  department?: string;
  date: string;
  signedAtPrecise?: string;
  symptoms: string[];
  diagnosis: string;
  clinicalNotes: string;
  vitals: PatientVitals;
  prescriptions: PrescriptionItem[];
  labTestsOrdered: string[];
  followUpDate?: string;
  dispensed?: boolean;
  dispensedAt?: string;
  verifiedByMethod?: string;
}

export interface SharedMedicalReport {
  id: string;
  consultationId: string;
  patientId: string;
  patientName: string;
  fromDoctorId: string;
  fromDoctorName: string;
  toDoctorId: string;
  toDoctorName: string;
  diagnosis: string;
  referralNote: string;
  vitals: PatientVitals;
  prescriptions: PrescriptionItem[];
  labTestsOrdered: string[];
  sharedAt: string;
  acknowledged?: boolean;
}

export interface Patient {
  id: string;
  userId: string;
  name: string;
  email: string;
  dateOfBirth: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  bloodGroup: 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';
  contactNumber: string;
  address: string;
  emergencyContact: {
    name: string;
    relationship: string;
    phone: string;
  };
  knownAllergies: string[];
  chronicConditions: string[];
  recentVitals?: PatientVitals;
}

export type AppointmentStatus =
  | 'pending'
  | 'confirmed'
  | 'checked-in'
  | 'in-consultation'
  | 'completed'
  | 'rejected'
  | 'cancelled';

export type ConfirmationChannel = 'email';

export interface ConfirmationDispatch {
  channel: ConfirmationChannel;
  smsSent: boolean;
  smsRecipient?: string;
  smsText?: string;
  smsDeliveryStatus?: 'sent' | 'simulated' | 'failed' | 'not-requested';
  smsGatewayError?: string;
  emailSent: boolean;
  emailRecipient?: string;
  emailSubject?: string;
  emailBody?: string;
  emailDeliveryStatus?: 'sent' | 'simulated' | 'failed' | 'not-requested';
  emailGatewayError?: string;
  deliveryNote?: string;
  dispatchedAt: string;
  dispatchedBy: string;
  deliveryMode: 'simulated-gateway' | 'webhook-dispatched';
}

export interface Appointment {
  id: string;
  trackingCode: string;
  patientId: string;
  patientName: string;
  patientEmail?: string;
  patientAge: number;
  patientGender: string;
  patientPhone: string;
  doctorId: string;
  doctorName: string;
  department: string;
  appointmentDate: string; // YYYY-MM-DD
  timeSlot: string; // e.g. "09:30 AM"
  reason: string;
  triagePriority: 'low' | 'medium' | 'high' | 'critical';
  status: AppointmentStatus;
  tokenNumber: number;
  notes?: string;
  rejectionReason?: string;
  reviewedBy?: string;
  confirmedAt?: string;
  confirmationChannel?: ConfirmationChannel;
  confirmationDispatch?: ConfirmationDispatch;
  consultationId?: string;
  reassignedFromDoctorId?: string;
  reassignedFromDoctorName?: string;
  reassignedByAdmin?: string;
  reassignmentReason?: string;
  fee: number; // BDT (৳)
  paymentStatus: 'paid' | 'unpaid' | 'pending-counter';
  source?: 'public' | 'walk-in' | 'scheduled';
}

export interface TriageQueueItem {
  id: string;
  tokenNumber: number;
  patientName: string;
  patientId: string;
  doctorName: string;
  doctorId: string;
  department: string;
  priority: 'critical' | 'urgent' | 'standard';
  status: 'waiting' | 'called' | 'in-room' | 'done';
  arrivalTime: string;
  room: string;
}

export interface MedicineItem {
  id: string;
  name: string;
  genericName: string;
  category: string;
  dosageForm: string;
  unitPrice: number; // BDT (৳)
  stockQty: number;
  reorderLevel: number;
  expiryDate: string;
  manufacturer: string;
}

export interface PharmacySale {
  id: string;
  saleNumber: string;
  rxCode?: string;
  tokenNumber?: number;
  consultationId?: string;
  invoiceId: string;
  patientName: string;
  patientPhone?: string;
  doctorName: string;
  items: {
    medicineId?: string;
    medicineName: string;
    quantity: number;
    unitPrice: number;
    subtotal: number;
  }[];
  medicineTotal: number;
  doctorFee: number;
  labFee: number;
  grandTotal: number;
  dispensedBy: string;
  dispensedAt: string;
  verifiedMethod?: string;
  paymentMethod?: string;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'emergency' | 'appointment' | 'queue' | 'system' | 'lab' | 'referral' | 'pharmacy';
  targetRole?: UserRole;
  targetDoctorId?: string;
  timestamp: string;
  read: boolean;
}

export interface InvoiceServiceItem {
  category: 'consultation' | 'lab' | 'pharmacy';
  description: string;
  quantity?: number;
  unitPrice?: number;
  amount: number; // BDT (৳)
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  rxCode?: string;
  tokenNumber?: number;
  patientId: string;
  patientName: string;
  patientAge?: number;
  patientPhone?: string;
  doctorName?: string;
  consultationId?: string;
  date: string;
  doctorFee: number;
  labFee: number;
  medicineFee: number;
  services: InvoiceServiceItem[];
  totalAmount: number; // BDT (৳)
  status: 'paid' | 'unpaid' | 'pending';
  paymentMethod?: string;
  transactionId?: string;
  paidAt?: string;
  collectedBy?: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: UserRole | 'public';
  action: string;
  target: string;
  status: 'success' | 'blocked';
  details: string;
}
