import {
  Doctor,
  Patient,
  Appointment,
  TriageQueueItem,
  Invoice,
  Notification,
  StaffAccount,
  DepartmentInfo,
  MedicineItem,
  ConsultationRecord,
  SharedMedicalReport,
  AuditLogEntry,
  PharmacySale
} from '../types/hms';
import { HOSPITAL_MEDIA } from '../assets/hospitalMedia';
import {
  getRelativeLocalDateStr,
  buildConfirmationDispatch
} from '../utils/appointmentNotifications';

const TODAY_SEED_DATE = getRelativeLocalDateStr(0);
const FUTURE_SEED_DATE = getRelativeLocalDateStr(6);

export const INITIAL_DEPARTMENTS: DepartmentInfo[] = [
  {
    id: 'dept-cardio',
    name: 'Cardiology',
    headDoctor: 'Dr. Marcus Vance',
    floor: 'Level 3, East Wing',
    phoneExt: 'Ext. 301',
    description: '24/7 Cardiac care, ECG diagnostics, interventional cardiology, and heart failure clinic.'
  },
  {
    id: 'dept-neuro',
    name: 'Neurology',
    headDoctor: 'Dr. Sophia Chen',
    floor: 'Level 4, North Wing',
    phoneExt: 'Ext. 401',
    description: 'Stroke unit, epilepsy clinic, neurophysiology, migraine management, and neuroimaging.'
  },
  {
    id: 'dept-peds',
    name: 'Pediatrics',
    headDoctor: 'Dr. Tariq Al-Mansoor',
    floor: 'Level 1, South Wing',
    phoneExt: 'Ext. 110',
    description: 'Comprehensive child health, neonatal care, immunization, and pediatric emergencies.'
  },
  {
    id: 'dept-ortho',
    name: 'Orthopedics',
    headDoctor: 'Dr. Elena Rostova',
    floor: 'Level 2, West Wing',
    phoneExt: 'Ext. 215',
    description: 'Joint replacement, sports injury rehabilitation, arthroscopy, and fracture trauma care.'
  },
  {
    id: 'dept-genmed',
    name: 'General Medicine',
    headDoctor: 'Dr. James Mitchell',
    floor: 'Ground Floor, OPD Hall A',
    phoneExt: 'Ext. 102',
    description: 'Internal medicine, diabetes & endocrine follow-up, chronic illness, and primary care.'
  },
  {
    id: 'dept-gynae',
    name: 'Gynecology & Obstetrics',
    headDoctor: 'Dr. Farhana Yasmin',
    floor: 'Level 2, East Wing',
    phoneExt: 'Ext. 240',
    description: 'Maternal health, antenatal screening, high-risk obstetrics, and women wellness.'
  }
];

export const INITIAL_STAFF_ACCOUNTS: StaffAccount[] = [
  {
    id: 'u-admin',
    staffId: 'ADM-101',
    name: 'Dr. Evelyn Reed (Chief Administrator)',
    email: 'admin@medipulse.org',
    role: 'admin',
    department: 'Administration',
    avatar: HOSPITAL_MEDIA.portraits[1],
    phone: '+880 1711-000101',
    password: 'admin@2026',
    createdAt: '2026-01-10',
    active: true
  },
  {
    id: 'u-doc-1',
    staffId: 'DOC-201',
    name: 'Dr. Marcus Vance',
    email: 'marcus.vance@medipulse.org',
    role: 'doctor',
    doctorId: 'doc-1',
    department: 'Cardiology',
    avatar: HOSPITAL_MEDIA.portraits[0],
    phone: '+880 1711-000201',
    password: 'marcusdoc121',
    createdAt: '2026-01-12',
    active: true
  },
  {
    id: 'u-doc-2',
    staffId: 'DOC-202',
    name: 'Dr. Sophia Chen',
    email: 'sophia.chen@medipulse.org',
    role: 'doctor',
    doctorId: 'doc-2',
    department: 'Neurology',
    avatar: HOSPITAL_MEDIA.portraits[1],
    phone: '+880 1711-000202',
    password: 'sophiadoc122',
    createdAt: '2026-01-12',
    active: true
  },
  {
    id: 'u-doc-3',
    staffId: 'DOC-203',
    name: 'Dr. Rafiqul Islam',
    email: 'rafiqul.islam@medipulse.org',
    role: 'doctor',
    doctorId: 'doc-6',
    department: 'Cardiology',
    avatar: HOSPITAL_MEDIA.portraits[2],
    phone: '+880 1711-000203',
    password: 'rafiquldoc123',
    createdAt: '2026-01-15',
    active: true
  },
  {
    id: 'u-doc-4',
    staffId: 'DOC-204',
    name: 'Dr. Tariq Al-Mansoor',
    email: 'tariq.mansoor@medipulse.org',
    role: 'doctor',
    doctorId: 'doc-3',
    department: 'Pediatrics',
    avatar: HOSPITAL_MEDIA.portraits[2],
    phone: '+880 1711-000204',
    password: 'tariqdoc124',
    createdAt: '2026-01-15',
    active: true
  },
  {
    id: 'u-doc-9',
    staffId: 'DOC-205',
    name: 'Dr. Elena Rostova',
    email: 'elena.rostova@medipulse.org',
    role: 'doctor',
    doctorId: 'doc-4',
    department: 'Orthopedics',
    avatar: HOSPITAL_MEDIA.portraits[1],
    phone: '+880 1711-000205',
    password: 'elenadoc125',
    createdAt: '2026-01-16',
    active: true
  },
  {
    id: 'u-doc-11',
    staffId: 'DOC-206',
    name: 'Dr. James Mitchell',
    email: 'james.mitchell@medipulse.org',
    role: 'doctor',
    doctorId: 'doc-5',
    department: 'General Medicine',
    avatar: HOSPITAL_MEDIA.portraits[2],
    phone: '+880 1711-000206',
    password: 'jamesdoc126',
    createdAt: '2026-01-16',
    active: true
  },
  {
    id: 'u-doc-7',
    staffId: 'DOC-207',
    name: 'Dr. Tanvir Ahmed',
    email: 'tanvir.ahmed@medipulse.org',
    role: 'doctor',
    doctorId: 'doc-7',
    department: 'Neurology',
    avatar: HOSPITAL_MEDIA.portraits[0],
    phone: '+880 1711-000207',
    password: 'tanvirdoc127',
    createdAt: '2026-01-17',
    active: true
  },
  {
    id: 'u-doc-8',
    staffId: 'DOC-208',
    name: 'Dr. Nusrat Jahan',
    email: 'nusrat.jahan@medipulse.org',
    role: 'doctor',
    doctorId: 'doc-8',
    department: 'Pediatrics',
    avatar: HOSPITAL_MEDIA.portraits[3],
    phone: '+880 1711-000208',
    password: 'nusratdoc128',
    createdAt: '2026-01-17',
    active: true
  },
  {
    id: 'u-doc-10',
    staffId: 'DOC-209',
    name: 'Dr. Mahmudul Karim',
    email: 'mahmudul.karim@medipulse.org',
    role: 'doctor',
    doctorId: 'doc-9',
    department: 'Orthopedics',
    avatar: HOSPITAL_MEDIA.portraits[0],
    phone: '+880 1711-000209',
    password: 'mahmuduldoc129',
    createdAt: '2026-01-17',
    active: true
  },
  {
    id: 'u-doc-12',
    staffId: 'DOC-210',
    name: 'Dr. Shabnam Sultana',
    email: 'shabnam.sultana@medipulse.org',
    role: 'doctor',
    doctorId: 'doc-10',
    department: 'General Medicine',
    avatar: HOSPITAL_MEDIA.portraits[3],
    phone: '+880 1711-000210',
    password: 'shabnamdoc130',
    createdAt: '2026-01-17',
    active: true
  },
  {
    id: 'u-doc-13',
    staffId: 'DOC-211',
    name: 'Dr. Farhana Yasmin',
    email: 'farhana.yasmin@medipulse.org',
    role: 'doctor',
    doctorId: 'doc-11',
    department: 'Gynecology & Obstetrics',
    avatar: HOSPITAL_MEDIA.portraits[3],
    phone: '+880 1711-000211',
    password: 'farhanadoc131',
    createdAt: '2026-01-18',
    active: true
  },
  {
    id: 'u-doc-14',
    staffId: 'DOC-212',
    name: 'Dr. Samira Rahman',
    email: 'samira.rahman@medipulse.org',
    role: 'doctor',
    doctorId: 'doc-12',
    department: 'Gynecology & Obstetrics',
    avatar: HOSPITAL_MEDIA.portraits[1],
    phone: '+880 1711-000212',
    password: 'samiradoc132',
    createdAt: '2026-01-18',
    active: true
  },
  {
    id: 'u-recep-1',
    staffId: 'REC-301',
    name: 'Emily Watson (Senior Receptionist)',
    email: 'reception@medipulse.org',
    role: 'receptionist',
    department: 'Front Desk & Triage',
    avatar: HOSPITAL_MEDIA.portraits[3],
    phone: '+880 1711-000301',
    password: 'rec123',
    createdAt: '2026-01-18',
    active: true
  },
  {
    id: 'u-pharm-1',
    staffId: 'PHM-401',
    name: 'Kamrul Hasan (Chief Pharmacist)',
    email: 'pharmacy@medipulse.org',
    role: 'pharmacist',
    department: 'Pharmacy & Billing Counter',
    avatar: HOSPITAL_MEDIA.portraits[0],
    phone: '+880 1711-000401',
    password: 'phm123',
    createdAt: '2026-01-20',
    active: true
  }
];

