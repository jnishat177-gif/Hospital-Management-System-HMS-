import mongoose, { Model, Schema } from 'mongoose';
import type {
  Appointment,
  AuditLogEntry,
  ConsultationRecord,
  DepartmentInfo,
  Doctor,
  Invoice,
  MedicineItem,
  Notification,
  Patient,
  PharmacySale,
  SharedMedicalReport,
  StaffAccount,
  TriageQueueItem,
  UserRole
} from '../types/hms';

export interface StoredStaffRecord extends Omit<StaffAccount, 'password'> {
  passwordHash: string;
}

export interface HospitalStoreShape {
  staff: StoredStaffRecord[];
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
  auditLogs: AuditLogEntry[];
}

function makeFlexibleSchema(collectionName: string) {
  return new Schema(
    {
      id: { type: String, index: true }
    },
    {
      strict: false,
      versionKey: false,
      timestamps: true,
      collection: collectionName
    }
  );
}

function getOrCreateModel(name: string, collectionName: string): Model<any> {
  return mongoose.models[name] || mongoose.model(name, makeFlexibleSchema(collectionName));
}

export const StaffModel = getOrCreateModel('Staff', 'staff');
export const DepartmentModel = getOrCreateModel('Department', 'departments');
export const DoctorModel = getOrCreateModel('Doctor', 'doctors');
export const PatientModel = getOrCreateModel('Patient', 'patients');
export const AppointmentModel = getOrCreateModel('Appointment', 'appointments');
export const QueueModel = getOrCreateModel('QueueItem', 'queue');
export const MedicineModel = getOrCreateModel('Medicine', 'medicines');
export const ConsultationModel = getOrCreateModel('Consultation', 'consultations');
export const SharedReportModel = getOrCreateModel('SharedReport', 'shared_reports');
export const NotificationModel = getOrCreateModel('Notification', 'notifications');
export const InvoiceModel = getOrCreateModel('Invoice', 'invoices');
export const PharmacySaleModel = getOrCreateModel('PharmacySale', 'pharmacy_sales');
export const AuditLogModel = getOrCreateModel('AuditLog', 'audit_logs');

let mongoConnected = false;

export function isMongoConnected(): boolean {
  return mongoConnected && mongoose.connection.readyState === 1;
}

export function getMongoDatabaseName(): string {
  return mongoose.connection?.name || 'medipulse_hms';
}

