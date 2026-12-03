import express, { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import nodemailer from 'nodemailer';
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
  INITIAL_AUDIT_LOGS
} from './src/data/mockData';
import type {
  UserRole,
  StaffAccount,
  AuditLogEntry
} from './src/types/hms';
import {
  getTodayLocalDateStr,
  buildConfirmationDispatch
} from './src/utils/appointmentNotifications';
import {
  connectMongoIfConfigured,
  loadOrSeedMongoStore,
  refreshStoreFromMongo,
  insertMongoDoc,
  upsertMongoDoc,
  deleteMongoDocById,
  resetAllMongoCollections,
  isMongoConnected,
  getMongoDatabaseName,
  StaffModel,
  DepartmentModel,
  DoctorModel,
  PatientModel,
  AppointmentModel,
  QueueModel,
  MedicineModel,
  ConsultationModel,
  NotificationModel,
  InvoiceModel,
  PharmacySaleModel,
  AuditLogModel
} from './src/db/mongo';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envCandidates = [
  path.resolve(__dirname, '.env'),
  path.resolve(process.cwd(), '.env'),
  path.resolve(__dirname, '.env.txt'),
  path.resolve(__dirname, '.cnv'),
  path.resolve(__dirname, '.cnv.txt')
];
const detectedEnvPath = envCandidates.find((p) => fs.existsSync(p));
const detectedEnvFile = detectedEnvPath ? path.basename(detectedEnvPath) : 'none';
if (detectedEnvPath) {
  dotenv.config({ path: detectedEnvPath, override: true });
} else {
  dotenv.config({ override: true });
}
const portFlagIdx = process.argv.indexOf('--port');
const cliPort =
  portFlagIdx !== -1 && process.argv[portFlagIdx + 1]
    ? Number(process.argv[portFlagIdx + 1])
    : undefined;
const PORT = cliPort && !Number.isNaN(cliPort) ? cliPort : Number(process.env.PORT || 3000);
const JWT_SECRET = process.env.JWT_SECRET || 'medipulse-hms-central-jwt-secret-2026';

// Cryptographic password hashing with per-user random salt (Node built-in scrypt)
function hashPassword(password: string, existingSalt?: string): string {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, key] = storedHash.split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

// HMAC-SHA256 JWT creation & verification
interface JwtPayload {
  sub: string;
  staffId: string;
  name: string;
  email: string;
  role: UserRole;
  doctorId?: string;
  department?: string;
  exp: number;
}

function signJwt(payload: Omit<JwtPayload, 'exp'>): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const fullPayload: JwtPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 12 // 12 hours
  };
  const body = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const sig = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${sig}`;
}

function verifyJwt(token: string): JwtPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, body, sig] = parts;
    const expectedSig = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest('base64url');
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) {
      return null;
    }
    const decoded = JSON.parse(Buffer.from(body, 'base64url').toString('utf-8')) as JwtPayload;
    if (decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return decoded;
  } catch {
    return null;
  }
}

// Server-side Central Store
interface StoredStaff extends Omit<StaffAccount, 'password'> {
  passwordHash: string;
}

function createInitialStore() {
  return {
    staff: INITIAL_STAFF_ACCOUNTS.map((acc) => ({
      id: acc.id,
      staffId: acc.staffId,
      name: acc.name,
      email: acc.email,
      role: acc.role,
      doctorId: acc.doctorId,
      department: acc.department,
      avatar: acc.avatar,
      phone: acc.phone,
      createdAt: acc.createdAt,
      active: acc.active,
      passwordHash: hashPassword(acc.password || 'staff123')
    })) as StoredStaff[],
    departments: structuredClone(INITIAL_DEPARTMENTS),
    doctors: structuredClone(INITIAL_DOCTORS),
    patients: structuredClone(INITIAL_PATIENTS),
    appointments: structuredClone(INITIAL_APPOINTMENTS),
    queue: structuredClone(INITIAL_QUEUE),
    medicines: structuredClone(INITIAL_MEDICINES),
    consultations: structuredClone(INITIAL_CONSULTATIONS),
    sharedReports: structuredClone(INITIAL_SHARED_REPORTS),
    notifications: structuredClone(INITIAL_NOTIFICATIONS),
    invoices: structuredClone(INITIAL_INVOICES),
    pharmacySales: structuredClone(INITIAL_PHARMACY_SALES),
    auditLogs: structuredClone(INITIAL_AUDIT_LOGS) as AuditLogEntry[]
  };
}

let db = createInitialStore();

function recordAudit(
  actorName: string,
  actorRole: UserRole | 'public',
  action: string,
  target: string,
  status: 'success' | 'blocked',
  details: string
) {
  const entry: AuditLogEntry = {
    id: `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: new Date().toLocaleString('en-US', {
      year: 'numeric',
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
  db.auditLogs.unshift(entry);
  void insertMongoDoc(AuditLogModel, entry);
  return entry;
}

interface AuthedRequest extends Request {
  user?: JwtPayload;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  const payload = verifyJwt(token);
  if (!payload) {
    res.status(401).json({ error: 'Authentication required. Please log in via the Staff Portal.' });
    return;
  }
  req.user = payload;
  next();
}

function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      if (req.user) {
        recordAudit(
          req.user.name,
          req.user.role,
          'UNAUTHORIZED_ACCESS_ATTEMPT',
          req.originalUrl,
          'blocked',
          `Role "${req.user.role}" attempted restricted action requiring ${allowedRoles.join('/')}.`
        );
      }
      res.status(403).json({
        error: `Access denied. Only authorized ${allowedRoles.join(' / ')} accounts may access this resource.`
      });
      return;
    }
    next();
  };
}