export function formatDoctorFirstNameDocPassword(name: string, indexOffset = 0): string {
  const cleanFirst =
    name
      .replace(/^dr\.?\s*/i, '')
      .trim()
      .split(/\s+/)[0]
      ?.toLowerCase()
      .replace(/[^a-z]/g, '') || 'doctor';
  return `${cleanFirst}doc${121 + indexOffset}`;
}

export function getDoctorPassword(
  doctorId: string,
  doctorName: string,
  staffAccounts?: StaffAccount[]
): string {
  const fromList = staffAccounts?.find((s) => s.doctorId === doctorId && s.password);
  if (fromList?.password) return fromList.password;
  const fromInitial = INITIAL_STAFF_ACCOUNTS.find((s) => s.doctorId === doctorId && s.password);
  if (fromInitial?.password) return fromInitial.password;
  return formatDoctorFirstNameDocPassword(doctorName, 12);
}

// Multiple Doctors in Every Department (12 doctors across 6 departments)
export const INITIAL_DOCTORS: Doctor[] = [
  // Cardiology (2 doctors)
  {
    id: 'doc-1',
    userId: 'u-doc-1',
    name: 'Dr. Marcus Vance',
    email: 'marcus.vance@medipulse.org',
    specialization: 'Interventional Cardiology',
    qualification: 'MBBS, MD (Cardiology), FACC',
    department: 'Cardiology',
    consultationFee: 1200,
    availableDays: ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'],
    availableSlots: ['09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '11:15 AM', '04:00 PM', '05:00 PM'],
    experienceYears: 14,
    rating: 4.9,
    roomNumber: 'Cardio Suite 302',
    status: 'available',
    avatar: HOSPITAL_MEDIA.portraits[0],
    bio: 'Specialist in coronary intervention, hypertension management, and preventive heart failure care.'
  },
  {
    id: 'doc-6',
    userId: 'u-doc-3',
    name: 'Dr. Rafiqul Islam',
    email: 'rafiqul.islam@medipulse.org',
    specialization: 'Clinical Cardiology & Echocardiography',
    qualification: 'MBBS, FCPS (Cardiology)',
    department: 'Cardiology',
    consultationFee: 1000,
    availableDays: ['Sunday', 'Monday', 'Wednesday', 'Thursday', 'Friday'],
    availableSlots: ['10:00 AM', '11:00 AM', '12:00 PM', '03:00 PM', '06:00 PM', '07:00 PM'],
    experienceYears: 11,
    rating: 4.85,
    roomNumber: 'Cardio Suite 306',
    status: 'available',
    avatar: HOSPITAL_MEDIA.portraits[2],
    bio: 'Expert in arrhythmia monitoring, stress echocardiography, and ischemic heart disease.'
  },

  // Neurology (2 doctors)
  {
    id: 'doc-2',
    userId: 'u-doc-2',
    name: 'Dr. Sophia Chen',
    email: 'sophia.chen@medipulse.org',
    specialization: 'Neurology & Neurophysiology',
    qualification: 'MBBS, MD (Neurology)',
    department: 'Neurology',
    consultationFee: 1300,
    availableDays: ['Saturday', 'Monday', 'Tuesday', 'Wednesday', 'Friday'],
    availableSlots: ['09:30 AM', '10:00 AM', '11:00 AM', '02:30 PM', '04:00 PM'],
    experienceYears: 12,
    rating: 4.9,
    roomNumber: 'Neuro Suite 405',
    status: 'in-consultation',
    avatar: HOSPITAL_MEDIA.portraits[1],
    bio: 'Specializes in stroke rehabilitation, intractable migraine disorders, and EEG evaluation.'
  },
  {
    id: 'doc-7',
    userId: 'u-doc-7',
    name: 'Dr. Tanvir Ahmed',
    email: 'tanvir.ahmed@medipulse.org',
    specialization: 'Stroke Medicine & Movement Disorders',
    qualification: 'MBBS, FCPS, MD (Neurology)',
    department: 'Neurology',
    consultationFee: 1100,
    availableDays: ['Sunday', 'Tuesday', 'Thursday', 'Saturday'],
    availableSlots: ['10:30 AM', '11:30 AM', '04:00 PM', '05:30 PM', '07:00 PM'],
    experienceYears: 9,
    rating: 4.8,
    roomNumber: 'Neuro Suite 408',
    status: 'available',
    avatar: HOSPITAL_MEDIA.portraits[0],
    bio: 'Focused on acute stroke pathways, peripheral neuropathy, and Parkinson care.'
  },

  // Pediatrics (2 doctors)
  {
    id: 'doc-3',
    userId: 'u-doc-4',
    name: 'Dr. Tariq Al-Mansoor',
    email: 'tariq.mansoor@medipulse.org',
    specialization: 'Pediatric Care & Neonatology',
    qualification: 'MBBS, DCH, FCPS (Pediatrics)',
    department: 'Pediatrics',
    consultationFee: 800,
    availableDays: ['Saturday', 'Sunday', 'Monday', 'Wednesday', 'Thursday'],
    availableSlots: ['08:30 AM', '09:15 AM', '10:00 AM', '11:30 AM', '03:00 PM', '05:00 PM'],
    experienceYears: 10,
    rating: 4.95,
    roomNumber: 'Pediatrics Wing 110',
    status: 'available',
    avatar: HOSPITAL_MEDIA.portraits[2],
    bio: 'Neonatal intensive care and pediatric respiratory infection specialist.'
  },
  {
    id: 'doc-8',
    userId: 'u-doc-8',
    name: 'Dr. Nusrat Jahan',
    email: 'nusrat.jahan@medipulse.org',
    specialization: 'Child Nutrition & Developmental Pediatrics',
    qualification: 'MBBS, MD (Pediatrics)',
    department: 'Pediatrics',
    consultationFee: 850,
    availableDays: ['Sunday', 'Tuesday', 'Thursday', 'Friday'],
    availableSlots: ['09:30 AM', '11:00 AM', '02:00 PM', '04:30 PM', '06:30 PM'],
    experienceYears: 8,
    rating: 4.88,
    roomNumber: 'Pediatrics Wing 114',
    status: 'available',
    avatar: HOSPITAL_MEDIA.portraits[3],
    bio: 'Adolescent growth, childhood asthma, vaccination scheduling, and allergy care.'
  },

  // Orthopedics (2 doctors)
  {
    id: 'doc-4',
    userId: 'u-doc-9',
    name: 'Dr. Elena Rostova',
    email: 'elena.rostova@medipulse.org',
    specialization: 'Orthopedics & Joint Reconstruction',
    qualification: 'MBBS, MS (Ortho)',
    department: 'Orthopedics',
    consultationFee: 1100,
    availableDays: ['Saturday', 'Tuesday', 'Wednesday', 'Thursday'],
    availableSlots: ['10:00 AM', '10:45 AM', '11:30 AM', '02:15 PM', '03:30 PM'],
    experienceYears: 16,
    rating: 4.75,
    roomNumber: 'Orthopedic Clinic 215',
    status: 'available',
    avatar: HOSPITAL_MEDIA.portraits[1],
    bio: 'Knee arthroscopy, ligament repair, and degenerative joint disease consultant.'
  },
  {
    id: 'doc-9',
    userId: 'u-doc-10',
    name: 'Dr. Mahmudul Karim',
    email: 'mahmudul.karim@medipulse.org',
    specialization: 'Spine Surgery & Trauma Orthopedics',
    qualification: 'MBBS, D-Ortho, MS (Ortho)',
    department: 'Orthopedics',
    consultationFee: 1000,
    availableDays: ['Sunday', 'Monday', 'Wednesday', 'Saturday'],
    availableSlots: ['09:00 AM', '11:00 AM', '04:00 PM', '06:00 PM', '08:00 PM'],
    experienceYears: 13,
    rating: 4.82,
    roomNumber: 'Orthopedic Clinic 218',
    status: 'available',
    avatar: HOSPITAL_MEDIA.portraits[0],
    bio: 'Spine decompression, fracture fixation, and sports medicine rehabilitation.'
  },

  // General Medicine (2 doctors)
  {
    id: 'doc-5',
    userId: 'u-doc-11',
    name: 'Dr. James Mitchell',
    email: 'james.mitchell@medipulse.org',
    specialization: 'Internal Medicine & Critical Care',
    qualification: 'MBBS, FCPS (Medicine)',
    department: 'General Medicine',
    consultationFee: 700,
    availableDays: ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'],
    availableSlots: ['09:00 AM', '10:00 AM', '11:00 AM', '01:00 PM', '03:00 PM', '05:00 PM'],
    experienceYears: 18,
    rating: 4.85,
    roomNumber: 'OPD Hall A-12',
    status: 'available',
    avatar: HOSPITAL_MEDIA.portraits[2],
    bio: 'Comprehensive adult internal medicine, diabetes mellitus, and multi-system diagnostics.'
  },
  {
    id: 'doc-10',
    userId: 'u-doc-12',
    name: 'Dr. Shabnam Sultana',
    email: 'shabnam.sultana@medipulse.org',
    specialization: 'Family Medicine & Infectious Diseases',
    qualification: 'MBBS, MCPS, MD (Internal Medicine)',
    department: 'General Medicine',
    consultationFee: 700,
    availableDays: ['Sunday', 'Monday', 'Tuesday', 'Thursday', 'Friday'],
    availableSlots: ['10:00 AM', '12:00 PM', '03:30 PM', '05:30 PM', '07:30 PM'],
    experienceYears: 10,
    rating: 4.9,
    roomNumber: 'OPD Hall A-14',
    status: 'available',
    avatar: HOSPITAL_MEDIA.portraits[3],
    bio: 'Viral fevers, dengue management, thyroid regulation, and preventive adult screening.'
  },

  // Gynecology & Obstetrics (2 doctors)
  {
    id: 'doc-11',
    userId: 'u-doc-13',
    name: 'Dr. Farhana Yasmin',
    email: 'farhana.yasmin@medipulse.org',
    specialization: 'High-Risk Obstetrics & Gynecology',
    qualification: 'MBBS, FCPS (Obs & Gynae)',
    department: 'Gynecology & Obstetrics',
    consultationFee: 1000,
    availableDays: ['Saturday', 'Monday', 'Wednesday', 'Thursday'],
    availableSlots: ['09:30 AM', '10:30 AM', '12:00 PM', '04:00 PM', '06:00 PM'],
    experienceYears: 15,
    rating: 4.92,
    roomNumber: 'Gynae Suite 240',
    status: 'available',
    avatar: HOSPITAL_MEDIA.portraits[3],
    bio: 'Maternal-fetal care, painless delivery management, and laparoscopic gynecology.'
  },
  {
    id: 'doc-12',
    userId: 'u-doc-14',
    name: 'Dr. Samira Rahman',
    email: 'samira.rahman@medipulse.org',
    specialization: 'Reproductive Health & Infertility',
    qualification: 'MBBS, MS (Obs & Gynae)',
    department: 'Gynecology & Obstetrics',
    consultationFee: 900,
    availableDays: ['Sunday', 'Tuesday', 'Thursday', 'Saturday'],
    availableSlots: ['10:00 AM', '11:30 AM', '03:00 PM', '05:00 PM', '07:00 PM'],
    experienceYears: 9,
    rating: 4.86,
    roomNumber: 'Gynae Suite 244',
    status: 'off-duty',
    avatar: HOSPITAL_MEDIA.portraits[1],
    bio: 'PCOS management, fertility counseling, and antenatal ultrasound diagnostics.'
  }
];

export const INITIAL_PATIENTS: Patient[] = [
  {
    id: 'pat-1',
    userId: 'u-pat-1',
    name: 'Arifur Rahman',
    email: 'arifur.rahman@gmail.com',
    dateOfBirth: '1988-04-14',
    age: 38,
    gender: 'Male',
    bloodGroup: 'O+',
    contactNumber: '+880 1712-345678',
    address: 'House 14, Road 6, Dhanmondi, Dhaka-1205',
    emergencyContact: {
      name: 'Tasnim Rahman',
      relationship: 'Spouse',
      phone: '+880 1712-345679'
    },
    knownAllergies: ['Penicillin', 'Sulfa drugs'],
    chronicConditions: ['Hypertension stage 1', 'Mild asthma'],
    recentVitals: {
      bloodPressure: '128/82',
      heartRate: 74,
      temperature: 98.6,
      spO2: 99,
      respiratoryRate: 16,
      weightKg: 76,
      heightCm: 174,
      recordedAt: '2026-11-15 10:15 AM'
    }
  },
  {
    id: 'pat-2',
    userId: 'u-pat-2',
    name: 'Meher Afroz',
    email: 'meher.afroz@outlook.com',
    dateOfBirth: '1995-11-20',
    age: 30,
    gender: 'Female',
    bloodGroup: 'A+',
    contactNumber: '+880 1819-234567',
    address: 'Flat 4B, Banani Road 11, Dhaka-1213',
    emergencyContact: {
      name: 'Imran Afroz',
      relationship: 'Brother',
      phone: '+880 1819-234568'
    },
    knownAllergies: ['Aspirin'],
    chronicConditions: ['Migraine with aura'],
    recentVitals: {
      bloodPressure: '115/75',
      heartRate: 68,
      temperature: 98.4,
      spO2: 100,
      respiratoryRate: 14,
      weightKg: 58,
      heightCm: 162,
      recordedAt: '2026-11-16 08:45 AM'
    }
  },
  {
    id: 'pat-3',
    userId: 'u-pat-3',
    name: 'Kamal Uddin',
    email: 'kamal.uddin@gmail.com',
    dateOfBirth: '1976-02-18',
    age: 50,
    gender: 'Male',
    bloodGroup: 'B+',
    contactNumber: '+880 1911-890123',
    address: 'Sector 7, Uttara, Dhaka-1230',
    emergencyContact: {
      name: 'Sadia Kamal',
      relationship: 'Daughter',
      phone: '+880 1911-890124'
    },
    knownAllergies: ['Latex'],
    chronicConditions: ['Type 2 Diabetes', 'Hyperlipidemia'],
    recentVitals: {
      bloodPressure: '135/88',
      heartRate: 82,
      temperature: 99.1,
      spO2: 97,
      respiratoryRate: 18,
      weightKg: 80,
      heightCm: 170,
      recordedAt: '2026-11-16 09:10 AM'
    }
  },
  {
    id: 'pat-4',
    userId: 'u-pat-4',
    name: 'Zara Chowdhury',
    email: 'zara.parent@yahoo.com',
    dateOfBirth: '2019-07-03',
    age: 7,
    gender: 'Female',
    bloodGroup: 'AB+',
    contactNumber: '+880 1611-901234',
    address: 'Mirpur DOHS, Road 4, Dhaka-1216',
    emergencyContact: {
      name: 'Tariq Chowdhury',
      relationship: 'Father',
      phone: '+880 1611-901235'
    },
    knownAllergies: ['Peanuts'],
    chronicConditions: ['None'],
    recentVitals: {
      bloodPressure: '100/65',
      heartRate: 92,
      temperature: 101.2,
      spO2: 98,
      respiratoryRate: 22,
      weightKg: 24,
      heightCm: 121,
      recordedAt: '2026-11-16 09:30 AM'
    }
  },
  {
    id: 'pat-5',
    userId: 'u-pat-5',
    name: 'Tariqul Islam',
    email: 'tariqul.mirpur@gmail.com',
    dateOfBirth: '1992-03-11',
    age: 34,
    gender: 'Male',
    bloodGroup: 'B+',
    contactNumber: '+880 1715-220111',
    address: 'Mirpur-10, Block C, Dhaka-1216',
    emergencyContact: {
      name: 'Nusrat Islam',
      relationship: 'Spouse',
      phone: '+880 1715-220112'
    },
    knownAllergies: ['Sulfa drugs'],
    chronicConditions: ['Gastritis & borderline BP'],
    recentVitals: {
      bloodPressure: '132/84',
      heartRate: 76,
      temperature: 98.4,
      spO2: 99,
      respiratoryRate: 16,
      weightKg: 71,
      heightCm: 172,
      recordedAt: '2026-11-18 10:15:02 AM'
    }
  },
  {
    id: 'pat-6',
    userId: 'u-pat-6',
    name: 'Tariqul Islam',
    email: 'tariqul.uttara58@yahoo.com',
    dateOfBirth: '1968-09-25',
    age: 58,
    gender: 'Male',
    bloodGroup: 'O+',
    contactNumber: '+880 1819-990444',
    address: 'Sector 11, Road 8, Uttara, Dhaka-1230',
    emergencyContact: {
      name: 'Rafiq Islam',
      relationship: 'Son',
      phone: '+880 1819-990445'
    },
    knownAllergies: ['Penicillin', 'Aspirin'],
    chronicConditions: ['Hyperlipidemia', 'Elevated Hypertension'],
    recentVitals: {
      bloodPressure: '158/96',
      heartRate: 92,
      temperature: 98.8,
      spO2: 97,
      respiratoryRate: 19,
      weightKg: 84,
      heightCm: 169,
      recordedAt: '2026-11-18 10:15:04 AM'
    }
  }
];

export const INITIAL_APPOINTMENTS: Appointment[] = [
  {
    id: 'apt-101',
    trackingCode: 'MP-2026-101',
    patientId: 'pat-1',
    patientName: 'Arifur Rahman',
    patientEmail: 'arifur.rahman@gmail.com',
    patientAge: 38,
    patientGender: 'Male',
    patientPhone: '+880 1712-345678',
    doctorId: 'doc-1',
    doctorName: 'Dr. Marcus Vance',
    department: 'Cardiology',
    appointmentDate: TODAY_SEED_DATE,
    timeSlot: '09:30 AM',
    reason: 'Follow-up for chest tightness and routine ECG review',
    triagePriority: 'medium',
    status: 'in-consultation',
    tokenNumber: 1,
    fee: 1200,
    paymentStatus: 'paid',
    source: 'scheduled',
    reviewedBy: 'Nadia Sultana (Reception)',
    confirmedAt: `${TODAY_SEED_DATE}T08:15:00.000Z`,
    confirmationChannel: 'email',
    confirmationDispatch: buildConfirmationDispatch({
      appointment: {
        patientName: 'Arifur Rahman',
        patientPhone: '+880 1712-345678',
        patientEmail: 'arifur.rahman@gmail.com',
        doctorName: 'Dr. Marcus Vance',
        department: 'Cardiology',
        appointmentDate: TODAY_SEED_DATE,
        timeSlot: '09:30 AM',
        trackingCode: 'MP-2026-101'
      },
      confirmedBy: 'Nadia Sultana (Reception)',
      channel: 'email'
    })
  },
  {
    id: 'apt-102',
    trackingCode: 'MP-2026-102',
    patientId: 'pat-2',
    patientName: 'Meher Afroz',
    patientEmail: 'meher.afroz@outlook.com',
    patientAge: 30,
    patientGender: 'Female',
    patientPhone: '+880 1819-234567',
    doctorId: 'doc-2',
    doctorName: 'Dr. Sophia Chen',
    department: 'Neurology',
    appointmentDate: TODAY_SEED_DATE,
    timeSlot: '10:00 AM',
    reason: 'Recurring migraine episodes and visual aura symptoms',
    triagePriority: 'high',
    status: 'checked-in',
    tokenNumber: 2,
    fee: 1300,
    paymentStatus: 'pending-counter',
    source: 'scheduled',
    reviewedBy: 'Nadia Sultana (Reception)',
    confirmedAt: `${TODAY_SEED_DATE}T08:20:00.000Z`,
    confirmationChannel: 'email',
    confirmationDispatch: buildConfirmationDispatch({
      appointment: {
        patientName: 'Meher Afroz',
        patientPhone: '+880 1819-234567',
        patientEmail: 'meher.afroz@outlook.com',
        doctorName: 'Dr. Sophia Chen',
        department: 'Neurology',
        appointmentDate: TODAY_SEED_DATE,
        timeSlot: '10:00 AM',
        trackingCode: 'MP-2026-102'
      },
      confirmedBy: 'Nadia Sultana (Reception)',
      channel: 'email'
    })
  },
  {
    id: 'apt-103',
    trackingCode: 'MP-2026-103',
    patientId: 'pat-3',
    patientName: 'Kamal Uddin',
    patientEmail: 'kamal.uddin@gmail.com',
    patientAge: 50,
    patientGender: 'Male',
    patientPhone: '+880 1911-890123',
    doctorId: 'doc-5',
    doctorName: 'Dr. James Mitchell',
    department: 'General Medicine',
    appointmentDate: TODAY_SEED_DATE,
    timeSlot: '11:00 AM',
    reason: 'Quarterly diabetic lipid checkup & HbA1c review',
    triagePriority: 'low',
    status: 'confirmed',
    tokenNumber: 3,
    fee: 700,
    paymentStatus: 'unpaid',
    source: 'scheduled',
    reviewedBy: 'Nadia Sultana (Reception)',
    confirmedAt: `${TODAY_SEED_DATE}T08:25:00.000Z`,
    confirmationChannel: 'email',
    confirmationDispatch: buildConfirmationDispatch({
      appointment: {
        patientName: 'Kamal Uddin',
        patientPhone: '+880 1911-890123',
        patientEmail: 'kamal.uddin@gmail.com',
        doctorName: 'Dr. James Mitchell',
        department: 'General Medicine',
        appointmentDate: TODAY_SEED_DATE,
        timeSlot: '11:00 AM',
        trackingCode: 'MP-2026-103'
      },
      confirmedBy: 'Nadia Sultana (Reception)',
      channel: 'email'
    })
  },
  {
    id: 'apt-104',
    trackingCode: 'MP-2026-104',
    patientId: 'pat-4',
    patientName: 'Zara Chowdhury',
    patientEmail: 'zara.parent@yahoo.com',
    patientAge: 7,
    patientGender: 'Female',
    patientPhone: '+880 1611-901234',
    doctorId: 'doc-3',
    doctorName: 'Dr. Tariq Al-Mansoor',
    department: 'Pediatrics',
    appointmentDate: TODAY_SEED_DATE,
    timeSlot: '11:30 AM',
    reason: 'Acute fever (101.2°F) and dry cough for 2 days',
    triagePriority: 'high',
    status: 'checked-in',
    tokenNumber: 4,
    fee: 800,
    paymentStatus: 'paid',
    source: 'scheduled',
    reviewedBy: 'Dr. Tariq Al-Mansoor',
    confirmedAt: `${TODAY_SEED_DATE}T08:30:00.000Z`,
    confirmationChannel: 'email',
    confirmationDispatch: buildConfirmationDispatch({
      appointment: {
        patientName: 'Zara Chowdhury',
        patientPhone: '+880 1611-901234',
        patientEmail: 'zara.parent@yahoo.com',
        doctorName: 'Dr. Tariq Al-Mansoor',
        department: 'Pediatrics',
        appointmentDate: TODAY_SEED_DATE,
        timeSlot: '11:30 AM',
        trackingCode: 'MP-2026-104'
      },
      confirmedBy: 'Dr. Tariq Al-Mansoor',
      channel: 'email'
    })
  },
  {
    id: 'apt-105',
    trackingCode: 'MP-2026-105',
    patientId: 'pat-pub-demo',
    patientName: 'Sajjad Hossain',
    patientEmail: 'sajjad.h@gmail.com',
    patientAge: 44,
    patientGender: 'Male',
    patientPhone: '+880 1755-667788',
    doctorId: 'doc-1',
    doctorName: 'Dr. Marcus Vance',
    department: 'Cardiology',
    appointmentDate: TODAY_SEED_DATE,
    timeSlot: '10:30 AM',
    reason: 'Elevated blood pressure reading and palpitation check',
    triagePriority: 'medium',
    status: 'pending',
    tokenNumber: 5,
    fee: 1200,
    paymentStatus: 'unpaid',
    source: 'public'
  },
  {
    id: 'apt-106',
    trackingCode: 'MP-2026-106',
    patientId: 'pat-pub-demo-2',
    patientName: 'Nadia Karim',
    patientEmail: 'nadia.k@gmail.com',
    patientAge: 29,
    patientGender: 'Female',
    patientPhone: '+880 1888-221100',
    doctorId: 'doc-6',
    doctorName: 'Dr. Rafiqul Islam',
    department: 'Cardiology',
    appointmentDate: FUTURE_SEED_DATE,
    timeSlot: '03:00 PM',
    reason: 'Pre-employment echocardiogram & cardiology clearance',
    triagePriority: 'low',
    status: 'pending',
    tokenNumber: 6,
    fee: 1000,
    paymentStatus: 'unpaid',
    source: 'public'
  },
  {
    id: 'apt-107',
    trackingCode: 'MP-2026-107',
    patientId: 'pat-pub-demo-3',
    patientName: 'Farhan Sadik',
    patientEmail: 'farhan.sadik@gmail.com',
    patientAge: 34,
    patientGender: 'Male',
    patientPhone: '+880 1722-334455',
    doctorId: 'doc-4',
    doctorName: 'Dr. Elena Rostova',
    department: 'Orthopedics',
    appointmentDate: FUTURE_SEED_DATE,
    timeSlot: '10:00 AM',
    reason: 'Right knee ligament sprain and post-sports swelling evaluation',
    triagePriority: 'medium',
    status: 'confirmed',
    tokenNumber: 7,
    fee: 1400,
    paymentStatus: 'paid',
    source: 'public',
    reviewedBy: 'Nadia Sultana (Reception)',
    confirmedAt: `${TODAY_SEED_DATE}T09:10:00.000Z`,
    confirmationChannel: 'email',
    confirmationDispatch: buildConfirmationDispatch({
      appointment: {
        patientName: 'Farhan Sadik',
        patientPhone: '+880 1722-334455',
        patientEmail: 'farhan.sadik@gmail.com',
        doctorName: 'Dr. Elena Rostova',
        department: 'Orthopedics',
        appointmentDate: FUTURE_SEED_DATE,
        timeSlot: '10:00 AM',
        trackingCode: 'MP-2026-107'
      },
      confirmedBy: 'Nadia Sultana (Reception)',
      channel: 'email'
    })
  },
  {
    id: 'apt-108',
    trackingCode: 'MP-2026-108',
    patientId: 'pat-pub-demo-4',
    patientName: 'Taslima Akter',
    patientEmail: 'taslima.akter@yahoo.com',
    patientAge: 46,
    patientGender: 'Female',
    patientPhone: '+880 1833-445566',
    doctorId: 'doc-7',
    doctorName: 'Dr. Tanvir Ahmed',
    department: 'Neurology',
    appointmentDate: FUTURE_SEED_DATE,
    timeSlot: '11:30 AM',
    reason: 'Persistent vertigo and left-hand tingling evaluation',
    triagePriority: 'high',
    status: 'pending',
    tokenNumber: 8,
    fee: 1100,
    paymentStatus: 'unpaid',
    source: 'public'
  },
  {
    id: 'apt-109',
    trackingCode: 'MP-2026-109',
    patientId: 'pat-pub-demo-5',
    patientName: 'Ayaan Hossain',
    patientEmail: 'ayaan.parent@gmail.com',
    patientAge: 6,
    patientGender: 'Male',
    patientPhone: '+880 1944-556677',
    doctorId: 'doc-8',
    doctorName: 'Dr. Nusrat Jahan',
    department: 'Pediatrics',
    appointmentDate: FUTURE_SEED_DATE,
    timeSlot: '09:30 AM',
    reason: 'Growth percentile assessment and recurrent seasonal allergy',
    triagePriority: 'low',
    status: 'confirmed',
    tokenNumber: 9,
    fee: 850,
    paymentStatus: 'pending-counter',
    source: 'scheduled',
    reviewedBy: 'Nadia Sultana (Reception)',
    confirmedAt: `${TODAY_SEED_DATE}T09:15:00.000Z`,
    confirmationChannel: 'email',
    confirmationDispatch: buildConfirmationDispatch({
      appointment: {
        patientName: 'Ayaan Hossain',
        patientPhone: '+880 1944-556677',
        patientEmail: 'ayaan.parent@gmail.com',
        doctorName: 'Dr. Nusrat Jahan',
        department: 'Pediatrics',
        appointmentDate: FUTURE_SEED_DATE,
        timeSlot: '09:30 AM',
        trackingCode: 'MP-2026-109'
      },
      confirmedBy: 'Nadia Sultana (Reception)',
      channel: 'email'
    })
  },
  {
    id: 'apt-110',
    trackingCode: 'MP-2026-110',
    patientId: 'pat-pub-demo-6',
    patientName: 'Rezaul Karim',
    patientEmail: 'rezaul.k@gmail.com',
    patientAge: 52,
    patientGender: 'Male',
    patientPhone: '+880 1755-889900',
    doctorId: 'doc-9',
    doctorName: 'Dr. Mahmudul Karim',
    department: 'Orthopedics',
    appointmentDate: FUTURE_SEED_DATE,
    timeSlot: '04:30 PM',
    reason: 'Lower lumbar disc pain radiating to left leg',
    triagePriority: 'medium',
    status: 'pending',
    tokenNumber: 10,
    fee: 1150,
    paymentStatus: 'unpaid',
    source: 'public'
  },
  {
    id: 'apt-111',
    trackingCode: 'MP-2026-111',
    patientId: 'pat-pub-demo-7',
    patientName: 'Sumaiya Yasmin',
    patientEmail: 'sumaiya.y@gmail.com',
    patientAge: 39,
    patientGender: 'Female',
    patientPhone: '+880 1666-778899',
    doctorId: 'doc-10',
    doctorName: 'Dr. Shabnam Sultana',
    department: 'General Medicine',
    appointmentDate: FUTURE_SEED_DATE,
    timeSlot: '11:00 AM',
    reason: 'Thyroid panel follow-up and fatigue management',
    triagePriority: 'low',
    status: 'confirmed',
    tokenNumber: 11,
    fee: 750,
    paymentStatus: 'paid',
    source: 'scheduled',
    reviewedBy: 'Nadia Sultana (Reception)',
    confirmedAt: `${TODAY_SEED_DATE}T09:20:00.000Z`,
    confirmationChannel: 'email',
    confirmationDispatch: buildConfirmationDispatch({
      appointment: {
        patientName: 'Sumaiya Yasmin',
        patientPhone: '+880 1666-778899',
        patientEmail: 'sumaiya.y@gmail.com',
        doctorName: 'Dr. Shabnam Sultana',
        department: 'General Medicine',
        appointmentDate: FUTURE_SEED_DATE,
        timeSlot: '11:00 AM',
        trackingCode: 'MP-2026-111'
      },
      confirmedBy: 'Nadia Sultana (Reception)',
      channel: 'email'
    })
  },
  {
    id: 'apt-112',
    trackingCode: 'MP-2026-112',
    patientId: 'pat-pub-demo-8',
    patientName: 'Nusrat Faria',
    patientEmail: 'nusrat.f@gmail.com',
    patientAge: 28,
    patientGender: 'Female',
    patientPhone: '+880 1777-990011',
    doctorId: 'doc-11',
    doctorName: 'Dr. Farhana Yasmin',
    department: 'Gynecology & Obstetrics',
    appointmentDate: TODAY_SEED_DATE,
    timeSlot: '10:30 AM',
    reason: 'Second trimester antenatal ultrasound review',
    triagePriority: 'medium',
    status: 'checked-in',
    tokenNumber: 12,
    fee: 1100,
    paymentStatus: 'paid',
    source: 'scheduled'
  },
  {
    id: 'apt-113',
    trackingCode: 'MP-2026-113',
    patientId: 'pat-pub-demo-9',
    patientName: 'Maliha Chowdhury',
    patientEmail: 'maliha.c@gmail.com',
    patientAge: 32,
    patientGender: 'Female',
    patientPhone: '+880 1899-112233',
    doctorId: 'doc-12',
    doctorName: 'Dr. Samira Rahman',
    department: 'Gynecology & Obstetrics',
    appointmentDate: FUTURE_SEED_DATE,
    timeSlot: '05:00 PM',
    reason: 'PCOS hormonal panel & fertility consultation',
    triagePriority: 'low',
    status: 'pending',
    tokenNumber: 13,
    fee: 1050,
    paymentStatus: 'unpaid',
    source: 'public'
  },
  {
    id: 'apt-114',
    trackingCode: 'MP-2026-114',
    patientId: 'pat-5',
    patientName: 'Tariqul Islam',
    patientEmail: 'tariqul.mirpur@gmail.com',
    patientAge: 34,
    patientGender: 'Male',
    patientPhone: '+880 1715-220111',
    doctorId: 'doc-1',
    doctorName: 'Dr. Marcus Vance',
    department: 'Cardiology',
    appointmentDate: TODAY_SEED_DATE,
    timeSlot: '10:15 AM',
    reason: 'Chest discomfort & acid reflux evaluation (Age 34, Mirpur)',
    triagePriority: 'medium',
    status: 'completed',
    tokenNumber: 14,
    consultationId: 'cn-collision-1',
    fee: 1200,
    paymentStatus: 'pending-counter',
    source: 'walk-in'
  },
  {
    id: 'apt-115',
    trackingCode: 'MP-2026-115',
    patientId: 'pat-6',
    patientName: 'Tariqul Islam',
    patientEmail: 'tariqul.uttara58@yahoo.com',
    patientAge: 58,
    patientGender: 'Male',
    patientPhone: '+880 1819-990444',
    doctorId: 'doc-1',
    doctorName: 'Dr. Marcus Vance',
    department: 'Cardiology',
    appointmentDate: TODAY_SEED_DATE,
    timeSlot: '10:15 AM',
    reason: 'Chest pressure & high BP 158/96 mmHg (Age 58, Uttara)',
    triagePriority: 'high',
    status: 'completed',
    tokenNumber: 15,
    consultationId: 'cn-collision-2',
    fee: 1200,
    paymentStatus: 'pending-counter',
    source: 'walk-in'
  }
];

export const INITIAL_QUEUE: TriageQueueItem[] = [
  {
    id: 'q-1',
    tokenNumber: 1,
    patientName: 'Arifur Rahman',
    patientId: 'pat-1',
    doctorName: 'Dr. Marcus Vance',
    doctorId: 'doc-1',
    department: 'Cardiology',
    priority: 'urgent',
    status: 'in-room',
    arrivalTime: '09:12 AM',
    room: 'Cardio Suite 302'
  },
  {
    id: 'q-2',
    tokenNumber: 2,
    patientName: 'Meher Afroz',
    patientId: 'pat-2',
    doctorName: 'Dr. Sophia Chen',
    doctorId: 'doc-2',
    department: 'Neurology',
    priority: 'critical',
    status: 'called',
    arrivalTime: '09:25 AM',
    room: 'Neuro Suite 405'
  },
  {
    id: 'q-3',
    tokenNumber: 4,
    patientName: 'Zara Chowdhury',
    patientId: 'pat-4',
    doctorName: 'Dr. Tariq Al-Mansoor',
    doctorId: 'doc-3',
    department: 'Pediatrics',
    priority: 'urgent',
    status: 'waiting',
    arrivalTime: '09:48 AM',
    room: 'Pediatrics Wing 110'
  }
];

export const INITIAL_MEDICINES: MedicineItem[] = [
  {
    id: 'med-1',
    name: 'Atorva 20mg (Atorvastatin)',
    genericName: 'Atorvastatin Calcium',
    category: 'Cardiovascular',
    dosageForm: 'Tablet',
    unitPrice: 18,
    stockQty: 420,
    reorderLevel: 80,
    expiryDate: '2027-09-30',
    manufacturer: 'Square Pharmaceuticals'
  },
  {
    id: 'med-2',
    name: 'Sergel 20mg (Esomeprazole)',
    genericName: 'Esomeprazole',
    category: 'Gastrointestinal',
    dosageForm: 'Capsule',
    unitPrice: 10,
    stockQty: 680,
    reorderLevel: 120,
    expiryDate: '2027-12-15',
    manufacturer: 'Healthcare Pharma'
  },
  {
    id: 'med-3',
    name: 'Napa Extra (Paracetamol + Caffeine)',
    genericName: 'Paracetamol 500mg',
    category: 'Analgesic',
    dosageForm: 'Tablet',
    unitPrice: 5,
    stockQty: 1200,
    reorderLevel: 200,
    expiryDate: '2028-03-20',
    manufacturer: 'Beximco Pharma'
  },
  {
    id: 'med-4',
    name: 'Azithrocin 500mg',
    genericName: 'Azithromycin',
    category: 'Antibiotic',
    dosageForm: 'Tablet',
    unitPrice: 40,
    stockQty: 165,
    reorderLevel: 50,
    expiryDate: '2027-08-10',
    manufacturer: 'Incepta Pharmaceuticals'
  },
  {
    id: 'med-5',
    name: 'Monas 10mg (Montelukast)',
    genericName: 'Montelukast Sodium',
    category: 'Respiratory',
    dosageForm: 'Tablet',
    unitPrice: 22,
    stockQty: 310,
    reorderLevel: 60,
    expiryDate: '2027-11-01',
    manufacturer: 'ACME Laboratories'
  },
  {
    id: 'med-6',
    name: 'Comet 500mg (Metformin)',
    genericName: 'Metformin HCl',
    category: 'Antidiabetic',
    dosageForm: 'Tablet',
    unitPrice: 6,
    stockQty: 540,
    reorderLevel: 100,
    expiryDate: '2028-01-18',
    manufacturer: 'Square Pharmaceuticals'
  },
  {
    id: 'med-7',
    name: 'Osartil 50mg (Losartan)',
    genericName: 'Losartan Potassium',
    category: 'Antihypertensive',
    dosageForm: 'Tablet',
    unitPrice: 12,
    stockQty: 42,
    reorderLevel: 50,
    expiryDate: '2027-06-30',
    manufacturer: 'Incepta Pharmaceuticals'
  },
  {
    id: 'med-8',
    name: 'Tryptin 10mg (Amitriptyline)',
    genericName: 'Amitriptyline HCl',
    category: 'Neurology',
    dosageForm: 'Tablet',
    unitPrice: 8,
    stockQty: 260,
    reorderLevel: 60,
    expiryDate: '2027-10-12',
    manufacturer: 'Renata Limited'
  }
];

export const INITIAL_CONSULTATIONS: ConsultationRecord[] = [
  {
    id: 'cn-collision-2',
    rxCode: 'RX-2026-842',
    dispensePin: '7391',
    trackingCode: 'MP-2026-115',
    tokenNumber: 15,
    appointmentId: 'apt-115',
    patientId: 'pat-6',
    patientName: 'Tariqul Islam',
    patientAge: 58,
    patientGender: 'Male',
    patientPhone: '+880 1819-990444',
    patientBloodGroup: 'O+',
    patientAllergies: ['Penicillin', 'Aspirin'],
    doctorId: 'doc-1',
    doctorName: 'Dr. Marcus Vance',
    department: 'Cardiology',
    date: '2026-11-18T10:15:04.000Z',
    signedAtPrecise: '10:15:04 AM',
    symptoms: ['Elevated BP 158/96', 'Chest pressure'],
    diagnosis: 'Stage 2 Hypertension & Dyslipidemia (High Risk)',
    clinicalNotes: 'Senior patient (Age 58, Wt 84kg). Aspirin & Penicillin allergy — prescribed Atorva 20mg + Osartil 50mg.',
    vitals: {
      bloodPressure: '158/96',
      heartRate: 92,
      temperature: 98.8,
      spO2: 97,
      respiratoryRate: 19,
      weightKg: 84,
      heightCm: 169,
      recordedAt: '10:15:04 AM'
    },
    prescriptions: [
      {
        medicineId: 'med-1',
        medicineName: 'Atorva 20mg (Atorvastatin)',
        dosage: '20 mg',
        frequency: 'Once daily at bedtime',
        durationDays: 30,
        quantity: 30,
        unitPrice: 18,
        instructions: 'Take after dinner for lipid control.'
      },
      {
        medicineId: 'med-7',
        medicineName: 'Osartil 50mg (Losartan)',
        dosage: '50 mg',
        frequency: 'Once daily after breakfast',
        durationDays: 30,
        quantity: 30,
        unitPrice: 12,
        instructions: 'Strict BP monitoring daily.'
      }
    ],
    labTestsOrdered: ['12-Lead Electrocardiogram (ECG)', 'Lipid Profile & Atherosclerosis Risk'],
    followUpDate: 'In 2 weeks',
    dispensed: false
  },
  {
    id: 'cn-collision-1',
    rxCode: 'RX-2026-841',
    dispensePin: '4829',
    trackingCode: 'MP-2026-114',
    tokenNumber: 14,
    appointmentId: 'apt-114',
    patientId: 'pat-5',
    patientName: 'Tariqul Islam',
    patientAge: 34,
    patientGender: 'Male',
    patientPhone: '+880 1715-220111',
    patientBloodGroup: 'B+',
    patientAllergies: ['Sulfa drugs'],
    doctorId: 'doc-1',
    doctorName: 'Dr. Marcus Vance',
    department: 'Cardiology',
    date: '2026-11-18T10:15:02.000Z',
    signedAtPrecise: '10:15:02 AM',
    symptoms: ['Epigastric chest tightness', 'Mild reflux'],
    diagnosis: 'GERD-Mimicking Non-Cardiac Chest Tightness',
    clinicalNotes: 'Young adult (Age 34, BP 132/84). Avoid antihypertensive — prescribed Sergel 20mg + Napa Extra.',
    vitals: {
      bloodPressure: '132/84',
      heartRate: 76,
      temperature: 98.4,
      spO2: 99,
      respiratoryRate: 16,
      weightKg: 71,
      heightCm: 172,
      recordedAt: '10:15:02 AM'
    },
    prescriptions: [
      {
        medicineId: 'med-2',
        medicineName: 'Sergel 20mg (Esomeprazole)',
        dosage: '20 mg',
        frequency: 'Once daily before breakfast',
        durationDays: 14,
        quantity: 14,
        unitPrice: 10,
        instructions: 'Take 30 mins before meal.'
      },
      {
        medicineId: 'med-3',
        medicineName: 'Napa Extra (Paracetamol + Caffeine)',
        dosage: '500 mg',
        frequency: 'Twice daily after meals',
        durationDays: 5,
        quantity: 10,
        unitPrice: 5,
        instructions: 'Only if chest discomfort persists.'
      }
    ],
    labTestsOrdered: ['12-Lead Electrocardiogram (ECG)'],
    followUpDate: 'In 3 weeks',
    dispensed: false
  },
  {
    id: 'cn-initial-1',
    rxCode: 'RX-2026-801',
    dispensePin: '6104',
    trackingCode: 'MP-2026-101',
    tokenNumber: 1,
    appointmentId: 'apt-101',
    patientId: 'pat-1',
    patientName: 'Arifur Rahman',
    patientAge: 38,
    patientGender: 'Male',
    patientPhone: '+880 1712-345678',
    patientBloodGroup: 'O+',
    patientAllergies: ['Penicillin', 'Sulfa drugs'],
    doctorId: 'doc-1',
    doctorName: 'Dr. Marcus Vance',
    department: 'Cardiology',
    date: '2026-11-16T09:45:00.000Z',
    signedAtPrecise: '09:45:00 AM',
    symptoms: ['Mild chest tightness', 'Exertional fatigue'],
    diagnosis: 'Stage 1 Essential Hypertension (I10)',
    clinicalNotes: 'BP 128/82 mmHg. ECG shows normal sinus rhythm. Continue lipid control and low-sodium diet.',
    vitals: {
      bloodPressure: '128/82',
      heartRate: 74,
      temperature: 98.6,
      spO2: 99,
      respiratoryRate: 16,
      weightKg: 76,
      heightCm: 174,
      recordedAt: '09:35 AM'
    },
    prescriptions: [
      {
        medicineId: 'med-1',
        medicineName: 'Atorva 20mg (Atorvastatin)',
        dosage: '20 mg',
        frequency: 'Once daily at bedtime',
        durationDays: 30,
        quantity: 30,
        unitPrice: 18,
        instructions: 'Take after dinner.'
      },
      {
        medicineId: 'med-7',
        medicineName: 'Osartil 50mg (Losartan)',
        dosage: '50 mg',
        frequency: 'Once daily after breakfast',
        durationDays: 30,
        quantity: 30,
        unitPrice: 12,
        instructions: 'Monitor blood pressure weekly.'
      }
    ],
    labTestsOrdered: ['12-Lead Electrocardiogram (ECG)', 'Lipid Profile & Atherosclerosis Risk'],
    followUpDate: 'In 4 weeks',
    dispensed: false
  }
];

export const INITIAL_SHARED_REPORTS: SharedMedicalReport[] = [
  {
    id: 'share-101',
    consultationId: 'cn-initial-1',
    patientId: 'pat-1',
    patientName: 'Arifur Rahman',
    fromDoctorId: 'doc-1',
    fromDoctorName: 'Dr. Marcus Vance',
    toDoctorId: 'doc-6',
    toDoctorName: 'Dr. Rafiqul Islam',
    diagnosis: 'Stage 1 Essential Hypertension (I10)',
    referralNote: 'Shared for secondary Echocardiography evaluation and rhythm review.',
    vitals: INITIAL_CONSULTATIONS[0].vitals,
    prescriptions: INITIAL_CONSULTATIONS[0].prescriptions,
    labTestsOrdered: INITIAL_CONSULTATIONS[0].labTestsOrdered,
    sharedAt: '2026-11-16 10:05 AM',
    acknowledged: false
  }
];

export const INITIAL_NOTIFICATIONS: Notification[] = [
  {
    id: 'notif-1',
    title: 'New Public Appointment Request',
    message: 'Sajjad Hossain requested Cardiology consultation with Dr. Marcus Vance (Pending Confirmation).',
    type: 'appointment',
    targetRole: 'doctor',
    targetDoctorId: 'doc-1',
    timestamp: '5 min ago',
    read: false
  },
  {
    id: 'notif-2',
    title: 'Shared Medical Report Referral',
    message: 'Dr. Marcus Vance shared Arifur Rahman medical report with Dr. Rafiqul Islam.',
    type: 'referral',
    targetRole: 'doctor',
    targetDoctorId: 'doc-6',
    timestamp: '12 min ago',
    read: false
  },
  {
    id: 'notif-3',
    title: 'New Prescription Ready at Pharmacy',
    message: 'Rx for Arifur Rahman pending dispensing & BDT unified invoice settlement.',
    type: 'pharmacy',
    targetRole: 'pharmacist',
    timestamp: '18 min ago',
    read: false
  },
  {
    id: 'notif-4',
    title: 'Low Medicine Stock Warning',
    message: 'Osartil 50mg (Losartan) stock is 42 units (below reorder threshold of 50).',
    type: 'pharmacy',
    targetRole: 'pharmacist',
    timestamp: '35 min ago',
    read: true
  }
];

export const INITIAL_INVOICES: Invoice[] = [
  {
    id: 'inv-1005',
    invoiceNumber: 'INV-2026-0093',
    rxCode: 'RX-2026-842',
    tokenNumber: 15,
    patientId: 'pat-6',
    patientName: 'Tariqul Islam',
    patientAge: 58,
    patientPhone: '+880 1819-990444',
    doctorName: 'Dr. Marcus Vance',
    consultationId: 'cn-collision-2',
    date: '2026-11-18',
    doctorFee: 1200,
    labFee: 1300,
    medicineFee: 900,
    services: [
      { category: 'consultation', description: 'Doctor Fee — Dr. Marcus Vance (Cardiology)', amount: 1200 },
      { category: 'lab', description: 'Lab Fee — 12-Lead ECG + Lipid Profile', amount: 1300 },
      { category: 'pharmacy', description: 'Pharmacy Rx — Atorva 20mg (30x) + Osartil 50mg (30x)', amount: 900 }
    ],
    totalAmount: 3400,
    status: 'pending'
  },
  {
    id: 'inv-1004',
    invoiceNumber: 'INV-2026-0092',
    rxCode: 'RX-2026-841',
    tokenNumber: 14,
    patientId: 'pat-5',
    patientName: 'Tariqul Islam',
    patientAge: 34,
    patientPhone: '+880 1715-220111',
    doctorName: 'Dr. Marcus Vance',
    consultationId: 'cn-collision-1',
    date: '2026-11-18',
    doctorFee: 1200,
    labFee: 650,
    medicineFee: 190,
    services: [
      { category: 'consultation', description: 'Doctor Fee — Dr. Marcus Vance (Cardiology)', amount: 1200 },
      { category: 'lab', description: 'Lab Fee — 12-Lead ECG', amount: 650 },
      { category: 'pharmacy', description: 'Pharmacy Rx — Sergel 20mg (14x) + Napa Extra (10x)', amount: 190 }
    ],
    totalAmount: 2040,
    status: 'pending'
  },
  {
    id: 'inv-1001',
    invoiceNumber: 'INV-2026-0089',
    rxCode: 'RX-2026-801',
    tokenNumber: 1,
    patientId: 'pat-1',
    patientName: 'Arifur Rahman',
    patientAge: 38,
    patientPhone: '+880 1712-345678',
    doctorName: 'Dr. Marcus Vance',
    consultationId: 'cn-initial-1',
    date: '2026-11-16',
    doctorFee: 1200,
    labFee: 1300,
    medicineFee: 900,
    services: [
      { category: 'consultation', description: 'Doctor Fee — Dr. Marcus Vance (Cardiology)', amount: 1200 },
      { category: 'lab', description: 'Lab Fee — 12-Lead ECG + Lipid Profile', amount: 1300 },
      { category: 'pharmacy', description: 'Pharmacy Rx — Atorva 20mg (30x) + Osartil 50mg (30x)', amount: 900 }
    ],
    totalAmount: 3400,
    status: 'pending'
  },
  {
    id: 'inv-1002',
    invoiceNumber: 'INV-2026-0090',
    patientId: 'pat-2',
    patientName: 'Meher Afroz',
    patientPhone: '+880 1819-234567',
    doctorName: 'Dr. Sophia Chen',
    date: '2026-11-16',
    doctorFee: 1300,
    labFee: 1200,
    medicineFee: 240,
    services: [
      { category: 'consultation', description: 'Doctor Fee — Dr. Sophia Chen (Neurology)', amount: 1300 },
      { category: 'lab', description: 'Lab Fee — EEG Neurophysiology Screening', amount: 1200 },
      { category: 'pharmacy', description: 'Pharmacy Rx — Tryptin 10mg (30x)', amount: 240 }
    ],
    totalAmount: 2740,
    status: 'paid',
    paymentMethod: 'bKash',
    transactionId: 'BKS9821047',
    paidAt: '2026-11-16T09:50:00.000Z',
    collectedBy: 'Kamrul Hasan'
  },
  {
    id: 'inv-1003',
    invoiceNumber: 'INV-2026-0091',
    patientId: 'pat-3',
    patientName: 'Kamal Uddin',
    patientPhone: '+880 1911-890123',
    doctorName: 'Dr. James Mitchell',
    date: '2026-11-16',
    doctorFee: 700,
    labFee: 950,
    medicineFee: 360,
    services: [
      { category: 'consultation', description: 'Doctor Fee — Dr. James Mitchell (General Medicine)', amount: 700 },
      { category: 'lab', description: 'Lab Fee — HbA1c + Fasting Glucose + CMP', amount: 950 },
      { category: 'pharmacy', description: 'Pharmacy Rx — Comet 500mg (60x)', amount: 360 }
    ],
    totalAmount: 2010,
    status: 'pending'
  }
];

export const INITIAL_PHARMACY_SALES: PharmacySale[] = [
  {
    id: 'sale-1001',
    saleNumber: 'PHM-SALE-801',
    invoiceId: 'inv-1002',
    patientName: 'Meher Afroz',
    doctorName: 'Dr. Sophia Chen',
    items: [
      {
        medicineId: 'med-8',
        medicineName: 'Tryptin 10mg (Amitriptyline)',
        quantity: 30,
        unitPrice: 8,
        subtotal: 240
      }
    ],
    medicineTotal: 240,
    doctorFee: 1300,
    labFee: 1200,
    grandTotal: 2740,
    dispensedBy: 'Kamrul Hasan (Chief Pharmacist)',
    dispensedAt: '2026-11-16 09:50 AM',
    paymentMethod: 'bKash'
  }
];

export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'aud-1',
    timestamp: '2026-11-16 09:00 AM',
    actorName: 'Dr. Evelyn Reed',
    actorRole: 'admin',
    action: 'RBAC_POLICY_INIT',
    target: 'MediPulse Central Auth',
    status: 'success',
    details: 'Initialized 4 separated staff portals (Doctor, Admin, Reception, Pharmacy).'
  },
  {
    id: 'aud-2',
    timestamp: '2026-11-16 09:50 AM',
    actorName: 'Kamrul Hasan',
    actorRole: 'pharmacist',
    action: 'PHARMACY_BILL_SETTLED',
    target: 'INV-2026-0090',
    status: 'success',
    details: 'Settled ৳2,740 (Doctor + Lab + Pharmacy) via bKash (TrxID: BKS9821047).'
  },
  {
    id: 'aud-3',
    timestamp: '2026-11-16 10:05 AM',
    actorName: 'Dr. Marcus Vance',
    actorRole: 'doctor',
    action: 'REPORT_SHARED',
    target: 'Arifur Rahman -> Dr. Rafiqul Islam',
    status: 'success',
    details: 'Consultation report shared between Cardiology specialists for echo review.'
  }
];

export const HOSPITAL_METRICS = {
  bedTotal: 250,
  bedsOccupied: 212,
  icuBedsAvailable: 4,
  icuBedsTotal: 24,
  dailyAdmissions: 28,
  dailyDischarges: 19,
  emergencySurgeriesActive: 3,
  pharmacyStockStatus: '98.4% In Stock',
  averageWaitTimeMinutes: 14
};