export function sanitizeMongoUri(rawInput?: string): string | null {
  if (!rawInput) return null;
  let cleaned = rawInput.trim();

  // Repeatedly strip wrapping quotes/backticks if pasted with quotes into .env or Secrets
  while (
    (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
    (cleaned.startsWith("'") && cleaned.endsWith("'")) ||
    (cleaned.startsWith('`') && cleaned.endsWith('`'))
  ) {
    cleaned = cleaned.slice(1, -1).trim();
  }

  // Handle accidental full line paste like: MONGODB_URI=mongodb+srv://...
  if (/^MONGODB_URI\s*=/i.test(cleaned)) {
    cleaned = cleaned.replace(/^MONGODB_URI\s*=\s*/i, '').trim();
    while (
      (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
      (cleaned.startsWith("'") && cleaned.endsWith("'"))
    ) {
      cleaned = cleaned.slice(1, -1).trim();
    }
  }

  // Extract embedded mongodb:// or mongodb+srv:// URL if wrapped in shell/text snippet
  const embeddedMatch = cleaned.match(/mongodb(?:\+srv)?:\/\/[^\s"'`<>]+/i);
  if (embeddedMatch) {
    cleaned = embeddedMatch[0];
  }

  // Normalize scheme casing (e.g., Mongodb+srv:// -> mongodb+srv://)
  cleaned = cleaned.replace(/^mongodb\+srv:\/\//i, 'mongodb+srv://');
  cleaned = cleaned.replace(/^mongodb:\/\//i, 'mongodb://');

  if (!cleaned.startsWith('mongodb://') && !cleaned.startsWith('mongodb+srv://')) {
    return null;
  }

  // Ignore unresolved template placeholders
  if (/<username>|<password>|<db_password>|<cluster>|YOUR_MONGODB|MY_MONGODB/i.test(cleaned)) {
    return null;
  }

  // Fix accidental double slash before database name (e.g., ".mongodb.net//medipulse_hms")
  return cleaned.replace(/(^mongodb(?:\+srv)?:\/\/[^/]+)\/+/, '$1/');
}

export async function connectMongoIfConfigured(): Promise<boolean> {
  const rawUri = process.env.MONGODB_URI?.trim();
  if (!rawUri) {
    mongoConnected = false;
    return false;
  }

  const uri = sanitizeMongoUri(rawUri);
  if (!uri) {
    mongoConnected = false;
    console.warn(
      '[MongoDB] Skipping connection: MONGODB_URI does not contain a valid "mongodb://" or "mongodb+srv://" connection string. Running in In-Memory store mode.'
    );
    return false;
  }

  try {
    const pathPart = uri.replace(/^mongodb(?:\+srv)?:\/\/[^/]+/, '');
    const rawDb = pathPart.split('?')[0].replace(/^\/+/, '').trim();
    await mongoose.connect(uri, {
      dbName: rawDb || 'medipulse_hms',
      serverSelectionTimeoutMS: 6000
    });
    mongoConnected = true;
    console.log(`[MongoDB] Connected successfully to database: "${getMongoDatabaseName()}"`);
    return true;
  } catch (err: any) {
    mongoConnected = false;
    console.warn(
      '[MongoDB] Connection unavailable, falling back to In-Memory store:',
      err?.message || String(err)
    );
    return false;
  }
}

async function seedIfEmpty<T extends { id?: string }>(model: Model<any>, initialDocs: T[]): Promise<T[]> {
  const existingCount = await model.countDocuments();
  if (existingCount === 0 && initialDocs.length > 0) {
    await model.insertMany(initialDocs);
    return initialDocs;
  }
  const docs = await model.find({}, { _id: 0, createdAt: 0, updatedAt: 0 }).lean();
  return docs as unknown as T[];
}

export async function loadOrSeedMongoStore(
  createBaseline: () => HospitalStoreShape
): Promise<HospitalStoreShape> {
  const baseline = createBaseline();
  if (!isMongoConnected()) return baseline;

  try {
    const [
      staff,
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
      auditLogs
    ] = await Promise.all([
      seedIfEmpty(StaffModel, baseline.staff),
      seedIfEmpty(DepartmentModel, baseline.departments),
      seedIfEmpty(DoctorModel, baseline.doctors),
      seedIfEmpty(PatientModel, baseline.patients),
      seedIfEmpty(AppointmentModel, baseline.appointments),
      seedIfEmpty(QueueModel, baseline.queue),
      seedIfEmpty(MedicineModel, baseline.medicines),
      seedIfEmpty(ConsultationModel, baseline.consultations),
      seedIfEmpty(SharedReportModel, baseline.sharedReports),
      seedIfEmpty(NotificationModel, baseline.notifications),
      seedIfEmpty(InvoiceModel, baseline.invoices),
      seedIfEmpty(PharmacySaleModel, baseline.pharmacySales),
      seedIfEmpty(AuditLogModel, baseline.auditLogs)
    ]);

    return {
      staff,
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
      auditLogs
    };
  } catch (err) {
    mongoConnected = false;
    console.error('[MongoDB] Failed to load/seed collections, falling back to In-Memory store:', err);
    return baseline;
  }
}

export async function refreshStoreFromMongo(targetStore: HospitalStoreShape): Promise<void> {
  if (!isMongoConnected()) return;

  const [
    staff,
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
    auditLogs
  ] = await Promise.all([
    StaffModel.find({}, { _id: 0, updatedAt: 0 }).lean(),
    DepartmentModel.find({}, { _id: 0, createdAt: 0, updatedAt: 0 }).lean(),
    DoctorModel.find({}, { _id: 0, createdAt: 0, updatedAt: 0 }).lean(),
    PatientModel.find({}, { _id: 0, createdAt: 0, updatedAt: 0 }).lean(),
    AppointmentModel.find({}, { _id: 0, createdAt: 0, updatedAt: 0 }).lean(),
    QueueModel.find({}, { _id: 0, createdAt: 0, updatedAt: 0 }).lean(),
    MedicineModel.find({}, { _id: 0, createdAt: 0, updatedAt: 0 }).lean(),
    ConsultationModel.find({}, { _id: 0, createdAt: 0, updatedAt: 0 }).lean(),
    SharedReportModel.find({}, { _id: 0, createdAt: 0, updatedAt: 0 }).lean(),
    NotificationModel.find({}, { _id: 0, createdAt: 0, updatedAt: 0 }).lean(),
    InvoiceModel.find({}, { _id: 0, createdAt: 0, updatedAt: 0 }).lean(),
    PharmacySaleModel.find({}, { _id: 0, createdAt: 0, updatedAt: 0 }).lean(),
    AuditLogModel.find({}, { _id: 0, createdAt: 0, updatedAt: 0 }).lean()
  ]);

  if (staff.length) targetStore.staff = staff as unknown as StoredStaffRecord[];
  if (departments.length) targetStore.departments = departments as unknown as DepartmentInfo[];
  if (doctors.length) targetStore.doctors = doctors as unknown as Doctor[];
  targetStore.patients = patients as unknown as Patient[];
  targetStore.appointments = appointments as unknown as Appointment[];
  targetStore.queue = queue as unknown as TriageQueueItem[];
  targetStore.medicines = medicines as unknown as MedicineItem[];
  targetStore.consultations = consultations as unknown as ConsultationRecord[];
  targetStore.sharedReports = sharedReports as unknown as SharedMedicalReport[];
  targetStore.notifications = notifications as unknown as Notification[];
  targetStore.invoices = invoices as unknown as Invoice[];
  targetStore.pharmacySales = pharmacySales as unknown as PharmacySale[];
  targetStore.auditLogs = auditLogs as unknown as AuditLogEntry[];
}

export async function upsertMongoDoc(model: Model<any>, doc: { id: string; [key: string]: any }): Promise<void> {
  if (!isMongoConnected()) return;
  try {
    await model.findOneAndUpdate({ id: doc.id }, { $set: doc }, { upsert: true });
  } catch (err) {
    console.error(`[MongoDB] Upsert error (${model.collection.collectionName}):`, err);
  }
}

export async function insertMongoDoc(model: Model<any>, doc: Record<string, any>): Promise<void> {
  if (!isMongoConnected()) return;
  try {
    await model.create(doc);
  } catch (err) {
    console.error(`[MongoDB] Insert error (${model.collection.collectionName}):`, err);
  }
}

export async function deleteMongoDocById(model: Model<any>, id: string): Promise<void> {
  if (!isMongoConnected()) return;
  try {
    await model.deleteOne({ id });
  } catch (err) {
    console.error(`[MongoDB] Delete error (${model.collection.collectionName}):`, err);
  }
}

export async function resetAllMongoCollections(baseline: HospitalStoreShape): Promise<void> {
  if (!isMongoConnected()) return;
  const pairs: [Model<any>, any[]][] = [
    [StaffModel, baseline.staff],
    [DepartmentModel, baseline.departments],
    [DoctorModel, baseline.doctors],
    [PatientModel, baseline.patients],
    [AppointmentModel, baseline.appointments],
    [QueueModel, baseline.queue],
    [MedicineModel, baseline.medicines],
    [ConsultationModel, baseline.consultations],
    [SharedReportModel, baseline.sharedReports],
    [NotificationModel, baseline.notifications],
    [InvoiceModel, baseline.invoices],
    [PharmacySaleModel, baseline.pharmacySales],
    [AuditLogModel, baseline.auditLogs]
  ];

  await Promise.all(
    pairs.map(async ([model, docs]) => {
      await model.deleteMany({});
      if (docs.length > 0) {
        await model.insertMany(docs);
      }
    })
  );
}

export type AuditStatus = 'success' | 'blocked';
export type AuditActorRole = UserRole | 'public';