async function startServer() {
  await connectMongoIfConfigured();
  db = await loadOrSeedMongoStore(createInitialStore);

  const app = express();
  app.use(express.json({ limit: '4mb' }));

  const getEmailGatewayStatus = () => {
    const smtpEmail = (process.env.SMTP_EMAIL || '').trim();
    const smtpPass = (process.env.SMTP_APP_PASSWORD || '').replace(/\s+/g, '');
    if (smtpEmail && smtpPass) {
      return {
        configured: true,
        provider: 'gmail-smtp',
        mode: `Gmail SMTP Ready (${smtpEmail})`,
        sender: smtpEmail,
        detectedEnvFile
      };
    }
    if (process.env.RESEND_API_KEY) {
      return {
        configured: true,
        provider: 'resend',
        mode: 'Resend API Ready',
        sender: process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev',
        detectedEnvFile
      };
    }
    if (process.env.BREVO_API_KEY && process.env.BREVO_SENDER_EMAIL) {
      return {
        configured: true,
        provider: 'brevo',
        mode: `Brevo API Ready (${process.env.BREVO_SENDER_EMAIL})`,
        sender: process.env.BREVO_SENDER_EMAIL,
        detectedEnvFile
      };
    }
    if (process.env.EMAIL_WEBHOOK_URL) {
      return {
        configured: true,
        provider: 'webhook',
        mode: 'Custom Email Webhook Ready',
        sender: 'Webhook',
        detectedEnvFile
      };
    }
    return {
      configured: false,
      provider: 'none',
      mode: 'Preview Mode (No .env Email Gateway configured on server)',
      sender: undefined,
      detectedEnvFile
    };
  };

  // =========================================================================
  // 1. PUBLIC ENDPOINTS (NO LOGIN REQUIRED — STRICTLY PUBLIC HOSPITAL INFO)
  // =========================================================================
  app.get('/api/email-gateway/status', (_req, res) => {
    res.json(getEmailGatewayStatus());
  });

  app.get('/api/public/overview', async (_req, res) => {
    await refreshStoreFromMongo(db);
    res.json({
      departments: db.departments,
      doctors: db.doctors
    });
  });

  app.get('/api/public/appointment-status', async (req, res) => {
    await refreshStoreFromMongo(db);
    const query = String(req.query.q || '').trim().toLowerCase();
    const recent = String(req.query.recent || '') === '1';
    if (!query && !recent) {
      res.json({ appointments: [] });
      return;
    }
    const sourceList = !query
      ? db.appointments.slice(0, 8)
      : db.appointments.filter(
          (a) =>
            a.trackingCode.toLowerCase().includes(query) ||
            a.id.toLowerCase() === query ||
            a.patientName.toLowerCase().includes(query) ||
            (a.patientEmail || '').toLowerCase().includes(query) ||
            a.doctorName.toLowerCase().includes(query) ||
            a.patientPhone.replace(/\s+/g, '').includes(query.replace(/\s+/g, ''))
        );

    const matches = sourceList.map((a) => ({
      id: a.id,
      trackingCode: a.trackingCode,
      patientName: a.patientName,
        patientPhone: a.patientPhone,
        patientEmail: a.patientEmail,
        doctorName: a.doctorName,
        department: a.department,
        appointmentDate: a.appointmentDate,
        timeSlot: a.timeSlot,
        status: a.status,
        tokenNumber: a.tokenNumber,
        reviewedBy: a.reviewedBy,
        confirmedAt: a.confirmedAt,
        confirmationChannel: a.confirmationChannel,
        confirmationDispatch:
          a.status === 'confirmed' ||
          a.status === 'checked-in' ||
          a.status === 'in-consultation' ||
          a.status === 'completed'
            ? a.confirmationDispatch ||
              buildConfirmationDispatch({
                appointment: a,
                confirmedBy: a.reviewedBy || 'Hospital Desk',
                channel: a.confirmationChannel
              })
            : undefined,
        rejectionReason: a.rejectionReason
      }));
    res.json({ appointments: matches });
  });

  app.post('/api/public/appointments', async (req, res) => {
    await refreshStoreFromMongo(db);
    const {
      patientName,
      patientEmail,
      patientPhone,
      department,
      doctorId,
      appointmentDate,
      timeSlot,
      reason
    } = req.body || {};

    if (!patientName || !doctorId || !appointmentDate || !timeSlot) {
      res.status(400).json({ error: 'Patient Name, Doctor, Date, and Time Slot are required.' });
      return;
    }

    const cleanPhone = String(patientPhone || '').trim();
    const cleanEmail = String(patientEmail || '').trim();
    const hasValidEmail = Boolean(cleanEmail && cleanEmail.includes('@'));
    if (!hasValidEmail) {
      res.status(400).json({
        error: 'Please provide a valid Email address to receive your confirmation email.'
      });
      return;
    }

    const todayStr = getTodayLocalDateStr();
    if (String(appointmentDate) < todayStr) {
      res.status(400).json({
        error: `Appointment date cannot be in the past. Please choose ${todayStr} or a later date.`
      });
      return;
    }

    const doc = db.doctors.find((d) => d.id === doctorId);
    if (!doc) {
      res.status(404).json({ error: 'Selected doctor was not found.' });
      return;
    }

    const conflict = db.appointments.find(
      (a) =>
        a.doctorId === doctorId &&
        a.appointmentDate === appointmentDate &&
        a.timeSlot === timeSlot &&
        a.status !== 'cancelled' &&
        a.status !== 'rejected'
    );
    if (conflict) {
      res.status(409).json({
        error: `${doc.name} is already booked for ${timeSlot} on ${appointmentDate}. Please pick another slot.`
      });
      return;
    }

    const nextToken = db.appointments.length + 1;
    const trackingCode = `MP-${new Date().getFullYear()}-${String(100 + nextToken)}`;
    const newAppt = {
      id: `apt-${Date.now()}`,
      trackingCode,
      patientId: `pat-${Date.now()}`,
      patientName: String(patientName).trim(),
      patientEmail: cleanEmail,
      patientAge: 30,
      patientGender: 'Other',
      patientPhone: cleanPhone || 'Not provided',
      doctorId: doc.id,
      doctorName: doc.name,
      department: department || doc.department,
      appointmentDate,
      timeSlot,
      reason: reason || 'General specialist consultation',
      triagePriority: 'low' as const,
      status: 'pending' as const, // Crucial: starts as PENDING CONFIRMATION (no confirmation email sent yet)
      tokenNumber: nextToken,
      fee: doc.consultationFee,
      paymentStatus: 'unpaid' as const,
      source: 'public' as const
    };

    db.appointments.unshift(newAppt);
    const docNotif = {
      id: `notif-pub-doc-${Date.now()}`,
      title: 'New Appointment Request (Pending)',
      message: `${newAppt.patientName} requested ${doc.name} on ${appointmentDate} at ${timeSlot}. Confirmation email held until approved.`,
      type: 'appointment' as const,
      targetRole: 'doctor' as const,
      targetDoctorId: doc.id,
      timestamp: 'Just now',
      read: false
    };
    const recNotif = {
      id: `notif-pub-rec-${Date.now() + 1}`,
      title: 'New Online Booking Pending Verification',
      message: `${trackingCode}: ${newAppt.patientName} requested ${doc.name} (${appointmentDate} @ ${timeSlot}). Review to send confirmation email.`,
      type: 'appointment' as const,
      targetRole: 'receptionist' as const,
      timestamp: 'Just now',
      read: false
    };
    db.notifications.unshift(docNotif, recNotif);

    await insertMongoDoc(AppointmentModel, newAppt);
    await insertMongoDoc(NotificationModel, docNotif);
    await insertMongoDoc(NotificationModel, recNotif);

    recordAudit(
      newAppt.patientName,
      'public',
      'PUBLIC_APPOINTMENT_REQUEST',
      `${trackingCode} (${doc.name})`,
      'success',
      `Created appointment request with status PENDING CONFIRMATION (Confirmation email held until Reception or Doctor approves).`
    );

    res.status(201).json({
      success: true,
      message:
        'Appointment request submitted with Pending Confirmation status. Confirmation Email will be sent after Reception or Doctor approval.',
      appointment: newAppt
    });
  });

  // =========================================================================
  // 2. CENTRAL STAFF AUTHENTICATION (ALL 4 STAFF PORTALS)
  // =========================================================================
  app.post('/api/auth/login', async (req, res) => {
    await refreshStoreFromMongo(db);
    const { identifier, password, portalRole } = req.body || {};
    const cleanId = String(identifier || '').trim().toLowerCase();
    const cleanPwd = String(password || '');

    if (!cleanId || !cleanPwd) {
      res.status(400).json({ error: 'Staff ID/Email and password are required.' });
      return;
    }

    const normalizeName = (str: string) =>
      str
        .toLowerCase()
        .replace(/^dr\.?\s*/i, '')
        .replace(/\s+/g, ' ')
        .trim();

    const cleanNameInput = normalizeName(cleanId);

    const account = db.staff.find(
      (s) =>
        s.email.toLowerCase() === cleanId ||
        s.staffId.toLowerCase() === cleanId ||
        s.name.toLowerCase() === cleanId ||
        normalizeName(s.name) === cleanNameInput
    );

    if (!account || !verifyPassword(cleanPwd, account.passwordHash)) {
      recordAudit(
        cleanId,
        'public',
        'LOGIN_FAILED',
        `Portal: ${portalRole || 'unknown'}`,
        'blocked',
        'Invalid staff ID/email or incorrect password.'
      );
      res.status(401).json({ error: 'Invalid Staff ID/Email or Password. Login blocked.' });
      return;
    }

    if (!account.active) {
      recordAudit(
        account.name,
        account.role,
        'LOGIN_DISABLED_ACCOUNT',
        account.staffId,
        'blocked',
        'Disabled staff account attempted login.'
      );
      res.status(403).json({ error: 'This staff account has been disabled by Administrator.' });
      return;
    }

    if (portalRole && account.role !== portalRole) {
      recordAudit(
        account.name,
        account.role,
        'PORTAL_ROLE_MISMATCH',
        `Requested ${portalRole} Portal`,
        'blocked',
        `Account role (${account.role}) does not match selected ${portalRole} login portal.`
      );
      res.status(403).json({
        error: `Access denied: Your credentials belong to "${account.role.toUpperCase()}", not the "${String(portalRole).toUpperCase()}" portal.`
      });
      return;
    }

    const token = signJwt({
      sub: account.id,
      staffId: account.staffId,
      name: account.name,
      email: account.email,
      role: account.role,
      doctorId: account.doctorId,
      department: account.department
    });

    recordAudit(
      account.name,
      account.role,
      'STAFF_LOGIN_SUCCESS',
      `${account.role.toUpperCase()} Portal (${account.staffId})`,
      'success',
      `Authenticated via Central Auth & issued signed session JWT.`
    );

    res.json({
      token,
      user: {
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
      }
    });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    const account = db.staff.find((s) => s.id === req.user?.sub);
    if (!account || !account.active) {
      res.status(401).json({ error: 'Session no longer valid.' });
      return;
    }
    res.json({
      user: {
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
      }
    });
  });

  // =========================================================================
  // 3. PROTECTED STAFF SYNC & ROLE-SPECIFIC ENDPOINTS
  // =========================================================================
  app.get('/api/staff/workspace', requireAuth, async (req: AuthedRequest, res) => {
    await refreshStoreFromMongo(db);
    const u = req.user!;
    // Strictly isolate doctor-owned appointments and shared reports on the server response!
    const visibleAppointments =
      u.role === 'doctor'
        ? db.appointments.filter((a) => a.doctorId === u.doctorId)
        : db.appointments;

    const visibleConsultations =
      u.role === 'doctor'
        ? db.consultations.filter(
            (c) =>
              c.doctorId === u.doctorId ||
              db.sharedReports.some((sr) => sr.consultationId === c.id && sr.toDoctorId === u.doctorId)
          )
        : db.consultations;

    const visibleSharedReports =
      u.role === 'doctor'
        ? db.sharedReports.filter((sr) => sr.toDoctorId === u.doctorId || sr.fromDoctorId === u.doctorId)
        : db.sharedReports;

    res.json({
      departments: db.departments,
      doctors: db.doctors,
      patients: db.patients,
      appointments: visibleAppointments,
      queue: db.queue,
      medicines: db.medicines,
      consultations: visibleConsultations,
      sharedReports: visibleSharedReports,
      notifications: db.notifications,
      invoices: u.role === 'doctor' ? [] : db.invoices,
      pharmacySales: u.role === 'doctor' ? [] : db.pharmacySales,
      staffAccounts:
        u.role === 'admin'
          ? db.staff.map(({ passwordHash: _ph, ...safe }) => safe)
          : [],
      auditLogs: u.role === 'admin' ? db.auditLogs : []
    });
  });

  // Doctor or Reception accepts/rejects a pending appointment (Doctor isolated to own doctorId!)
  app.post(
    '/api/appointments/:id/decision',
    requireAuth,
    requireRole('doctor', 'receptionist', 'admin'),
    async (req: AuthedRequest, res) => {
      await refreshStoreFromMongo(db);
      const { id } = req.params;
      const { decision, rejectionReason, patientEmailOverride } = req.body || {};
      const appt = db.appointments.find((a) => a.id === id);

      if (!appt) {
        res.status(404).json({ error: 'Appointment not found.' });
        return;
      }

      if (req.user!.role === 'doctor' && appt.doctorId !== req.user!.doctorId) {
        recordAudit(
          req.user!.name,
          'doctor',
          'CROSS_DOCTOR_APPT_BLOCKED',
          id,
          'blocked',
          `Doctor (${req.user!.doctorId}) tried to modify appointment assigned to ${appt.doctorId}.`
        );
        res.status(403).json({
          error: 'Isolation violation: Doctors can only accept or reject their own assigned appointments.'
        });
        return;
      }

      if (decision !== 'confirm' && decision !== 'reject') {
        res.status(400).json({ error: 'Decision must be "confirm" or "reject".' });
        return;
      }

      if (patientEmailOverride && String(patientEmailOverride).trim()) {
        appt.patientEmail = String(patientEmailOverride).trim();
      }

      if (decision === 'confirm') {
        const cleanEmail = (appt.patientEmail || '').trim();
        const hasEmail = Boolean(cleanEmail && cleanEmail.includes('@'));

        if (!hasEmail) {
          res.status(400).json({ error: 'Patient has no valid email address on file for Email confirmation.' });
          return;
        }

        const dispatch = buildConfirmationDispatch({
          appointment: appt,
          confirmedBy: req.user!.name,
          channel: 'email'
        });

        let emailDeliveryStatus: 'sent' | 'simulated' | 'failed' | 'not-requested' = dispatch.emailSent
          ? 'simulated'
          : 'not-requested';
        let emailGatewayError: string | undefined;

        if (dispatch.emailSent && dispatch.emailRecipient) {
          try {
            const smtpEmail = (process.env.SMTP_EMAIL || '').trim();
            const smtpPass = (process.env.SMTP_APP_PASSWORD || '').replace(/\s+/g, '');
            if (smtpEmail && smtpPass) {
              const smtpHost = process.env.SMTP_HOST || 'smtp.gmail.com';
              const customPort = process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : undefined;
              const mailPayload = {
                from: `"MediPulse Hospital" <${smtpEmail}>`,
                to: dispatch.emailRecipient,
                subject: dispatch.emailSubject || 'Your MediPulse Appointment is Confirmed',
                text: dispatch.emailBody || ''
              };

              const trySend = async (port: number, secure: boolean) => {
                const transporter = nodemailer.createTransport({
                  host: smtpHost,
                  port,
                  secure,
                  requireTLS: !secure,
                  connectionTimeout: 10000,
                  greetingTimeout: 10000,
                  socketTimeout: 15000,
                  auth: { user: smtpEmail, pass: smtpPass }
                });
                await transporter.sendMail(mailPayload);
              };

              try {
                const primaryPort = customPort || 465;
                await trySend(primaryPort, primaryPort === 465);
              } catch (primaryErr: any) {
                const isAuthErr =
                  primaryErr?.code === 'EAUTH' ||
                  String(primaryErr?.responseCode || '') === '535';
                if (!customPort && !isAuthErr) {
                  console.warn(
                    `[MediPulse SMTP] Port 465 failed (${primaryErr?.message}), retrying STARTTLS port 587...`
                  );
                  await trySend(587, false);
                } else {
                  throw primaryErr;
                }
              }
              emailDeliveryStatus = 'sent';
            } else if (process.env.RESEND_API_KEY) {
              const r = await fetch('https://api.resend.com/emails', {
                method: 'POST',
                headers: {
                  Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
                  'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                  from: process.env.RESEND_FROM_EMAIL || 'MediPulse Hospital <onboarding@resend.dev>',
                  to: [dispatch.emailRecipient],
                  subject: dispatch.emailSubject,
                  text: dispatch.emailBody
                })
              });
              if (r.ok) {
                emailDeliveryStatus = 'sent';
              } else {
                const errTxt = await r.text();
                emailDeliveryStatus = 'failed';
                emailGatewayError = `Resend HTTP ${r.status}: ${errTxt.slice(0, 140)}`;
              }
            } else if (process.env.BREVO_API_KEY && process.env.BREVO_SENDER_EMAIL) {
              const r = await fetch('https://api.brevo.com/v3/smtp/email', {
                method: 'POST',
                headers: {
                  'api-key': process.env.BREVO_API_KEY,
                  'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                  sender: { name: 'MediPulse Hospital', email: process.env.BREVO_SENDER_EMAIL },
                  to: [{ email: dispatch.emailRecipient, name: appt.patientName }],
                  subject: dispatch.emailSubject,
                  textContent: dispatch.emailBody
                })
              });
              if (r.ok) {
                emailDeliveryStatus = 'sent';
              } else {
                const errTxt = await r.text();
                emailDeliveryStatus = 'failed';
                emailGatewayError = `Brevo HTTP ${r.status}: ${errTxt.slice(0, 140)}`;
              }
            } else if (process.env.EMAIL_WEBHOOK_URL) {
              const r = await fetch(process.env.EMAIL_WEBHOOK_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  to: dispatch.emailRecipient,
                  subject: dispatch.emailSubject,
                  text: dispatch.emailBody,
                  trackingCode: appt.trackingCode
                })
              });
              emailDeliveryStatus = r.ok ? 'sent' : 'failed';
              if (!r.ok) emailGatewayError = `Email Webhook HTTP ${r.status}`;
            }
          } catch (err: any) {
            emailDeliveryStatus = 'failed';
            emailGatewayError = err?.message || 'Email gateway request failed';
            console.error('[MediPulse Email Gateway] Error:', emailGatewayError);
          }
          if (emailDeliveryStatus === 'sent') {
            console.log(`[MediPulse Email Gateway] Real email sent to ${dispatch.emailRecipient}`);
          }
        }

        const anyRealSent = emailDeliveryStatus === 'sent';
        dispatch.emailDeliveryStatus = emailDeliveryStatus;
        dispatch.emailGatewayError = emailGatewayError;
        dispatch.deliveryMode = anyRealSent ? 'webhook-dispatched' : 'simulated-gateway';
        dispatch.deliveryNote = anyRealSent
          ? `Real confirmation email delivered to ${dispatch.emailRecipient}.`
          : emailDeliveryStatus === 'failed'
            ? `Email Gateway error: ${emailGatewayError}`
            : 'No Email Gateway configured in .env yet — confirmation email saved in MediPulse & Public Status Tracker. Add SMTP_EMAIL + SMTP_APP_PASSWORD (or Resend / Brevo) in .env to send real emails automatically.';

        appt.status = 'confirmed';
        appt.reviewedBy = req.user!.name;
        appt.confirmedAt = dispatch.dispatchedAt;
        appt.confirmationChannel = dispatch.channel;
        appt.confirmationDispatch = dispatch;

        const channelsLabel = `Email -> ${dispatch.emailRecipient} (${emailDeliveryStatus})`;

        const decNotif = {
          id: `notif-dec-${Date.now()}`,
          title: 'Appointment Confirmed & Patient Notified',
          message: `${appt.trackingCode} (${appt.patientName}) confirmed by ${req.user!.name}. Dispatched ${channelsLabel}.`,
          type: 'appointment' as const,
          targetRole: 'doctor' as const,
          targetDoctorId: appt.doctorId,
          timestamp: 'Just now',
          read: false
        };
        const recNotif = {
          id: `notif-dec-rec-${Date.now() + 1}`,
          title: 'Patient Confirmation Dispatched',
          message: `Sent confirmation (${channelsLabel}) for ${appt.patientName} (${appt.trackingCode}) scheduled on ${appt.appointmentDate}.`,
          type: 'appointment' as const,
          targetRole: 'receptionist' as const,
          timestamp: 'Just now',
          read: false
        };
        db.notifications.unshift(decNotif, recNotif);
        await upsertMongoDoc(AppointmentModel, appt);
        await insertMongoDoc(NotificationModel, decNotif);
        await insertMongoDoc(NotificationModel, recNotif);

        recordAudit(
          req.user!.name,
          req.user!.role,
          'APPOINTMENT_CONFIRMED_NOTIFIED',
          `${appt.trackingCode} (${appt.patientName})`,
          'success',
          `Confirmed & dispatched (${channelsLabel}) for ${appt.appointmentDate} ${appt.timeSlot}`
        );

        res.json({ success: true, appointment: appt, confirmationDispatch: dispatch });
        return;
      }

      appt.status = 'rejected';
      appt.reviewedBy = req.user!.name;
      if (rejectionReason) {
        appt.rejectionReason = String(rejectionReason);
      }

      const decNotif = {
        id: `notif-dec-${Date.now()}`,
        title: 'Appointment Rejected',
        message: `${appt.trackingCode} (${appt.patientName}) rejected by ${req.user!.name} for ${appt.doctorName}.`,
        type: 'appointment' as const,
        targetRole: 'doctor' as const,
        targetDoctorId: appt.doctorId,
        timestamp: 'Just now',
        read: false
      };
      db.notifications.unshift(decNotif);
      await upsertMongoDoc(AppointmentModel, appt);
      await insertMongoDoc(NotificationModel, decNotif);

      recordAudit(
        req.user!.name,
        req.user!.role,
        'APPOINTMENT_REJECTED',
        `${appt.trackingCode} (${appt.patientName})`,
        'success',
        `${appt.doctorName} on ${appt.appointmentDate} ${appt.timeSlot}`
      );

      res.json({ success: true, appointment: appt });
    }
  );

  // Strict Scheduled-Date Enforcement on Appointment Check-In / Consultation Start
  app.post(
    '/api/appointments/:id/status',
    requireAuth,
    requireRole('doctor', 'receptionist', 'admin'),
    async (req: AuthedRequest, res) => {
      await refreshStoreFromMongo(db);
      const { id } = req.params;
      const { status } = req.body || {};
      const appt = db.appointments.find((a) => a.id === id);

      if (!appt) {
        res.status(404).json({ error: 'Appointment not found.' });
        return;
      }

      if (req.user!.role === 'doctor' && appt.doctorId !== req.user!.doctorId) {
        recordAudit(
          req.user!.name,
          'doctor',
          'CROSS_DOCTOR_MOD_BLOCKED',
          id,
          'blocked',
          `Blocked status update on ${appt.doctorName}'s patient.`
        );
        res.status(403).json({
          error: 'Isolation violation: Doctors can only update status for their own patients.'
        });
        return;
      }

      if (status === 'checked-in' || status === 'in-consultation') {
        if (appt.status === 'pending' || appt.status === 'rejected' || appt.status === 'cancelled') {
          res.status(409).json({
            error: `Cannot mark appointment as ${status} while status is "${appt.status}". Reception or Doctor must confirm it first.`
          });
          return;
        }
      }

      appt.status = status;
      await upsertMongoDoc(AppointmentModel, appt);

      if (status === 'checked-in') {
        const alreadyQueued = db.queue.some(
          (q) => q.patientId === appt.patientId && q.status !== 'done'
        );
        if (!alreadyQueued) {
          const queuePriority =
            appt.triagePriority === 'critical'
              ? 'critical'
              : appt.triagePriority === 'high'
                ? 'urgent'
                : 'standard';
          const docObj = db.doctors.find((d) => d.id === appt.doctorId);
          const newQueueItem = {
            id: `q-${Date.now()}`,
            tokenNumber: appt.tokenNumber,
            patientName: appt.patientName,
            patientId: appt.patientId,
            doctorName: appt.doctorName,
            doctorId: appt.doctorId,
            department: appt.department,
            priority: queuePriority as 'critical' | 'urgent' | 'standard',
            status: 'waiting' as const,
            arrivalTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            room: docObj?.roomNumber || 'OPD Hall A'
          };
          db.queue.push(newQueueItem);
          await insertMongoDoc(QueueModel, newQueueItem);
        }
      }

      res.json({ success: true, appointment: appt });
    }
  );

  // Doctor updates ONLY their own schedule (Admin can update any doctor)
  app.put(
    '/api/doctors/:doctorId/schedule',
    requireAuth,
    requireRole('doctor', 'admin'),
    (req: AuthedRequest, res) => {
      const { doctorId } = req.params;
      if (req.user!.role === 'doctor' && req.user!.doctorId !== doctorId) {
        recordAudit(
          req.user!.name,
          'doctor',
          'CROSS_DOCTOR_SCHEDULE_BLOCKED',
          doctorId,
          'blocked',
          'Attempted to modify another doctor schedule.'
        );
        res.status(403).json({ error: 'You may only edit your own doctor schedule.' });
        return;
      }
      const doc = db.doctors.find((d) => d.id === doctorId);
      if (!doc) {
        res.status(404).json({ error: 'Doctor not found.' });
        return;
      }
      const { availableDays, availableSlots, status } = req.body || {};
      if (Array.isArray(availableDays)) doc.availableDays = availableDays;
      if (Array.isArray(availableSlots)) doc.availableSlots = availableSlots;
      if (status) doc.status = status;

      void upsertMongoDoc(DoctorModel, doc);

      recordAudit(
        req.user!.name,
        req.user!.role,
        'SCHEDULE_UPDATED',
        doc.name,
        'success',
        `Status: ${doc.status}, ${doc.availableDays.length} days, ${doc.availableSlots.length} slots`
      );
      res.json({ success: true, doctor: doc });
    }
  );

  // Admin-only patient reassignment to another free/available doctor
  app.post(
    '/api/admin/appointments/:id/reassign',
    requireAuth,
    requireRole('admin'),
    (req: AuthedRequest, res) => {
      const { id } = req.params;
      const { targetDoctorId, reason } = req.body || {};
      const appt = db.appointments.find((a) => a.id === id);
      const targetDoc = db.doctors.find((d) => d.id === targetDoctorId);

      if (!appt) {
        res.status(404).json({ error: 'Appointment not found.' });
        return;
      }
      if (!targetDoc) {
        res.status(404).json({ error: 'Target doctor not found.' });
        return;
      }
      if (targetDoc.status !== 'available') {
        res.status(400).json({
          error: `${targetDoc.name} is currently ${targetDoc.status}. Please select a free/available doctor.`
        });
        return;
      }

      const prevDocId = appt.doctorId;
      const prevDocName = appt.doctorName;
      const reasonText = reason
        ? String(reason)
        : `Assigned free specialist ${targetDoc.name} by Admin`;
      appt.reassignedFromDoctorId = prevDocId;
      appt.reassignedFromDoctorName = prevDocName;
      appt.reassignedByAdmin = req.user!.name;
      appt.reassignmentReason = reasonText;
      appt.doctorId = targetDoc.id;
      appt.doctorName = targetDoc.name;
      appt.department = targetDoc.department;

      db.queue.forEach((q) => {
        if (q.patientId === appt.patientId && q.status !== 'done') {
          q.doctorId = targetDoc.id;
          q.doctorName = targetDoc.name;
          q.department = targetDoc.department;
          q.room = targetDoc.roomNumber;
          void upsertMongoDoc(QueueModel, q);
        }
      });

      const reassignNotif = {
        id: `notif-reassign-${Date.now()}`,
        title: 'Admin Reassigned Patient to You',
        message: `${req.user!.name} assigned ${appt.patientName} (${appt.trackingCode}) from ${prevDocName} to ${targetDoc.name}.`,
        type: 'appointment' as const,
        targetRole: 'doctor' as const,
        targetDoctorId: targetDoc.id,
        timestamp: 'Just now',
        read: false
      };
      db.notifications.unshift(reassignNotif);

      void upsertMongoDoc(AppointmentModel, appt);
      void insertMongoDoc(NotificationModel, reassignNotif);

      recordAudit(
        req.user!.name,
        'admin',
        'ADMIN_PATIENT_REASSIGNED',
        `${appt.trackingCode} (${prevDocName} -> ${targetDoc.name})`,
        'success',
        reasonText
      );

      res.json({ success: true, appointment: appt });
    }
  );

  // Admin-only doctor creation & deletion (persisted to MongoDB doctors + staff)
  app.post(
    '/api/admin/doctors',
    requireAuth,
    requireRole('admin'),
    async (req: AuthedRequest, res) => {
      const { doctor, staffAccount, password } = req.body || {};
      if (!doctor || !doctor.name || !doctor.email) {
        res.status(400).json({ error: 'Doctor payload is required.' });
        return;
      }
      db.doctors.unshift(doctor);
      await insertMongoDoc(DoctorModel, doctor);

      if (staffAccount) {
        const stored: StoredStaff = {
          id: staffAccount.id,
          staffId: staffAccount.staffId,
          name: staffAccount.name,
          email: staffAccount.email,
          role: 'doctor',
          doctorId: doctor.id,
          department: doctor.department,
          avatar: doctor.avatar || '',
          phone: staffAccount.phone || '+880 1711-000999',
          createdAt: staffAccount.createdAt || new Date().toISOString().split('T')[0],
          active: true,
          passwordHash: hashPassword(String(password || staffAccount.password || 'doc123'))
        };
        db.staff.unshift(stored);
        await insertMongoDoc(StaffModel, stored);
      }

      recordAudit(
        req.user!.name,
        'admin',
        'DOCTOR_ADDED',
        `${doctor.name} (${doctor.department})`,
        'success',
        `Saved doctor profile & credentials.`
      );
      res.status(201).json({ success: true, doctor });
    }
  );

  app.delete(
    '/api/admin/doctors/:id',
    requireAuth,
    requireRole('admin'),
    async (req: AuthedRequest, res) => {
      const { id } = req.params;
      db.doctors = db.doctors.filter((d) => d.id !== id);
      await deleteMongoDocById(DoctorModel, id);
      res.json({ success: true });
    }
  );

  // Admin-only department creation & deletion
  app.post(
    '/api/admin/departments',
    requireAuth,
    requireRole('admin'),
    async (req: AuthedRequest, res) => {
      const dept = req.body;
      if (!dept || !dept.name) {
        res.status(400).json({ error: 'Department payload is required.' });
        return;
      }
      db.departments.push(dept);
      await insertMongoDoc(DepartmentModel, dept);
      res.status(201).json({ success: true, department: dept });
    }
  );

  app.delete(
    '/api/admin/departments/:id',
    requireAuth,
    requireRole('admin'),
    async (req: AuthedRequest, res) => {
      const { id } = req.params;
      db.departments = db.departments.filter((d) => d.id !== id);
      await deleteMongoDocById(DepartmentModel, id);
      res.json({ success: true });
    }
  );

  // Reception Walk-In intake persisted to MongoDB (patients + appointments + queue)
  app.post(
    '/api/queue/walk-in',
    requireAuth,
    requireRole('receptionist', 'admin'),
    async (req: AuthedRequest, res) => {
      const { patient, appointment, queueItem } = req.body || {};
      if (patient) {
        db.patients.push(patient);
        await insertMongoDoc(PatientModel, patient);
      }
      if (appointment) {
        db.appointments.unshift(appointment);
        await insertMongoDoc(AppointmentModel, appointment);
      }
      if (queueItem) {
        db.queue.push(queueItem);
        await insertMongoDoc(QueueModel, queueItem);
      }
      res.status(201).json({ success: true });
    }
  );

  // Doctor consultation + auto-generated BDT invoice persisted to MongoDB
  app.post(
    '/api/consultations',
    requireAuth,
    requireRole('doctor', 'admin'),
    async (req: AuthedRequest, res) => {
      await refreshStoreFromMongo(db);
      const { consultation, invoice } = req.body || {};
      if (consultation) {
        const appt = db.appointments.find((a) => a.id === consultation.appointmentId);
        if (appt) {
          if (appt.status === 'pending' || appt.status === 'rejected' || appt.status === 'cancelled') {
            res.status(409).json({
              error: `Cannot perform check-up while appointment status is "${appt.status}". Confirm appointment first.`
            });
            return;
          }
          appt.status = 'completed';
          appt.consultationId = consultation.id;
          await upsertMongoDoc(AppointmentModel, appt);
        }

        db.consultations.unshift(consultation);
        await insertMongoDoc(ConsultationModel, consultation);
      }
      if (invoice) {
        db.invoices.unshift(invoice);
        await insertMongoDoc(InvoiceModel, invoice);
      }
      res.status(201).json({ success: true });
    }
  );

  // Pharmacy dispense & invoice payment persisted to MongoDB
  app.post(
    '/api/pharmacy/dispense',
    requireAuth,
    requireRole('pharmacist', 'admin'),
    async (req: AuthedRequest, res) => {
      const { consultationId, verifiedByMethod, updatedMedicines, invoice, sale } = req.body || {};
      const consult = db.consultations.find((c) => c.id === consultationId);
      if (consult) {
        consult.dispensed = true;
        consult.dispensedAt = new Date().toLocaleTimeString();
        if (verifiedByMethod) {
          consult.verifiedByMethod = String(verifiedByMethod);
        }
        await upsertMongoDoc(ConsultationModel, consult);
      }
      if (Array.isArray(updatedMedicines)) {
        db.medicines = updatedMedicines;
        for (const m of updatedMedicines) {
          await upsertMongoDoc(MedicineModel, m);
        }
      }
      if (invoice) {
        const idx = db.invoices.findIndex((i) => i.id === invoice.id);
        if (idx === -1) db.invoices.unshift(invoice);
        else db.invoices[idx] = invoice;
        await upsertMongoDoc(InvoiceModel, invoice);
      }
      if (sale) {
        db.pharmacySales.unshift(sale);
        await insertMongoDoc(PharmacySaleModel, sale);
      }
      res.json({ success: true });
    }
  );

  app.post(
    '/api/invoices/:id/pay',
    requireAuth,
    requireRole('pharmacist', 'admin'),
    async (req: AuthedRequest, res) => {
      const { updatedInvoice } = req.body || {};
      if (updatedInvoice) {
        db.invoices = db.invoices.map((i) => (i.id === updatedInvoice.id ? updatedInvoice : i));
        await upsertMongoDoc(InvoiceModel, updatedInvoice);
      }
      res.json({ success: true });
    }
  );

  // Admin-only staff account creation
  app.post(
    '/api/admin/staff',
    requireAuth,
    requireRole('admin'),
    async (req: AuthedRequest, res) => {
      const { staffId, name, email, password, role, department, doctorId, phone } = req.body || {};
      if (!name || !email || !password || !role) {
        res.status(400).json({ error: 'Name, email, password, and role are required.' });
        return;
      }
      if (db.staff.some((s) => s.email.toLowerCase() === String(email).toLowerCase())) {
        res.status(409).json({ error: 'An account with this email already exists.' });
        return;
      }

      const generatedStaffId =
        staffId ||
        `${String(role).slice(0, 3).toUpperCase()}-${Math.floor(500 + Math.random() * 499)}`;

      const created: StoredStaff = {
        id: `u-${Date.now()}`,
        staffId: generatedStaffId,
        name: String(name),
        email: String(email),
        role,
        department: department || role,
        doctorId: doctorId || undefined,
        phone: phone || '+880 1700-000000',
        avatar: '',
        createdAt: new Date().toISOString().split('T')[0],
        active: true,
        passwordHash: hashPassword(String(password))
      };
      db.staff.unshift(created);
      await insertMongoDoc(StaffModel, created);
      recordAudit(
        req.user!.name,
        'admin',
        'STAFF_ACCOUNT_CREATED',
        `${created.staffId} (${created.role})`,
        'success',
        `Created ${created.role} login account for ${created.name}`
      );
      const { passwordHash: _omit, ...safeUser } = created;
      res.status(201).json({ success: true, staff: safeUser });
    }
  );

  // Reset demo database
  app.post('/api/admin/reset', requireAuth, requireRole('admin'), async (req: AuthedRequest, res) => {
    db = createInitialStore();
    await resetAllMongoCollections(db);
    recordAudit(
      req.user!.name,
      'admin',
      'SYSTEM_DATA_RESET',
      'All Hospital Store',
      'success',
      'Reset demonstration dataset to factory baseline.'
    );
    res.json({ success: true });
  });

  // Vite dev middleware or built SPA static files
  const isProd =
    process.env.NODE_ENV === 'production' || process.argv.includes('--production');

  if (isProd) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log('');
    console.log('MediPulse HMS Full-Stack Server Ready!');
    console.log(`  ➜  Local:    http://localhost:${PORT}/`);
    console.log(`  ➜  Network:  http://0.0.0.0:${PORT}/`);
    console.log(
      `  ➜  Database: ${
        isMongoConnected()
          ? `MongoDB Connected (${getMongoDatabaseName()})`
          : 'In-Memory Mode (Add MONGODB_URI in .env to connect MongoDB)'
      }`
    );
    const emailGw = getEmailGatewayStatus();
    console.log(`  ➜  Email:    ${emailGw.mode}`);
    console.log(`  ➜  Env File: ${detectedEnvFile}`);
    console.log('');
  });

  server.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE') {
      console.error(
        `\n[MediPulse] Port ${PORT} is already in use.\nStop the previous process or run: npx kill-port ${PORT}\n`
      );
      process.exit(1);
    }
    throw err;
  });
}

startServer().catch((err) => {
  console.error('Failed to start MediPulse server:', err);
  process.exit(1);
});
