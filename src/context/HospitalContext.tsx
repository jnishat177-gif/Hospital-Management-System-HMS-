import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import {
  User,
  StaffAccount,
  DepartmentInfo,
  Doctor,
  Patient,
  Appointment,
  TriageQueueItem,
  Invoice,
  Notification,
  ConsultationRecord,
  SharedMedicalReport,
  MedicineItem,
  PharmacySale,
  AuditLogEntry,
  UserRole,
  AppointmentStatus,
  InvoiceServiceItem,
  ConfirmationChannel,
  ConfirmationDispatch
} from '../types/hms';
import {
  getTodayLocalDateStr,
  buildConfirmationDispatch
} from '../utils/appointmentNotifications';
import { getAccessToken } from '../services/googleAuth';
import { sendGmailMessage } from '../services/gmailService';
import {
  INITIAL_STAFF_ACCOUNTS,
  INITIAL_DEPARTMENTS,
  INITIAL_DOCTORS,
  INITIAL_PATIENTS,
  INITIAL_APPOINTMENTS,
  INITIAL_QUEUE,
  INITIAL_MEDICINES,
  INITIAL_CONSULTATIONS,
  INITIAL_SHARED_REPORTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_INVOICES,
  INITIAL_PHARMACY_SALES,
  INITIAL_AUDIT_LOGS,
  HOSPITAL_METRICS
} from '../data/mockData';
import { HOSPITAL_MEDIA } from '../assets/hospitalMedia';

export type ActiveTab =
  | 'public'
  | 'staff-login'
  | 'admin'
  | 'doctor'
  | 'receptionist'
  | 'pharmacy'
  | 'drive'
  | 'gmail';

export type PublicSection =
  | 'home'
  | 'about'
  | 'departments'
  | 'doctors'
  | 'booking'
  | 'status'
  | 'contact';

interface HospitalContextType {
  // Navigation & Auth
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  publicSection: PublicSection;
  setPublicSection: (section: PublicSection) => void;
  preselectedBookingDoctorId: string | null;
  setPreselectedBookingDoctorId: (id: string | null) => void;
  currentUser: User | null;
  authToken: string | null;
  loginStaff: (
    identifier: string,
    password: string,
    portalRole: 'doctor' | 'admin' | 'receptionist' | 'pharmacist'
  ) => Promise<{ success: boolean; error?: string; user?: User }>;
  logoutStaff: () => void;
  logoutToStaffPortal: () => void;

  // Clinical & Operational Entities
  departments: DepartmentInfo[];
  doctors: Doctor[];
  patients: Patient[];
  appointments: Appointment[];
  queue: TriageQueueItem[];
  medicines: MedicineItem[];
  consultations: ConsultationRecord[];
  sharedReports: SharedMedicalReport[];
  notifications: Notification[];
  invoices: Invoice[];
  pharmacySales: PharmacySale[];
  staffAccounts: StaffAccount[];
  auditLogs: AuditLogEntry[];
  hospitalMetrics: typeof HOSPITAL_METRICS;

  // Public Workflows
  submitPublicAppointment: (payload: {
    patientName: string;
    patientEmail?: string;
    patientPhone: string;
    department: string;
    doctorId: string;
    appointmentDate: string;
    timeSlot: string;
    reason: string;
  }) => Promise<{ success: boolean; message: string; appointment?: Appointment }>;

  // Appointment Confirmation / Triage / Queue
  decideAppointment: (
    id: string,
    decision: 'confirm' | 'reject',
    rejectionReason?: string,
    channel?: ConfirmationChannel,
    patientEmailOverride?: string
  ) => Promise<{
    success: boolean;
    error?: string;
    appointment?: Appointment;
    confirmationDispatch?: ConfirmationDispatch;
  }>;
  updateAppointmentStatus: (
    id: string,
    status: AppointmentStatus
  ) => Promise<{ success: boolean; error?: string }>;
  advanceQueue: (queueId: string) => void;
  callQueueToken: (queueId: string) => void;
  registerWalkIn: (
    patientData: Omit<Patient, 'id' | 'userId'>,
    appointmentData: {
      doctorId: string;
      reason: string;
      triagePriority: 'low' | 'medium' | 'high' | 'critical';
    }
  ) => Appointment;
  simulateLiveEmergency: () => void;

  // Doctor Workspace & Report Sharing
  saveConsultation: (record: Omit<ConsultationRecord, 'id' | 'date'>) => ConsultationRecord;
  updateDoctorSchedule: (
    doctorId: string,
    updates: {
      availableDays?: string[];
      availableSlots?: string[];
      status?: 'available' | 'in-consultation' | 'off-duty';
    }
  ) => Promise<{ success: boolean; error?: string }>;
  shareMedicalReport: (payload: {
    consultationId: string;
    toDoctorId: string;
    referralNote: string;
  }) => { success: boolean; message: string };
  acknowledgeSharedReport: (reportId: string) => void;

  // Admin Management
  addDoctor: (doc: Omit<Doctor, 'id' | 'userId' | 'rating' | 'avatar'> & { password?: string }) => void;
  updateDoctor: (id: string, updates: Partial<Doctor>) => void;
  deleteDoctor: (id: string) => void;
  addDepartment: (dept: Omit<DepartmentInfo, 'id'>) => void;
  deleteDepartment: (id: string) => void;
  createStaffAccount: (payload: {
    staffId?: string;
    name: string;
    email: string;
    password: string;
    role: 'admin' | 'doctor' | 'receptionist' | 'pharmacist';
    department?: string;
    doctorId?: string;
    phone?: string;
  }) => Promise<{ success: boolean; error?: string }>;
  toggleStaffActive: (staffUserId: string) => void;
  reassignAppointmentByAdmin: (
    appointmentId: string,
    targetDoctorId: string,
    reason?: string
  ) => Promise<{ success: boolean; error?: string }>;

  // Pharmacy & Unified BDT Billing
  addMedicine: (med: Omit<MedicineItem, 'id'>) => void;
  restockMedicine: (id: string, addQty: number) => void;
  dispenseConsultation: (
    consultationId: string,
    verifiedByMethod?: string
  ) => { success: boolean; message: string; invoice?: Invoice; sale?: PharmacySale };
  recordDispenseSafetyBlock: (target: string, details: string) => void;
  createCustomUnifiedInvoice: (payload: {
    patientName: string;
    patientPhone?: string;
    doctorName: string;
    doctorFee: number;
    labFee: number;
    medicineItems: { medicineId: string; quantity: number }[];
  }) => { success: boolean; message: string; invoice?: Invoice };
  payInvoice: (
    invoiceId: string,
    paymentMethod: string,
    transactionDetails?: { transactionId?: string; mfsNumber?: string; cardLast4?: string }
  ) => { success: boolean; message: string; updatedInvoice?: Invoice };

  // Utilities
  markNotificationAsRead: (id: string) => void;
  resetAllHospitalData: () => void;
}

const HospitalContext = createContext<HospitalContextType | undefined>(undefined);

const STORAGE_KEY = 'medipulse_hms_v4';

function loadStorage<T>(suffix: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY}_${suffix}`);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export const HospitalProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [authToken, setAuthToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem(`${STORAGE_KEY}_token`);
    } catch {
      return null;
    }
  });

  const [currentUser, setCurrentUser] = useState<User | null>(() =>
    loadStorage<User | null>('currentUser', null)
  );

  const [activeTab, setActiveTabState] = useState<ActiveTab>('public');
  const [publicSection, setPublicSection] = useState<PublicSection>('home');
  const [preselectedBookingDoctorId, setPreselectedBookingDoctorId] = useState<string | null>(null);

  const [departments, setDepartments] = useState<DepartmentInfo[]>(() =>
    loadStorage('departments', INITIAL_DEPARTMENTS)
  );
  const [doctors, setDoctors] = useState<Doctor[]>(() => loadStorage('doctors', INITIAL_DOCTORS));
  const [patients, setPatients] = useState<Patient[]>(() => loadStorage('patients', INITIAL_PATIENTS));
  const [appointments, setAppointments] = useState<Appointment[]>(() =>
    loadStorage('appointments', INITIAL_APPOINTMENTS)
  );
  const [queue, setQueue] = useState<TriageQueueItem[]>(() => loadStorage('queue', INITIAL_QUEUE));
  const [medicines, setMedicines] = useState<MedicineItem[]>(() =>
    loadStorage('medicines', INITIAL_MEDICINES)
  );
  const [consultations, setConsultations] = useState<ConsultationRecord[]>(() =>
    loadStorage('consultations', INITIAL_CONSULTATIONS)
  );
  const [sharedReports, setSharedReports] = useState<SharedMedicalReport[]>(() =>
    loadStorage('sharedReports', INITIAL_SHARED_REPORTS)
  );
  const [notifications, setNotifications] = useState<Notification[]>(() =>
    loadStorage('notifications', INITIAL_NOTIFICATIONS)
  );
  const [invoices, setInvoices] = useState<Invoice[]>(() => loadStorage('invoices', INITIAL_INVOICES));
  const [pharmacySales, setPharmacySales] = useState<PharmacySale[]>(() =>
    loadStorage('pharmacySales', INITIAL_PHARMACY_SALES)
  );
  const [staffAccounts, setStaffAccounts] = useState<StaffAccount[]>(() => {
    const loaded = loadStorage('staffAccounts', INITIAL_STAFF_ACCOUNTS);
    return loaded.map((acc) =>
      acc.id === 'u-admin' && acc.password === 'admin123'
        ? { ...acc, password: 'admin@2026' }
        : acc
    );
  });
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() =>
    loadStorage('auditLogs', INITIAL_AUDIT_LOGS)
  );

  const [hospitalMetrics] = useState(HOSPITAL_METRICS);

  // Sync to localStorage
  useEffect(() => {
    try {
      if (authToken) localStorage.setItem(`${STORAGE_KEY}_token`, authToken);
      else localStorage.removeItem(`${STORAGE_KEY}_token`);
      localStorage.setItem(`${STORAGE_KEY}_currentUser`, JSON.stringify(currentUser));
      localStorage.setItem(`${STORAGE_KEY}_departments`, JSON.stringify(departments));
      localStorage.setItem(`${STORAGE_KEY}_doctors`, JSON.stringify(doctors));
      localStorage.setItem(`${STORAGE_KEY}_patients`, JSON.stringify(patients));
      localStorage.setItem(`${STORAGE_KEY}_appointments`, JSON.stringify(appointments));
      localStorage.setItem(`${STORAGE_KEY}_queue`, JSON.stringify(queue));
      localStorage.setItem(`${STORAGE_KEY}_medicines`, JSON.stringify(medicines));
      localStorage.setItem(`${STORAGE_KEY}_consultations`, JSON.stringify(consultations));
      localStorage.setItem(`${STORAGE_KEY}_sharedReports`, JSON.stringify(sharedReports));
      localStorage.setItem(`${STORAGE_KEY}_notifications`, JSON.stringify(notifications));
      localStorage.setItem(`${STORAGE_KEY}_invoices`, JSON.stringify(invoices));
      localStorage.setItem(`${STORAGE_KEY}_pharmacySales`, JSON.stringify(pharmacySales));
      localStorage.setItem(`${STORAGE_KEY}_staffAccounts`, JSON.stringify(staffAccounts));
      localStorage.setItem(`${STORAGE_KEY}_auditLogs`, JSON.stringify(auditLogs));
    } catch {
      // ignore storage quota overflow
    }
  }, [
    authToken,
    currentUser,
    departments,
    doctors,
    patients,
    appointments,
    queue,
    medicines,
    consultations,
    sharedReports,
    notifications,
    invoices,
    pharmacySales,
    staffAccounts,
    auditLogs
  ]);

  const syncFromBackend = async (tokenOverride?: string | null, roleOverride?: UserRole) => {
    try {
      const pubResp = await fetch('/api/public/overview');
      if (pubResp.ok) {
        const pubData = await pubResp.json();
        if (Array.isArray(pubData.departments) && pubData.departments.length > 0) {
          setDepartments(pubData.departments);
        }
        if (Array.isArray(pubData.doctors) && pubData.doctors.length > 0) {
          setDoctors(pubData.doctors);
        }
      }
    } catch {
      // keep local state if backend unavailable
    }

    const activeToken = tokenOverride !== undefined ? tokenOverride : authToken;
    const activeRole = roleOverride || currentUser?.role;
    if (!activeToken) return;

    try {
      const wsResp = await fetch('/api/staff/workspace', {
        headers: { Authorization: `Bearer ${activeToken}` }
      });
      if (wsResp.ok) {
        const ws = await wsResp.json();
        if (Array.isArray(ws.departments) && ws.departments.length > 0) setDepartments(ws.departments);
        if (Array.isArray(ws.doctors) && ws.doctors.length > 0) setDoctors(ws.doctors);
        if (Array.isArray(ws.patients)) setPatients(ws.patients);
        if (Array.isArray(ws.appointments)) setAppointments(ws.appointments);
        if (Array.isArray(ws.queue)) setQueue(ws.queue);
        if (Array.isArray(ws.medicines)) setMedicines(ws.medicines);
        if (Array.isArray(ws.consultations)) setConsultations(ws.consultations);
        if (Array.isArray(ws.sharedReports)) setSharedReports(ws.sharedReports);
        if (Array.isArray(ws.notifications)) setNotifications(ws.notifications);
        if (activeRole !== 'doctor') {
          if (Array.isArray(ws.invoices)) setInvoices(ws.invoices);
          if (Array.isArray(ws.pharmacySales)) setPharmacySales(ws.pharmacySales);
        }
        if (activeRole === 'admin' && Array.isArray(ws.auditLogs)) {
          setAuditLogs(ws.auditLogs);
        }
      }
    } catch {
      // keep local state
    }
  };

  useEffect(() => {
    void syncFromBackend();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const appendAudit = (
    actorName: string,
    actorRole: UserRole | 'public',
    action: string,
    target: string,
    status: 'success' | 'blocked',
    details: string
  ) => {
    const entry: AuditLogEntry = {
      id: `aud-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      timestamp: new Date().toLocaleString('en-US', {
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      }),
      actorName,
      actorRole,
      action,
      target,
      status,
      details
    };
    setAuditLogs((prev) => [entry, ...prev]);
  };

  // Protected route guard
  const setActiveTab = (tab: ActiveTab) => {
    const protectedMap: Partial<Record<ActiveTab, UserRole>> = {
      admin: 'admin',
      doctor: 'doctor',
      receptionist: 'receptionist',
      pharmacy: 'pharmacist'
    };

    const requiredRole = protectedMap[tab];
    if (requiredRole) {
      if (!currentUser || (currentUser.role !== requiredRole && currentUser.role !== 'admin')) {
        appendAudit(
          currentUser?.name || 'Public Visitor',
          currentUser?.role || 'public',
          'PROTECTED_ROUTE_REDIRECT',
          `/${tab}`,
          'blocked',
          `Unauthenticated or unauthorized navigation to ${tab} redirected to Staff Login.`
        );
        setActiveTabState('staff-login');
        return;
      }
      // Strict Doctor Portal lock: Admin must still use Doctor Portal via Doctor account or explicit inspection?
      // To preserve strict isolation, Admin goes to Admin, Doctor goes to Doctor.
      if (tab === 'doctor' && currentUser.role !== 'doctor') {
        setActiveTabState('staff-login');
        return;
      }
      if (authToken) {
        void syncFromBackend();
      }
    }
    setActiveTabState(tab);
  };

  // Central Auth Login
  const loginStaff = async (
    identifier: string,
    password: string,
    portalRole: 'doctor' | 'admin' | 'receptionist' | 'pharmacist'
  ): Promise<{ success: boolean; error?: string; user?: User }> => {
    const cleanId = identifier.trim().toLowerCase();
    if (!cleanId || !password) {
      return { success: false, error: 'Please enter Doctor/Staff Name, Staff ID or Email and Password.' };
    }

    // Attempt live Express /api/auth/login first
    try {
      const resp = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: cleanId, password, portalRole })
      });
      if (resp.ok) {
        const data = await resp.json();
        setAuthToken(data.token);
        setCurrentUser(data.user);
        appendAudit(
          data.user.name,
          data.user.role,
          'CENTRAL_AUTH_LOGIN',
          `${portalRole.toUpperCase()} Portal`,
          'success',
          `Authenticated via /api/auth/login (${data.user.staffId}).`
        );
        const targetTab: ActiveTab =
          portalRole === 'pharmacist' ? 'pharmacy' : portalRole;
        setActiveTabState(targetTab);
        void syncFromBackend(data.token, data.user.role);
        return { success: true, user: data.user };
      } else if (resp.status === 401 || resp.status === 403 || resp.status === 400) {
        const errData = await resp.json().catch(() => ({}));
        appendAudit(
          identifier,
          'public',
          'LOGIN_BLOCKED',
          `${portalRole.toUpperCase()} Portal`,
          'blocked',
          errData.error || 'Invalid credentials or wrong portal.'
        );
        return { success: false, error: errData.error || 'Authentication rejected.' };
      }
    } catch {
      // Fallback to local verified staffAccounts if server middleware unavailable
    }

    const normalizeName = (str: string) =>
      str
        .toLowerCase()
        .replace(/^dr\.?\s*/i, '')
        .replace(/\s+/g, ' ')
        .trim();
    const cleanNameInput = normalizeName(cleanId);

    const account = staffAccounts.find(
      (s) =>
        s.email.toLowerCase() === cleanId ||
        s.staffId.toLowerCase() === cleanId ||
        s.name.toLowerCase() === cleanId ||
        normalizeName(s.name) === cleanNameInput
    );
    if (!account || account.password !== password) {
      appendAudit(
        identifier,
        'public',
        'LOGIN_FAILED',
        `${portalRole.toUpperCase()} Portal`,
        'blocked',
        'Invalid staff name/ID/email or incorrect password.'
      );
      return {
        success: false,
        error: 'Invalid Doctor/Staff Name, ID/Email, or Password. Login blocked.'
      };
    }
    if (!account.active) {
      return { success: false, error: 'Staff account is disabled by Administrator.' };
    }
    if (account.role !== portalRole) {
      appendAudit(
        account.name,
        account.role,
        'PORTAL_ROLE_MISMATCH',
        `${portalRole.toUpperCase()} Portal`,
        'blocked',
        `Account role (${account.role}) blocked from ${portalRole} portal.`
      );
      return {
        success: false,
        error: `Access denied: This account belongs to ${account.role.toUpperCase()}, not ${portalRole.toUpperCase()}.`
      };
    }

    const safeUser: User = {
      id: account.id,
      staffId: account.staffId,
      name: account.name,
      email: account.email,
      role: account.role,
      doctorId: account.doctorId,
      department: account.department,
      avatar: account.avatar,
      phone: account.phone,
      active: account.active
    };
    setAuthToken(`local-jwt-${account.staffId}-${Date.now()}`);
    setCurrentUser(safeUser);
    appendAudit(
      safeUser.name,
      safeUser.role,
      'STAFF_LOGIN_SUCCESS',
      `${portalRole.toUpperCase()} Portal`,
      'success',
      `Authenticated staff session for ${safeUser.staffId}.`
    );
    setActiveTabState(portalRole === 'pharmacist' ? 'pharmacy' : portalRole);
    return { success: true, user: safeUser };
  };

  const logoutStaff = () => {
    if (currentUser) {
      appendAudit(
        currentUser.name,
        currentUser.role,
        'STAFF_LOGOUT',
        'Central Auth Session',
        'success',
        'Staff user signed out cleanly back to public portal.'
      );
    }
    setAuthToken(null);
    setCurrentUser(null);
    setActiveTabState('public');
    setPublicSection('home');
  };

  const logoutToStaffPortal = () => {
    if (currentUser) {
      appendAudit(
        currentUser.name,
        currentUser.role,
        'STAFF_DESK_FINISHED',
        'Central Auth Session',
        'success',
        `Completed ${currentUser.role} desk session and returned to Staff Portal.`
      );
    }
    setAuthToken(null);
    setCurrentUser(null);
    setActiveTabState('staff-login');
  };

  // Public Appointment Submission -> ALWAYS starts as PENDING CONFIRMATION
  const submitPublicAppointment = async (payload: {
    patientName: string;
    patientEmail?: string;
    patientPhone: string;
    department: string;
    doctorId: string;
    appointmentDate: string;
    timeSlot: string;
    reason: string;
  }) => {
    const doc = doctors.find((d) => d.id === payload.doctorId);
    if (!doc) {
      return { success: false, message: 'Please choose a valid specialist doctor.' };
    }

    const cleanPhone = payload.patientPhone.trim();
    const cleanEmail = (payload.patientEmail || '').trim();
    const hasEmail = Boolean(cleanEmail && cleanEmail.includes('@'));
    if (!hasEmail) {
      return {
        success: false,
        message: 'Please provide a valid email address to receive your appointment confirmation.'
      };
    }

    const todayStr = getTodayLocalDateStr();
    if (payload.appointmentDate < todayStr) {
      return {
        success: false,
        message: `Appointment date cannot be in the past. Please choose ${todayStr} or later.`
      };
    }

    const conflict = appointments.find(
      (a) =>
        a.doctorId === payload.doctorId &&
        a.appointmentDate === payload.appointmentDate &&
        a.timeSlot === payload.timeSlot &&
        a.status !== 'cancelled' &&
        a.status !== 'rejected'
    );
    if (conflict) {
      return {
        success: false,
        message: `${doc.name} is already booked for ${payload.timeSlot} on ${payload.appointmentDate}. Please select another time slot.`
      };
    }

    // Attempt backend sync
    let serverAppt: Appointment | undefined;
    try {
      const resp = await fetch('/api/public/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (resp.ok) {
        const resJson = await resp.json();
        serverAppt = resJson.appointment;
      } else {
        const errJson = await resp.json().catch(() => null);
        if (errJson?.error) {
          return { success: false, message: errJson.error };
        }
      }
    } catch {
      // ignore offline fallback
    }

    const nextToken = appointments.length + 1;
    const trackingCode =
      serverAppt?.trackingCode ||
      `MP-${new Date().getFullYear()}-${String(100 + nextToken)}`;

    const newAppt: Appointment = serverAppt || {
      id: `apt-${Date.now()}`,
      trackingCode,
      patientId: `pat-${Date.now()}`,
      patientName: payload.patientName.trim(),
      patientEmail: cleanEmail,
      patientAge: 30,
      patientGender: 'Other',
      patientPhone: cleanPhone || 'Not provided',
      doctorId: doc.id,
      doctorName: doc.name,
      department: payload.department || doc.department,
      appointmentDate: payload.appointmentDate,
      timeSlot: payload.timeSlot,
      reason: payload.reason.trim() || 'General consultation',
      triagePriority: 'low',
      status: 'pending', // Pending confirmation until Doctor or Reception accepts! (No Email sent yet)
      tokenNumber: nextToken,
      fee: doc.consultationFee,
      paymentStatus: 'unpaid',
      source: 'public'
    };

    setAppointments((prev) => [newAppt, ...prev]);
    setNotifications((prev) => [
      {
        id: `notif-doc-${Date.now()}`,
        title: 'New Appointment Request (Pending)',
        message: `${newAppt.patientName} requested ${doc.name} on ${payload.appointmentDate} at ${payload.timeSlot}. Confirmation email held until approved.`,
        type: 'appointment',
        targetRole: 'doctor',
        targetDoctorId: doc.id,
        timestamp: 'Just now',
        read: false
      },
      {
        id: `notif-rec-${Date.now() + 1}`,
        title: 'New Online Booking Pending Verification',
        message: `${trackingCode}: ${newAppt.patientName} requested ${doc.name} (${payload.appointmentDate} @ ${payload.timeSlot}). Confirm to send Email.`,
        type: 'appointment',
        targetRole: 'receptionist',
        timestamp: 'Just now',
        read: false
      },
      ...prev
    ]);
    appendAudit(
      newAppt.patientName,
      'public',
      'PUBLIC_BOOKING_SUBMITTED',
      `${trackingCode} (${doc.name})`,
      'success',
      `Created appointment request with status PENDING CONFIRMATION (Confirmation Email held until approved).`
    );

    return {
      success: true,
      message:
        'Appointment request submitted with Pending Confirmation status. Confirmation Email will be sent once Reception or Doctor confirms.',
      appointment: newAppt
    };
  };

  // Doctor / Reception Accepts or Rejects a Pending Appointment -> Dispatches Confirmation Email on Confirm
  const decideAppointment = async (
    id: string,
    decision: 'confirm' | 'reject',
    rejectionReason?: string,
    channel?: ConfirmationChannel,
    patientEmailOverride?: string
  ): Promise<{
    success: boolean;
    error?: string;
    appointment?: Appointment;
    confirmationDispatch?: ConfirmationDispatch;
  }> => {
    const appt = appointments.find((a) => a.id === id);
    if (!appt) return { success: false, error: 'Appointment not found.' };

    // Client-side guard matching server-side guard
    if (currentUser?.role === 'doctor' && appt.doctorId !== currentUser.doctorId) {
      appendAudit(
        currentUser.name,
        'doctor',
        'CROSS_DOCTOR_MOD_BLOCKED',
        id,
        'blocked',
        `Blocked attempt by ${currentUser.name} to modify ${appt.doctorName}'s appointment.`
      );
      return {
        success: false,
        error: 'Security Violation: You can only accept or reject your own assigned appointments.'
      };
    }

    const effectiveAppt: Appointment = {
      ...appt,
      patientEmail: patientEmailOverride?.trim() || appt.patientEmail
    };

    if (decision === 'confirm') {
      const cleanEmail = (effectiveAppt.patientEmail || '').trim();
      const hasEmail = Boolean(cleanEmail && cleanEmail.includes('@'));
      if (!hasEmail) {
        return {
          success: false,
          error: 'Patient has no valid email address on file. Enter an email address to send confirmation.'
        };
      }
    }

    let serverAppt: Appointment | undefined;
    let serverDispatch: ConfirmationDispatch | undefined;

    if (authToken) {
      try {
        const resp = await fetch(`/api/appointments/${id}/decision`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`
          },
          body: JSON.stringify({
            decision,
            rejectionReason,
            channel: 'email',
            patientEmailOverride
          })
        });
        const data = await resp.json().catch(() => null);
        if (!resp.ok) {
          return {
            success: false,
            error: data?.error || 'Could not process appointment decision on server.'
          };
        }
        serverAppt = data?.appointment;
        serverDispatch = data?.confirmationDispatch;
      } catch {
        // continue local state update
      }
    }

    const staffName = currentUser?.name || 'Authorized Staff';
    const nextStatus: AppointmentStatus = decision === 'confirm' ? 'confirmed' : 'rejected';
    let localDispatch: ConfirmationDispatch | undefined =
      decision === 'confirm'
        ? serverDispatch
          ? { ...serverDispatch }
          : buildConfirmationDispatch({
              appointment: effectiveAppt,
              confirmedBy: staffName,
              channel
            })
        : undefined;

    if (
      decision === 'confirm' &&
      localDispatch &&
      localDispatch.emailDeliveryStatus !== 'sent' &&
      localDispatch.emailSent &&
      localDispatch.emailRecipient &&
      localDispatch.emailSubject &&
      localDispatch.emailBody
    ) {
      try {
        const gToken = await getAccessToken();
        if (gToken) {
          await sendGmailMessage(gToken, {
            to: localDispatch.emailRecipient,
            subject: localDispatch.emailSubject || 'Your MediPulse Appointment is Confirmed',
            body: localDispatch.emailBody || ''
          });
          localDispatch = {
            ...localDispatch,
            emailDeliveryStatus: 'sent',
            emailGatewayError: undefined,
            deliveryMode: 'webhook-dispatched',
            deliveryNote: `Real confirmation email delivered to ${localDispatch.emailRecipient} via connected Gmail account.`
          };
        }
      } catch (gErr: any) {
        localDispatch = {
          ...localDispatch,
          emailDeliveryStatus: 'failed',
          emailGatewayError: gErr?.message || 'Gmail OAuth delivery failed'
        };
      }
    }

    const updatedAppt: Appointment = serverAppt
      ? {
          ...serverAppt,
          confirmationDispatch: localDispatch || serverAppt.confirmationDispatch
        }
      : {
          ...effectiveAppt,
          status: nextStatus,
          reviewedBy: staffName,
          confirmedAt: localDispatch?.dispatchedAt,
          confirmationChannel: localDispatch?.channel,
          confirmationDispatch: localDispatch,
          rejectionReason: decision === 'reject' ? rejectionReason || 'Slot unavailable' : undefined
        };

    setAppointments((prev) => prev.map((a) => (a.id === id ? updatedAppt : a)));

    if (decision === 'confirm' && localDispatch) {
      const channelsLabel = `Email -> ${localDispatch.emailRecipient || effectiveAppt.patientEmail}`;

      setNotifications((prev) => [
        {
          id: `notif-dec-${Date.now()}`,
          title: 'Appointment Confirmed & Patient Notified',
          message: `${appt.trackingCode} (${appt.patientName}) confirmed by ${staffName}. Dispatched ${channelsLabel}.`,
          type: 'appointment',
          targetRole: 'doctor',
          targetDoctorId: appt.doctorId,
          timestamp: 'Just now',
          read: false
        },
        {
          id: `notif-dec-rec-${Date.now() + 1}`,
          title: 'Patient Confirmation Sent',
          message: `${channelsLabel} sent for ${appt.patientName} (${appt.appointmentDate} @ ${appt.timeSlot}).`,
          type: 'appointment',
          targetRole: 'receptionist',
          timestamp: 'Just now',
          read: false
        },
        ...prev
      ]);

      appendAudit(
        staffName,
        currentUser?.role || 'receptionist',
        'APPOINTMENT_CONFIRMED_NOTIFIED',
        `${appt.trackingCode} (${appt.patientName})`,
        'success',
        `Dispatched ${channelsLabel} • Scheduled Date: ${appt.appointmentDate} ${appt.timeSlot}`
      );
    } else {
      setNotifications((prev) => [
        {
          id: `notif-dec-${Date.now()}`,
          title: 'Appointment Declined',
          message: `${appt.trackingCode} (${appt.patientName}) for ${appt.doctorName} was declined by ${staffName}.`,
          type: 'appointment',
          targetRole: 'doctor',
          targetDoctorId: appt.doctorId,
          timestamp: 'Just now',
          read: false
        },
        ...prev
      ]);

      appendAudit(
        staffName,
        currentUser?.role || 'receptionist',
        'APPOINTMENT_REJECTED',
        `${appt.trackingCode} (${appt.patientName})`,
        'success',
        `${appt.doctorName} • ${appt.appointmentDate} ${appt.timeSlot}`
      );
    }

    return {
      success: true,
      appointment: updatedAppt,
      confirmationDispatch: localDispatch
    };
  };

  const updateAppointmentStatus = async (
    id: string,
    status: AppointmentStatus
  ): Promise<{ success: boolean; error?: string }> => {
    const targetAppt = appointments.find((a) => a.id === id);
    if (!targetAppt) {
      return { success: false, error: 'Appointment not found.' };
    }

    if (
      currentUser?.role === 'doctor' &&
      targetAppt.doctorId !== currentUser.doctorId
    ) {
      appendAudit(
        currentUser.name,
        'doctor',
        'CROSS_DOCTOR_MOD_BLOCKED',
        id,
        'blocked',
        `Blocked status update on ${targetAppt.doctorName}'s patient.`
      );
      return {
        success: false,
        error: 'Security Violation: Doctors can only manage their own assigned patients.'
      };
    }

    if (status === 'checked-in' || status === 'in-consultation') {
      if (
        targetAppt.status === 'pending' ||
        targetAppt.status === 'rejected' ||
        targetAppt.status === 'cancelled'
      ) {
        return {
          success: false,
          error: `Cannot perform check-in/check-up while appointment status is "${targetAppt.status}". Reception or Doctor must confirm it first.`
        };
      }
    }

    if (authToken) {
      try {
        const resp = await fetch(`/api/appointments/${id}/status`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`
          },
          body: JSON.stringify({ status })
        });
        if (!resp.ok) {
          const errJson = await resp.json().catch(() => null);
          return {
            success: false,
            error: errJson?.error || 'Server rejected appointment status change.'
          };
        }
      } catch {
        // continue local state update
      }
    }

    setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));

    if (status === 'checked-in') {
      if (!queue.some((q) => q.patientId === targetAppt.patientId && q.status !== 'done')) {
        const queuePriority =
          targetAppt.triagePriority === 'critical'
            ? 'critical'
            : targetAppt.triagePriority === 'high'
            ? 'urgent'
            : 'standard';
        const newQueueItem: TriageQueueItem = {
          id: `q-${Date.now()}`,
          tokenNumber: targetAppt.tokenNumber,
          patientName: targetAppt.patientName,
          patientId: targetAppt.patientId,
          doctorName: targetAppt.doctorName,
          doctorId: targetAppt.doctorId,
          department: targetAppt.department,
          priority: queuePriority,
          status: 'waiting',
          arrivalTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          room: doctors.find((d) => d.id === targetAppt.doctorId)?.roomNumber || 'OPD Hall A'
        };
        setQueue((prev) => [...prev, newQueueItem]);
      }
    }

    return { success: true };
  };

  const advanceQueue = (queueId: string) => {
    setQueue((prev) =>
      prev.map((item) => {
        if (item.id === queueId) {
          const nextStatus =
            item.status === 'waiting' ? 'called' : item.status === 'called' ? 'in-room' : 'done';
          return { ...item, status: nextStatus };
        }
        return item;
      })
    );
  };

  const callQueueToken = (queueId: string) => {
    const item = queue.find((q) => q.id === queueId);
    if (item) {
      setQueue((prev) => prev.map((q) => (q.id === queueId ? { ...q, status: 'called' } : q)));
      setNotifications((prev) => [
        {
          id: `call-${Date.now()}`,
          title: `Calling Token #${item.tokenNumber}`,
          message: `Patient ${item.patientName} please proceed to ${item.room} (${item.doctorName}).`,
          type: 'queue',
          timestamp: 'Just now',
          read: false
        },
        ...prev
      ]);
    }
  };

  const registerWalkIn = (
    patientData: Omit<Patient, 'id' | 'userId'>,
    appointmentData: {
      doctorId: string;
      reason: string;
      triagePriority: 'low' | 'medium' | 'high' | 'critical';
    }
  ) => {
    const patientId = `pat-${Date.now()}`;
    const newPatient: Patient = {
      ...patientData,
      id: patientId,
      userId: `u-walkin-${Date.now()}`
    };
    setPatients((prev) => [...prev, newPatient]);

    const targetDoc = doctors.find((d) => d.id === appointmentData.doctorId) || doctors[0];
    const todayStr = getTodayLocalDateStr();
    const nextToken = appointments.length + 1;
    const trackingCode = `MP-${new Date().getFullYear()}-${String(100 + nextToken)}`;

    const newAppointment: Appointment = {
      id: `apt-${Date.now()}`,
      trackingCode,
      patientId,
      patientName: patientData.name,
      patientEmail: patientData.email,
      patientAge: patientData.age,
      patientGender: patientData.gender,
      patientPhone: patientData.contactNumber,
      doctorId: targetDoc.id,
      doctorName: targetDoc.name,
      department: targetDoc.department,
      appointmentDate: todayStr,
      timeSlot: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      reason: appointmentData.reason,
      triagePriority: appointmentData.triagePriority,
      status: 'checked-in',
      tokenNumber: nextToken,
      fee: targetDoc.consultationFee,
      paymentStatus: 'pending-counter',
      source: 'walk-in'
    };

    setAppointments((prev) => [newAppointment, ...prev]);

    const queuePriority =
      appointmentData.triagePriority === 'critical'
        ? 'critical'
        : appointmentData.triagePriority === 'high'
        ? 'urgent'
        : 'standard';

    const newQueueItem: TriageQueueItem = {
      id: `q-${Date.now()}`,
      tokenNumber: nextToken,
      patientName: patientData.name,
      patientId,
      doctorName: targetDoc.name,
      doctorId: targetDoc.id,
      department: targetDoc.department,
      priority: queuePriority,
      status: 'waiting',
      arrivalTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      room: targetDoc.roomNumber
    };
    setQueue((prev) => [...prev, newQueueItem]);

    if (authToken) {
      fetch('/api/queue/walk-in', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({ patient: newPatient, appointment: newAppointment, queueItem: newQueueItem })
      }).catch(() => {});
    }

    setNotifications((prev) => [
      {
        id: `walkin-${Date.now()}`,
        title: 'Walk-In Patient Checked In',
        message: `${patientData.name} assigned Token #${nextToken} for ${targetDoc.name}.`,
        type: 'queue',
        targetRole: 'doctor',
        targetDoctorId: targetDoc.id,
        timestamp: 'Just now',
        read: false
      },
      ...prev
    ]);

    appendAudit(
      currentUser?.name || 'Reception',
      currentUser?.role || 'receptionist',
      'WALKIN_REGISTERED',
      `${trackingCode} (${patientData.name})`,
      'success',
      `Issued Token #${nextToken} to ${targetDoc.name}.`
    );

    return newAppointment;
  };

  const simulateLiveEmergency = () => {
    const emergencyPatient: Patient = {
      id: `pat-emg-${Date.now()}`,
      userId: `u-emg-${Date.now()}`,
      name: 'Mahfuzur Rahman (Trauma Inbound)',
      email: 'emergency@medipulse.org',
      dateOfBirth: '1984-06-12',
      age: 42,
      gender: 'Male',
      bloodGroup: 'O-',
      contactNumber: '+880 1999-000999',
      address: 'Mirpur Road Emergency Dispatch, Dhaka',
      emergencyContact: {
        name: 'Emergency Trauma Squad',
        relationship: 'Ambulance Unit 4',
        phone: '999'
      },
      knownAllergies: ['None Disclosed'],
      chronicConditions: ['Acute Chest Trauma'],
      recentVitals: {
        bloodPressure: '88/50',
        heartRate: 124,
        temperature: 97.9,
        spO2: 91,
        respiratoryRate: 28,
        weightKg: 78,
        heightCm: 175,
        recordedAt: 'Just now'
      }
    };
    setPatients((prev) => [emergencyPatient, ...prev]);

    const token = appointments.length + 1;
    const emergencyAppt: Appointment = {
      id: `apt-emg-${Date.now()}`,
      trackingCode: `EMG-${token}`,
      patientId: emergencyPatient.id,
      patientName: emergencyPatient.name,
      patientAge: emergencyPatient.age,
      patientGender: emergencyPatient.gender,
      patientPhone: emergencyPatient.contactNumber,
      doctorId: 'doc-1',
      doctorName: 'Dr. Marcus Vance',
      department: 'Cardiology',
      appointmentDate: getTodayLocalDateStr(),
      timeSlot: 'STAT Emergency',
      reason: 'Acute chest trauma, tachycardic, hypotensive',
      triagePriority: 'critical',
      status: 'in-consultation',
      tokenNumber: token,
      fee: 1500,
      paymentStatus: 'pending-counter',
      source: 'walk-in'
    };
    setAppointments((prev) => [emergencyAppt, ...prev]);

    setQueue((prev) => [
      {
        id: `q-emg-${Date.now()}`,
        tokenNumber: token,
        patientName: emergencyPatient.name,
        patientId: emergencyPatient.id,
        doctorName: 'Dr. Marcus Vance',
        doctorId: 'doc-1',
        department: 'Cardiology',
        priority: 'critical',
        status: 'in-room',
        arrivalTime: 'STAT Now',
        room: 'Emergency Resus Bay 1'
      },
      ...prev
    ]);

    setNotifications((prev) => [
      {
        id: `notif-emg-${Date.now()}`,
        title: 'CODE RED: Inbound Trauma Patient',
        message: 'Critical trauma admission in Resus Bay 1. Dr. Marcus Vance paged STAT.',
        type: 'emergency',
        timestamp: 'Just now',
        read: false
      },
      ...prev
    ]);
  };

  // Save Consultation & Auto-Generate Unified BDT Invoice (Doctor Fee + Lab Fee + Pharmacy Medicine Fee)
  const saveConsultation = (record: Omit<ConsultationRecord, 'id' | 'date'>): ConsultationRecord => {
    const consultationId = `cn-${Date.now()}`;
    const appt = appointments.find((a) => a.id === record.appointmentId);
    const patObj = patients.find((p) => p.id === record.patientId);
    const patName =
      record.patientName ||
      appt?.patientName ||
      patObj?.name ||
      'Outpatient';
    const docObj = doctors.find((d) => d.id === record.doctorId);

    const rxCode =
      record.rxCode || `RX-${new Date().getFullYear()}-${String(100 + consultations.length + 1)}`;
    const dispensePin =
      record.dispensePin || String(1000 + Math.floor(Math.random() * 9000));
    const signedAtPrecise =
      record.signedAtPrecise ||
      new Date().toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });

    const enrichedPrescriptions = record.prescriptions.map((p) => {
      const medMatch = medicines.find(
        (m) =>
          m.id === p.medicineId ||
          m.name.toLowerCase().includes(p.medicineName.toLowerCase()) ||
          p.medicineName.toLowerCase().includes(m.genericName.toLowerCase())
      );
      const qty = p.quantity || Math.max(10, p.durationDays || 10);
      const unitPrice = p.unitPrice ?? medMatch?.unitPrice ?? 15;
      return {
        ...p,
        medicineId: medMatch?.id || p.medicineId,
        quantity: qty,
        unitPrice
      };
    });

    const newRecord: ConsultationRecord = {
      ...record,
      rxCode,
      dispensePin,
      trackingCode: record.trackingCode || appt?.trackingCode,
      tokenNumber: record.tokenNumber || appt?.tokenNumber,
      patientName: patName,
      patientAge: record.patientAge ?? patObj?.age ?? appt?.patientAge,
      patientGender: record.patientGender || patObj?.gender || appt?.patientGender,
      patientPhone: record.patientPhone || patObj?.contactNumber || appt?.patientPhone,
      patientBloodGroup: record.patientBloodGroup || patObj?.bloodGroup,
      patientAllergies: record.patientAllergies || patObj?.knownAllergies || [],
      department: record.department || docObj?.department || 'General Medicine',
      prescriptions: enrichedPrescriptions,
      id: consultationId,
      date: new Date().toISOString(),
      signedAtPrecise,
      dispensed: false
    };

    setConsultations((prev) => [newRecord, ...prev]);

    setAppointments((prev) =>
      prev.map((a) =>
        a.id === record.appointmentId ? { ...a, status: 'completed', consultationId } : a
      )
    );
    setQueue((prev) =>
      prev.map((q) => (q.patientId === record.patientId ? { ...q, status: 'done' } : q))
    );

    const doctorFee = docObj?.consultationFee || 1000;
    const labFee = record.labTestsOrdered.length * 650;
    const medicineFee = enrichedPrescriptions.reduce(
      (sum, item) => sum + (item.quantity || 10) * (item.unitPrice || 15),
      0
    );

    const services: InvoiceServiceItem[] = [
      {
        category: 'consultation',
        description: `Doctor Fee — ${record.doctorName} (${docObj?.department || 'Specialist'})`,
        amount: doctorFee
      },
      ...record.labTestsOrdered.map((t) => ({
        category: 'lab' as const,
        description: `Lab Fee — ${t}`,
        amount: 650
      })),
      ...enrichedPrescriptions.map((rx) => ({
        category: 'pharmacy' as const,
        description: `Pharmacy Rx — ${rx.medicineName} (${rx.quantity} units @ ৳${rx.unitPrice})`,
        quantity: rx.quantity,
        unitPrice: rx.unitPrice,
        amount: (rx.quantity || 10) * (rx.unitPrice || 15)
      }))
    ];

    const newInvoice: Invoice = {
      id: `inv-${Date.now()}`,
      invoiceNumber: `INV-BD-${Math.floor(1000 + Math.random() * 9000)}`,
      rxCode,
      tokenNumber: newRecord.tokenNumber,
      patientId: record.patientId,
      patientName: patName,
      patientAge: newRecord.patientAge,
      patientPhone: newRecord.patientPhone,
      doctorName: record.doctorName,
      consultationId,
      date: new Date().toISOString().split('T')[0],
      doctorFee,
      labFee,
      medicineFee,
      services,
      totalAmount: doctorFee + labFee + medicineFee,
      status: 'pending'
    };

    setInvoices((prev) => [newInvoice, ...prev]);

    if (authToken) {
      fetch('/api/consultations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({ consultation: newRecord, invoice: newInvoice })
      }).catch(() => {});
    }

    setPatients((prev) =>
      prev.map((p) => (p.id === record.patientId ? { ...p, recentVitals: record.vitals } : p))
    );

    setNotifications((prev) => [
      {
        id: `notif-rx-${Date.now()}`,
        title: 'Prescription & Unified BDT Bill Ready',
        message: `${record.doctorName} signed Rx for ${patName}. Ready at Pharmacy Counter (৳${newInvoice.totalAmount.toLocaleString()}).`,
        type: 'pharmacy',
        targetRole: 'pharmacist',
        timestamp: 'Just now',
        read: false
      },
      ...prev
    ]);

    appendAudit(
      record.doctorName,
      'doctor',
      'CONSULTATION_FINALIZED',
      `${patName} (${newInvoice.invoiceNumber})`,
      'success',
      `Diagnosis saved & unified BDT invoice generated (Dr ৳${doctorFee} + Lab ৳${labFee} + Rx ৳${medicineFee}).`
    );

    return newRecord;
  };

  const updateDoctorSchedule = async (
    doctorId: string,
    updates: {
      availableDays?: string[];
      availableSlots?: string[];
      status?: 'available' | 'in-consultation' | 'off-duty';
    }
  ): Promise<{ success: boolean; error?: string }> => {
    if (currentUser?.role === 'doctor' && currentUser.doctorId !== doctorId) {
      return { success: false, error: 'You may only update your own schedule.' };
    }

    if (authToken) {
      try {
        await fetch(`/api/doctors/${doctorId}/schedule`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`
          },
          body: JSON.stringify(updates)
        });
      } catch {
        // continue local state update
      }
    }

    setDoctors((prev) => prev.map((d) => (d.id === doctorId ? { ...d, ...updates } : d)));
    const targetName = doctors.find((d) => d.id === doctorId)?.name || doctorId;
    appendAudit(
      currentUser?.name || targetName,
      currentUser?.role || 'doctor',
      'SCHEDULE_UPDATED',
      targetName,
      'success',
      `Schedule & availability updated (live on public Find a Doctor).`
    );
    return { success: true };
  };

  // Doctor-to-Doctor Medical Report Sharing (PDF Page 15)
  const shareMedicalReport = (payload: {
    consultationId: string;
    toDoctorId: string;
    referralNote: string;
  }) => {
    const consult = consultations.find((c) => c.id === payload.consultationId);
    const toDoc = doctors.find((d) => d.id === payload.toDoctorId);
    if (!consult || !toDoc) {
      return { success: false, message: 'Invalid consultation record or recipient doctor.' };
    }

    const fromDoc = doctors.find((d) => d.id === consult.doctorId);
    const newShare: SharedMedicalReport = {
      id: `share-${Date.now()}`,
      consultationId: consult.id,
      patientId: consult.patientId,
      patientName: consult.patientName || 'Patient',
      fromDoctorId: consult.doctorId,
      fromDoctorName: fromDoc?.name || consult.doctorName,
      toDoctorId: toDoc.id,
      toDoctorName: toDoc.name,
      diagnosis: consult.diagnosis,
      referralNote:
        payload.referralNote.trim() || 'Shared for specialist review and second clinical opinion.',
      vitals: consult.vitals,
      prescriptions: consult.prescriptions,
      labTestsOrdered: consult.labTestsOrdered,
      sharedAt: new Date().toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      }),
      acknowledged: false
    };

    setSharedReports((prev) => [newShare, ...prev]);
    setNotifications((prev) => [
      {
        id: `notif-share-${Date.now()}`,
        title: `Shared Patient Report from ${newShare.fromDoctorName}`,
        message: `${newShare.patientName} (${newShare.diagnosis}) shared for specialist collaboration.`,
        type: 'referral',
        targetRole: 'doctor',
        targetDoctorId: toDoc.id,
        timestamp: 'Just now',
        read: false
      },
      ...prev
    ]);

    appendAudit(
      newShare.fromDoctorName,
      'doctor',
      'MEDICAL_REPORT_SHARED',
      `${newShare.patientName} -> ${toDoc.name}`,
      'success',
      newShare.referralNote
    );

    return {
      success: true,
      message: `Medical report for ${newShare.patientName} shared with ${toDoc.name} (${toDoc.department}).`
    };
  };

  const acknowledgeSharedReport = (reportId: string) => {
    setSharedReports((prev) =>
      prev.map((r) => (r.id === reportId ? { ...r, acknowledged: true } : r))
    );
  };

  // Admin Operations
  const addDoctor = (
    doc: Omit<Doctor, 'id' | 'userId' | 'rating' | 'avatar'> & { password?: string }
  ) => {
    const newDocId = `doc-${Date.now()}`;
    const newUserId = `u-doc-${Date.now()}`;
    const portraitIdx = doctors.length % HOSPITAL_MEDIA.portraits.length;
    const cleanName = doc.name.startsWith('Dr.') ? doc.name : `Dr. ${doc.name}`;

    const newDoctor: Doctor = {
      id: newDocId,
      userId: newUserId,
      name: cleanName,
      email: doc.email,
      specialization: doc.specialization,
      qualification: doc.qualification || 'MBBS, MD',
      department: doc.department,
      consultationFee: Number(doc.consultationFee) || 1000,
      availableDays: doc.availableDays.length
        ? doc.availableDays
        : ['Saturday', 'Sunday', 'Monday', 'Wednesday', 'Thursday'],
      availableSlots: doc.availableSlots.length
        ? doc.availableSlots
        : ['09:00 AM', '10:00 AM', '11:00 AM', '04:00 PM', '06:00 PM'],
      experienceYears: Number(doc.experienceYears) || 6,
      rating: 4.9,
      roomNumber: doc.roomNumber || 'OPD Room 201',
      status: doc.status || 'available',
      avatar: HOSPITAL_MEDIA.portraits[portraitIdx],
      bio: doc.bio || `Specialist consultant in ${doc.department}.`
    };

    setDoctors((prev) => [newDoctor, ...prev]);

    // Also create matching staff login account automatically with unique password
    const cleanFirst =
      cleanName
        .replace(/^dr\.?\s*/i, '')
        .trim()
        .split(/\s+/)[0]
        ?.toLowerCase()
        .replace(/[^a-z]/g, '') || 'doctor';
    const uniqueDocPassword = doc.password || `${cleanFirst}doc${121 + doctors.length}`;
    const generatedStaffId = `DOC-${201 + doctors.length}`;

    const newStaff: StaffAccount = {
      id: newUserId,
      staffId: generatedStaffId,
      name: cleanName,
      email: doc.email,
      role: 'doctor',
      doctorId: newDocId,
      department: doc.department,
      avatar: newDoctor.avatar,
      phone: '+880 1711-000999',
      password: uniqueDocPassword,
      createdAt: new Date().toISOString().split('T')[0],
      active: true
    };
    setStaffAccounts((prev) => [newStaff, ...prev]);

    if (authToken) {
      fetch('/api/admin/doctors', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({
          doctor: newDoctor,
          staffAccount: newStaff,
          password: uniqueDocPassword
        })
      }).catch(() => {});
    }

    appendAudit(
      currentUser?.name || 'Admin',
      'admin',
      'DOCTOR_ADDED',
      `${cleanName} (${doc.department})`,
      'success',
      `Fee: ৳${newDoctor.consultationFee} • Staff ID: ${newStaff.staffId}`
    );
  };

  const updateDoctor = (id: string, updates: Partial<Doctor>) => {
    setDoctors((prev) => prev.map((d) => (d.id === id ? { ...d, ...updates } : d)));
    appendAudit(
      currentUser?.name || 'Admin',
      'admin',
      'DOCTOR_UPDATED',
      id,
      'success',
      `Updated doctor profile details.`
    );
  };

  const deleteDoctor = (id: string) => {
    const target = doctors.find((d) => d.id === id);
    setDoctors((prev) => prev.filter((d) => d.id !== id));
    if (authToken) {
      fetch(`/api/admin/doctors/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` }
      }).catch(() => {});
    }
    appendAudit(
      currentUser?.name || 'Admin',
      'admin',
      'DOCTOR_REMOVED',
      target?.name || id,
      'success',
      'Removed doctor from active hospital directory.'
    );
  };

  const addDepartment = (dept: Omit<DepartmentInfo, 'id'>) => {
    const newDept: DepartmentInfo = {
      ...dept,
      id: `dept-${Date.now()}`
    };
    setDepartments((prev) => [...prev, newDept]);
    if (authToken) {
      fetch('/api/admin/departments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify(newDept)
      }).catch(() => {});
    }
    appendAudit(
      currentUser?.name || 'Admin',
      'admin',
      'DEPARTMENT_ADDED',
      dept.name,
      'success',
      `Floor: ${dept.floor}, Head: ${dept.headDoctor}`
    );
  };

  const deleteDepartment = (id: string) => {
    const target = departments.find((d) => d.id === id);
    setDepartments((prev) => prev.filter((d) => d.id !== id));
    if (authToken) {
      fetch(`/api/admin/departments/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` }
      }).catch(() => {});
    }
    appendAudit(
      currentUser?.name || 'Admin',
      'admin',
      'DEPARTMENT_REMOVED',
      target?.name || id,
      'success',
      'Deleted department from clinical directory.'
    );
  };

  const createStaffAccount = async (payload: {
    staffId?: string;
    name: string;
    email: string;
    password: string;
    role: 'admin' | 'doctor' | 'receptionist' | 'pharmacist';
    department?: string;
    doctorId?: string;
    phone?: string;
  }): Promise<{ success: boolean; error?: string }> => {
    if (currentUser?.role !== 'admin') {
      return { success: false, error: 'Only Administrators can create staff accounts.' };
    }
    if (staffAccounts.some((s) => s.email.toLowerCase() === payload.email.toLowerCase())) {
      return { success: false, error: 'Email is already registered to another staff member.' };
    }

    if (authToken) {
      try {
        await fetch('/api/admin/staff', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`
          },
          body: JSON.stringify(payload)
        });
      } catch {
        // continue local fallback
      }
    }

    const genId =
      payload.staffId ||
      `${payload.role.slice(0, 3).toUpperCase()}-${Math.floor(400 + Math.random() * 599)}`;

    const created: StaffAccount = {
      id: `u-${Date.now()}`,
      staffId: genId,
      name: payload.name,
      email: payload.email,
      password: payload.password,
      role: payload.role,
      department: payload.department || payload.role,
      doctorId: payload.doctorId,
      phone: payload.phone || '+880 1700-000000',
      avatar: HOSPITAL_MEDIA.portraits[0],
      createdAt: new Date().toISOString().split('T')[0],
      active: true
    };
    setStaffAccounts((prev) => [created, ...prev]);

    appendAudit(
      currentUser.name,
      'admin',
      'STAFF_ACCOUNT_CREATED',
      `${created.staffId} (${created.role})`,
      'success',
      `Admin created ${created.role} login credentials for ${created.name}.`
    );
    return { success: true };
  };

  const toggleStaffActive = (staffUserId: string) => {
    setStaffAccounts((prev) =>
      prev.map((s) => (s.id === staffUserId ? { ...s, active: !s.active } : s))
    );
  };

  // Admin-Only Reassignment to a Free / Available Doctor
  const reassignAppointmentByAdmin = async (
    appointmentId: string,
    targetDoctorId: string,
    reason?: string
  ): Promise<{ success: boolean; error?: string }> => {
    if (currentUser?.role !== 'admin') {
      appendAudit(
        currentUser?.name || 'Unauthorized User',
        currentUser?.role || 'public',
        'UNAUTHORIZED_REASSIGN_BLOCKED',
        appointmentId,
        'blocked',
        'Non-admin user attempted to reassign a patient between doctors.'
      );
      return {
        success: false,
        error: 'Only Hospital Admin can reassign a patient to another free doctor.'
      };
    }

    const appt = appointments.find((a) => a.id === appointmentId);
    const targetDoc = doctors.find((d) => d.id === targetDoctorId);
    if (!appt) return { success: false, error: 'Appointment not found.' };
    if (!targetDoc) return { success: false, error: 'Target doctor not found.' };
    if (appt.doctorId === targetDoc.id) {
      return { success: false, error: 'Patient is already assigned to this doctor.' };
    }
    if (targetDoc.status !== 'available') {
      return {
        success: false,
        error: `${targetDoc.name} is currently ${targetDoc.status}. Please pick a Free / Available doctor.`
      };
    }

    if (authToken) {
      try {
        const resp = await fetch(`/api/admin/appointments/${appointmentId}/reassign`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`
          },
          body: JSON.stringify({ targetDoctorId, reason })
        });
        if (!resp.ok && (resp.status === 401 || resp.status === 403)) {
          const err = await resp.json().catch(() => ({}));
          return { success: false, error: err.error || 'Admin permission rejected by server.' };
        }
      } catch {
        // continue local sync
      }
    }

    const prevDoctorName = appt.doctorName;
    const prevDoctorId = appt.doctorId;
    const finalReason =
      reason?.trim() || `Admin assigned free specialist ${targetDoc.name} (${targetDoc.department})`;

    setAppointments((prev) =>
      prev.map((a) =>
        a.id === appointmentId
          ? {
              ...a,
              reassignedFromDoctorId: prevDoctorId,
              reassignedFromDoctorName: prevDoctorName,
              reassignedByAdmin: currentUser.name,
              reassignmentReason: finalReason,
              doctorId: targetDoc.id,
              doctorName: targetDoc.name,
              department: targetDoc.department
            }
          : a
      )
    );

    setQueue((prev) =>
      prev.map((q) =>
        q.patientId === appt.patientId && q.status !== 'done'
          ? {
              ...q,
              doctorId: targetDoc.id,
              doctorName: targetDoc.name,
              department: targetDoc.department,
              room: targetDoc.roomNumber
            }
          : q
      )
    );

    setNotifications((prev) => [
      {
        id: `notif-reassign-${Date.now()}`,
        title: 'Admin Reassigned Patient to You',
        message: `${currentUser.name} reassigned ${appt.patientName} (${appt.trackingCode}) from ${prevDoctorName} to ${targetDoc.name}.`,
        type: 'appointment',
        targetRole: 'doctor',
        targetDoctorId: targetDoc.id,
        timestamp: 'Just now',
        read: false
      },
      ...prev
    ]);

    appendAudit(
      currentUser.name,
      'admin',
      'ADMIN_PATIENT_REASSIGNED',
      `${appt.trackingCode} (${appt.patientName})`,
      'success',
      `Reassigned from ${prevDoctorName} to free doctor ${targetDoc.name}. Reason: ${finalReason}`
    );

    return { success: true };
  };

  // Pharmacy Operations
  const addMedicine = (med: Omit<MedicineItem, 'id'>) => {
    setMedicines((prev) => [{ ...med, id: `med-${Date.now()}` }, ...prev]);
    appendAudit(
      currentUser?.name || 'Pharmacist',
      currentUser?.role || 'pharmacist',
      'MEDICINE_ADDED',
      med.name,
      'success',
      `Initial stock: ${med.stockQty} units @ ৳${med.unitPrice}`
    );
  };

  const restockMedicine = (id: string, addQty: number) => {
    setMedicines((prev) =>
      prev.map((m) => (m.id === id ? { ...m, stockQty: Math.max(0, m.stockQty + addQty) } : m))
    );
    const med = medicines.find((m) => m.id === id);
    appendAudit(
      currentUser?.name || 'Pharmacist',
      currentUser?.role || 'pharmacist',
      'MEDICINE_RESTOCKED',
      med?.name || id,
      'success',
      `Added +${addQty} units to pharmacy stock.`
    );
  };

  const recordDispenseSafetyBlock = (target: string, details: string) => {
    appendAudit(
      currentUser?.name || 'Pharmacist',
      'pharmacist',
      'WRONG_PATIENT_DISPENSE_BLOCKED',
      target,
      'blocked',
      details
    );
  };

  const dispenseConsultation = (consultationId: string, verifiedByMethod?: string) => {
    const consult = consultations.find((c) => c.id === consultationId);
    if (!consult) return { success: false, message: 'Consultation not found.' };
    if (consult.dispensed) return { success: false, message: 'Medicines already dispensed for this Rx.' };

    // Verify availability before deducting stock
    const updatedMeds = [...medicines];
    const saleItems: PharmacySale['items'] = [];
    for (const rx of consult.prescriptions) {
      const idx = updatedMeds.findIndex(
        (m) =>
          m.id === rx.medicineId ||
          m.name.toLowerCase().includes(rx.medicineName.toLowerCase())
      );
      const qtyNeeded = rx.quantity || Math.max(10, rx.durationDays || 10);
      if (idx !== -1) {
        if (updatedMeds[idx].stockQty < qtyNeeded) {
          return {
            success: false,
            message: `Insufficient stock for ${updatedMeds[idx].name} (Available: ${updatedMeds[idx].stockQty}, Required: ${qtyNeeded}).`
          };
        }
        updatedMeds[idx] = {
          ...updatedMeds[idx],
          stockQty: updatedMeds[idx].stockQty - qtyNeeded
        };
        saleItems.push({
          medicineId: updatedMeds[idx].id,
          medicineName: updatedMeds[idx].name,
          quantity: qtyNeeded,
          unitPrice: updatedMeds[idx].unitPrice,
          subtotal: qtyNeeded * updatedMeds[idx].unitPrice
        });
      } else {
        const fallbackPrice = rx.unitPrice || 15;
        saleItems.push({
          medicineName: rx.medicineName,
          quantity: qtyNeeded,
          unitPrice: fallbackPrice,
          subtotal: qtyNeeded * fallbackPrice
        });
      }
    }

    setMedicines(updatedMeds);
    setConsultations((prev) =>
      prev.map((c) =>
        c.id === consultationId
          ? {
              ...c,
              dispensed: true,
              dispensedAt: new Date().toLocaleTimeString(),
              verifiedByMethod: verifiedByMethod || 'Token + PIN + 5-Rights Verified'
            }
          : c
      )
    );

    const linkedInvoice = invoices.find((inv) => inv.consultationId === consultationId);
    const medicineTotal = saleItems.reduce((sum, i) => sum + i.subtotal, 0);
    const docFee = linkedInvoice?.doctorFee ?? (doctors.find((d) => d.id === consult.doctorId)?.consultationFee || 1000);
    const labFee = linkedInvoice?.labFee ?? consult.labTestsOrdered.length * 650;

    let finalInvoice = linkedInvoice;
    if (!finalInvoice) {
      finalInvoice = {
        id: `inv-${Date.now()}`,
        invoiceNumber: `INV-BD-${Math.floor(1000 + Math.random() * 9000)}`,
        rxCode: consult.rxCode,
        tokenNumber: consult.tokenNumber,
        patientId: consult.patientId,
        patientName: consult.patientName || 'Patient',
        patientAge: consult.patientAge,
        patientPhone: consult.patientPhone,
        doctorName: consult.doctorName,
        consultationId,
        date: new Date().toISOString().split('T')[0],
        doctorFee: docFee,
        labFee,
        medicineFee: medicineTotal,
        services: [
          { category: 'consultation', description: `Doctor Fee — ${consult.doctorName}`, amount: docFee },
          ...consult.labTestsOrdered.map((t) => ({
            category: 'lab' as const,
            description: `Lab Fee — ${t}`,
            amount: 650
          })),
          ...saleItems.map((si) => ({
            category: 'pharmacy' as const,
            description: `Medicine — ${si.medicineName} (${si.quantity}x @ ৳${si.unitPrice})`,
            quantity: si.quantity,
            unitPrice: si.unitPrice,
            amount: si.subtotal
          }))
        ],
        totalAmount: docFee + labFee + medicineTotal,
        status: 'pending'
      };
      setInvoices((prev) => [finalInvoice!, ...prev]);
    }

    const newSale: PharmacySale = {
      id: `sale-${Date.now()}`,
      saleNumber: `PHM-SALE-${Math.floor(100 + Math.random() * 899)}`,
      rxCode: consult.rxCode,
      tokenNumber: consult.tokenNumber,
      consultationId,
      invoiceId: finalInvoice.id,
      patientName: consult.patientName || 'Patient',
      patientPhone: consult.patientPhone,
      doctorName: consult.doctorName,
      items: saleItems,
      medicineTotal,
      doctorFee: docFee,
      labFee,
      grandTotal: docFee + labFee + medicineTotal,
      dispensedBy: currentUser?.name || 'Pharmacy Officer',
      dispensedAt: new Date().toLocaleString('en-US', {
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      }),
      verifiedMethod: verifiedByMethod || 'Token + PIN + 5-Rights Verified'
    };
    setPharmacySales((prev) => [newSale, ...prev]);

    if (authToken) {
      fetch('/api/pharmacy/dispense', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({
          consultationId,
          verifiedByMethod: verifiedByMethod || 'Token + PIN + 5-Rights Verified',
          updatedMedicines: updatedMeds,
          invoice: finalInvoice,
          sale: newSale
        })
      }).catch(() => {});
    }

    appendAudit(
      currentUser?.name || 'Pharmacist',
      'pharmacist',
      'PRESCRIPTION_DISPENSED_VERIFIED',
      `${consult.rxCode || consult.id} • ${consult.patientName || consult.patientId} (${newSale.saleNumber})`,
      'success',
      `Verified (${verifiedByMethod || '5-Rights Check'}) & dispensed ${saleItems.length} medicine items (৳${medicineTotal}).`
    );

    return {
      success: true,
      message: `Identity verified & medicines dispensed for ${consult.patientName} (${consult.rxCode || `Token #${consult.tokenNumber}`})! Invoice #${finalInvoice.invoiceNumber} ready.`,
      invoice: finalInvoice,
      sale: newSale
    };
  };

  const createCustomUnifiedInvoice = (payload: {
    patientName: string;
    patientPhone?: string;
    doctorName: string;
    doctorFee: number;
    labFee: number;
    medicineItems: { medicineId: string; quantity: number }[];
  }) => {
    const updatedMeds = [...medicines];
    const services: InvoiceServiceItem[] = [];
    if (payload.doctorFee > 0) {
      services.push({
        category: 'consultation',
        description: `Doctor Consultation Fee — ${payload.doctorName}`,
        amount: payload.doctorFee
      });
    }
    if (payload.labFee > 0) {
      services.push({
        category: 'lab',
        description: `Diagnostic & Pathology Lab Fee`,
        amount: payload.labFee
      });
    }

    let medicineFee = 0;
    const saleItems: PharmacySale['items'] = [];

    for (const item of payload.medicineItems) {
      if (item.quantity <= 0) continue;
      const idx = updatedMeds.findIndex((m) => m.id === item.medicineId);
      if (idx === -1) continue;
      if (updatedMeds[idx].stockQty < item.quantity) {
        return {
          success: false,
          message: `Not enough stock for ${updatedMeds[idx].name} (Only ${updatedMeds[idx].stockQty} left).`
        };
      }
      updatedMeds[idx] = {
        ...updatedMeds[idx],
        stockQty: updatedMeds[idx].stockQty - item.quantity
      };
      const sub = updatedMeds[idx].unitPrice * item.quantity;
      medicineFee += sub;
      services.push({
        category: 'pharmacy',
        description: `Medicine — ${updatedMeds[idx].name} (${item.quantity}x @ ৳${updatedMeds[idx].unitPrice})`,
        quantity: item.quantity,
        unitPrice: updatedMeds[idx].unitPrice,
        amount: sub
      });
      saleItems.push({
        medicineId: updatedMeds[idx].id,
        medicineName: updatedMeds[idx].name,
        quantity: item.quantity,
        unitPrice: updatedMeds[idx].unitPrice,
        subtotal: sub
      });
    }

    setMedicines(updatedMeds);
    const totalAmount = payload.doctorFee + payload.labFee + medicineFee;

    const newInv: Invoice = {
      id: `inv-${Date.now()}`,
      invoiceNumber: `INV-BD-${Math.floor(1000 + Math.random() * 9000)}`,
      patientId: `pat-counter-${Date.now()}`,
      patientName: payload.patientName,
      patientPhone: payload.patientPhone,
      doctorName: payload.doctorName,
      date: new Date().toISOString().split('T')[0],
      doctorFee: payload.doctorFee,
      labFee: payload.labFee,
      medicineFee,
      services,
      totalAmount,
      status: 'pending'
    };

    setInvoices((prev) => [newInv, ...prev]);

    if (saleItems.length > 0) {
      setPharmacySales((prev) => [
        {
          id: `sale-${Date.now()}`,
          saleNumber: `PHM-SALE-${Math.floor(100 + Math.random() * 899)}`,
          invoiceId: newInv.id,
          patientName: payload.patientName,
          doctorName: payload.doctorName,
          items: saleItems,
          medicineTotal: medicineFee,
          doctorFee: payload.doctorFee,
          labFee: payload.labFee,
          grandTotal: totalAmount,
          dispensedBy: currentUser?.name || 'Pharmacy Officer',
          dispensedAt: new Date().toLocaleString('en-US', {
            month: 'short',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
          })
        },
        ...prev
      ]);
    }

    return {
      success: true,
      message: `Unified BDT Bill #${newInv.invoiceNumber} generated (৳${totalAmount.toLocaleString()}).`,
      invoice: newInv
    };
  };

  const payInvoice = (
    invoiceId: string,
    paymentMethod: string,
    transactionDetails?: { transactionId?: string; mfsNumber?: string; cardLast4?: string }
  ) => {
    const existing = invoices.find((i) => i.id === invoiceId);
    if (!existing) {
      return { success: false, message: 'Invoice not found.' };
    }

    const txId =
      transactionDetails?.transactionId ||
      `BDTX-${Math.floor(100000 + Math.random() * 900000)}`;
    const nowIso = new Date().toISOString();

    const updatedInvoice: Invoice = {
      ...existing,
      status: 'paid',
      paymentMethod,
      transactionId: txId,
      paidAt: nowIso,
      collectedBy: currentUser?.name || 'Pharmacy Billing Counter'
    };

    setInvoices((prev) => prev.map((inv) => (inv.id === invoiceId ? updatedInvoice : inv)));
    if (authToken) {
      fetch(`/api/invoices/${invoiceId}/pay`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({ updatedInvoice })
      }).catch(() => {});
    }
    setPharmacySales((prev) =>
      prev.map((sale) => (sale.invoiceId === invoiceId ? { ...sale, paymentMethod } : sale))
    );
    setAppointments((prev) =>
      prev.map((appt) =>
        appt.patientId === existing.patientId && appt.paymentStatus !== 'paid'
          ? { ...appt, paymentStatus: 'paid' }
          : appt
      )
    );

    setNotifications((prev) => [
      {
        id: `pay-${Date.now()}`,
        title: `BDT Payment Settled (${paymentMethod})`,
        message: `Invoice #${existing.invoiceNumber} (৳${existing.totalAmount.toLocaleString()}) paid for ${existing.patientName}. TrxID: ${txId}.`,
        type: 'pharmacy',
        timestamp: 'Just now',
        read: false
      },
      ...prev
    ]);

    appendAudit(
      currentUser?.name || 'Pharmacy Billing Counter',
      currentUser?.role || 'pharmacist',
      'UNIFIED_BILL_PAID',
      `${existing.invoiceNumber} (${existing.patientName})`,
      'success',
      `Collected ৳${existing.totalAmount} (Dr ৳${existing.doctorFee} + Lab ৳${existing.labFee} + Med ৳${existing.medicineFee}) via ${paymentMethod} [${txId}].`
    );

    return {
      success: true,
      message: `Payment of ৳${existing.totalAmount.toLocaleString()} settled via ${paymentMethod}!`,
      updatedInvoice
    };
  };

  const markNotificationAsRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const resetAllHospitalData = () => {
    try {
      Object.keys(localStorage).forEach((k) => {
        if (k.startsWith(STORAGE_KEY)) localStorage.removeItem(k);
      });
    } catch {
      // ignore
    }
    setDepartments(INITIAL_DEPARTMENTS);
    setDoctors(INITIAL_DOCTORS);
    setPatients(INITIAL_PATIENTS);
    setAppointments(INITIAL_APPOINTMENTS);
    setQueue(INITIAL_QUEUE);
    setMedicines(INITIAL_MEDICINES);
    setConsultations(INITIAL_CONSULTATIONS);
    setSharedReports(INITIAL_SHARED_REPORTS);
    setNotifications(INITIAL_NOTIFICATIONS);
    setInvoices(INITIAL_INVOICES);
    setPharmacySales(INITIAL_PHARMACY_SALES);
    setStaffAccounts(INITIAL_STAFF_ACCOUNTS);
    setAuditLogs(INITIAL_AUDIT_LOGS);
  };

  return (
    <HospitalContext.Provider
      value={{
        activeTab,
        setActiveTab,
        publicSection,
        setPublicSection,
        preselectedBookingDoctorId,
        setPreselectedBookingDoctorId,
        currentUser,
        authToken,
        loginStaff,
        logoutStaff,
        logoutToStaffPortal,
        departments,
        doctors,
        patients,
        appointments,
        queue,
        medicines,
        consultations,
        sharedReports,
        notifications,
        invoices,
        pharmacySales,
        staffAccounts,
        auditLogs,
        hospitalMetrics,
        submitPublicAppointment,
        decideAppointment,
        updateAppointmentStatus,
        advanceQueue,
        callQueueToken,
        registerWalkIn,
        simulateLiveEmergency,
        saveConsultation,
        updateDoctorSchedule,
        shareMedicalReport,
        acknowledgeSharedReport,
        addDoctor,
        updateDoctor,
        deleteDoctor,
        addDepartment,
        deleteDepartment,
        createStaffAccount,
        toggleStaffActive,
        reassignAppointmentByAdmin,
        addMedicine,
        restockMedicine,
        dispenseConsultation,
        recordDispenseSafetyBlock,
        createCustomUnifiedInvoice,
        payInvoice,
        markNotificationAsRead,
        resetAllHospitalData
      }}
    >
      {children}
    </HospitalContext.Provider>
  );
};

export const useHospital = () => {
  const ctx = useContext(HospitalContext);
  if (!ctx) throw new Error('useHospital must be used within a HospitalProvider');
  return ctx;
};
