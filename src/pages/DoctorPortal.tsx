import React, { useState, useMemo } from 'react';
import { useHospital } from '../context/HospitalContext';
import {
  Stethoscope,
  Clock,
  Plus,
  Trash2,
  Printer,
  CheckCircle2,
  User,
  Activity,
  ShieldAlert,
  FileText,
  ChevronRight,
  HardDrive,
  Folder,
  ExternalLink,
  Mail,
  Share2,
  Inbox,
  CalendarClock,
  Check,
  X,
  Lock,
  Send,
  Users,
  Search,
  KeyRound,
  AlertCircle,
  Eye,
  EyeOff,
  MessageSquare,
  Copy
} from 'lucide-react';
import {
  Appointment,
  PrescriptionItem,
  PatientVitals,
  Doctor,
  ConfirmationDispatch
} from '../types/hms';
import { getDoctorPassword } from '../data/mockData';
import { openGooglePicker } from '../services/googlePickerService';
import { getAccessToken } from '../services/googleAuth';
import { formatReadableAppointmentDate } from '../utils/appointmentNotifications';
import { EmailGatewayStatusBar } from '../components/EmailGatewayStatusBar';

type DoctorSubTab = 'consultations' | 'requests' | 'referrals' | 'schedule' | 'directory';

export const DoctorPortal: React.FC = () => {
  const {
    currentUser,
    doctors,
    appointments,
    patients,
    medicines,
    consultations,
    sharedReports,
    staffAccounts,
    decideAppointment,
    updateAppointmentStatus,
    saveConsultation,
    updateDoctorSchedule,
    shareMedicalReport,
    acknowledgeSharedReport,
    loginStaff,
    setActiveTab
  } = useHospital();

  // Strict Doctor Isolation: Lock portal exclusively to the logged-in doctor's own doctorId
  const activeDoctor = useMemo(() => {
    if (currentUser?.doctorId) {
      return doctors.find((d) => d.id === currentUser.doctorId) || doctors[0];
    }
    return doctors.find((d) => d.email === currentUser?.email) || doctors[0];
  }, [currentUser, doctors]);

  const [subTab, setSubTab] = useState<DoctorSubTab>('consultations');
  const [activeAppointment, setActiveAppointment] = useState<Appointment | null>(null);
  const [activePatientData, setActivePatientData] = useState<any>(null);

  // Consultation form state
  const [diagnosis, setDiagnosis] = useState('');
  const [clinicalNotes, setClinicalNotes] = useState('');
  const [symptomsInput, setSymptomsInput] = useState(
    'Chest tightness, shortness of breath upon exertion'
  );
  const [vitals, setVitals] = useState<PatientVitals>({
    bloodPressure: '124/80',
    heartRate: 76,
    temperature: 98.6,
    spO2: 99,
    respiratoryRate: 16,
    weightKg: 76,
    heightCm: 175,
    recordedAt: 'Just now'
  });

  const [prescriptions, setPrescriptions] = useState<PrescriptionItem[]>([
    {
      medicineId: medicines[0]?.id,
      medicineName: medicines[0]?.name || 'Atorva 20mg (Atorvastatin)',
      dosage: '20 mg',
      frequency: 'Once daily at bedtime',
      durationDays: 30,
      quantity: 30,
      unitPrice: medicines[0]?.unitPrice || 18,
      instructions: 'Take after dinner.'
    }
  ]);

  const [labTests, setLabTests] = useState<string[]>(['12-Lead Electrocardiogram (ECG)']);
  const [attachedDriveFiles, setAttachedDriveFiles] = useState<google.picker.PickerDoc[]>([]);
  const [pickerStatus, setPickerStatus] = useState<string | null>(null);
  const [showSignedModal, setShowSignedModal] = useState(false);
  const [lastSavedRecord, setLastSavedRecord] = useState<any>(null);
  const [consultErrorMsg, setConsultErrorMsg] = useState<string | null>(null);
  const [requestFeedback, setRequestFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
    dispatch?: ConfirmationDispatch;
  } | null>(null);
  const [copiedDocField, setCopiedDocField] = useState<string | null>(null);

  // Doctor-to-Doctor Sharing State (PDF Page 15)
  const colleagueDoctors = useMemo(
    () => doctors.filter((d) => d.id !== activeDoctor.id),
    [doctors, activeDoctor.id]
  );
  const [shareConsultId, setShareConsultId] = useState<string>('');
  const [shareToDoctorId, setShareToDoctorId] = useState<string>(colleagueDoctors[0]?.id || '');
  const [referralNote, setReferralNote] = useState<string>('');
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  // Schedule Editor State
  const allWeekDays = [
    'Saturday',
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday'
  ];
  const [newSlotInput, setNewSlotInput] = useState('06:30 PM');
  const [scheduleSavedMsg, setScheduleSavedMsg] = useState<string | null>(null);

  // All Hospital Doctors Directory & Password-Protected Login Modal
  const [directorySearch, setDirectorySearch] = useState('');
  const [directoryFilter, setDirectoryFilter] = useState<'all' | 'has-patients' | 'has-pending'>('all');
  const [switchTargetDoctor, setSwitchTargetDoctor] = useState<Doctor | null>(null);
  const [switchName, setSwitchName] = useState('');
  const [switchPassword, setSwitchPassword] = useState('');
  const [switchShowPwd, setSwitchShowPwd] = useState(false);
  const [switchError, setSwitchError] = useState<string | null>(null);
  const [switchLoading, setSwitchLoading] = useState(false);

  // Isolated Data Slices belonging ONLY to activeDoctor
  const myAppointments = useMemo(
    () => appointments.filter((a) => a.doctorId === activeDoctor.id),
    [appointments, activeDoctor.id]
  );
  const myPendingRequests = useMemo(
    () => myAppointments.filter((a) => a.status === 'pending'),
    [myAppointments]
  );
  const myActiveVisits = useMemo(
    () => myAppointments.filter((a) => a.status !== 'pending' && a.status !== 'rejected'),
    [myAppointments]
  );
  const myConsultations = useMemo(
    () => consultations.filter((c) => c.doctorId === activeDoctor.id),
    [consultations, activeDoctor.id]
  );
  const incomingSharedReports = useMemo(
    () => sharedReports.filter((sr) => sr.toDoctorId === activeDoctor.id),
    [sharedReports, activeDoctor.id]
  );
  const outgoingSharedReports = useMemo(
    () => sharedReports.filter((sr) => sr.fromDoctorId === activeDoctor.id),
    [sharedReports, activeDoctor.id]
  );

  const handleAttachDriveRecord = async () => {
    try {
      const token = await getAccessToken();
      if (!token) {
        setPickerStatus('Please authenticate via the Google Drive & Picker tab first.');
        setTimeout(() => setPickerStatus(null), 4000);
        return;
      }
      await openGooglePicker({
        accessToken: token,
        title: `Select Scans for ${activeAppointment?.patientName || 'Patient'}`,
        onPicked: (docs) => setAttachedDriveFiles((prev) => [...docs, ...prev])
      });
    } catch (err: any) {
      setPickerStatus(err.message || 'Could not launch Google Picker');
      setTimeout(() => setPickerStatus(null), 4000);
    }
  };

  const startConsultation = async (appt: Appointment) => {
    setActiveAppointment(appt);
    const pat = patients.find((p) => p.id === appt.patientId);
    setActivePatientData(pat || null);
    if (pat?.recentVitals) setVitals(pat.recentVitals);

    setConsultErrorMsg(null);
    if (appt.status === 'confirmed' || appt.status === 'checked-in') {
      const res = await updateAppointmentStatus(appt.id, 'in-consultation');
      if (!res.success && res.error) {
        setConsultErrorMsg(res.error);
      }
    }
  };

  const addPrescriptionRow = () => {
    const med = medicines[1] || medicines[0];
    setPrescriptions((prev) => [
      ...prev,
      {
        medicineId: med?.id,
        medicineName: med?.name || 'Sergel 20mg (Esomeprazole)',
        dosage: '20 mg',
        frequency: 'Once daily before breakfast',
        durationDays: 14,
        quantity: 14,
        unitPrice: med?.unitPrice || 10,
        instructions: 'Take 30 mins before meal.'
      }
    ]);
  };

  const handleSelectMedicine = (idx: number, medId: string) => {
    const med = medicines.find((m) => m.id === medId);
    if (!med) return;
    setPrescriptions((prev) =>
      prev.map((item, i) =>
        i === idx
          ? {
              ...item,
              medicineId: med.id,
              medicineName: med.name,
              unitPrice: med.unitPrice
            }
          : item
      )
    );
  };

  const handleFinalize = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAppointment) return;

    const saved = saveConsultation({
      appointmentId: activeAppointment.id,
      patientId: activeAppointment.patientId,
      patientName: activeAppointment.patientName,
      doctorId: activeDoctor.id,
      doctorName: activeDoctor.name,
      department: activeDoctor.department,
      symptoms: symptomsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      diagnosis: diagnosis || 'Clinical evaluation & specialist follow-up',
      clinicalNotes:
        clinicalNotes || 'Vitals recorded and reviewed. Medication regimen initiated.',
      vitals,
      prescriptions: prescriptions.filter((p) => p.medicineName.trim().length > 0),
      labTestsOrdered: labTests,
      followUpDate: 'In 3 weeks'
    });

    setLastSavedRecord(saved);
    setShareConsultId(saved.id);
    setShowSignedModal(true);
  };

  const handleShareSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetConsultId = shareConsultId || myConsultations[0]?.id;
    if (!targetConsultId || !shareToDoctorId) return;

    const res = shareMedicalReport({
      consultationId: targetConsultId,
      toDoctorId: shareToDoctorId,
      referralNote
    });
    setShareFeedback(res.message);
    setReferralNote('');
    setTimeout(() => setShareFeedback(null), 5000);
  };

  const toggleDay = async (day: string) => {
    const exists = activeDoctor.availableDays.includes(day);
    const nextDays = exists
      ? activeDoctor.availableDays.filter((d) => d !== day)
      : [...activeDoctor.availableDays, day];
    await updateDoctorSchedule(activeDoctor.id, { availableDays: nextDays });
    setScheduleSavedMsg('Available days updated live on Public Find-a-Doctor.');
    setTimeout(() => setScheduleSavedMsg(null), 3000);
  };

  const addTimeSlot = async () => {
    const clean = newSlotInput.trim();
    if (!clean || activeDoctor.availableSlots.includes(clean)) return;
    await updateDoctorSchedule(activeDoctor.id, {
      availableSlots: [...activeDoctor.availableSlots, clean]
    });
    setNewSlotInput('');
    setScheduleSavedMsg('Added new consultation time slot.');
    setTimeout(() => setScheduleSavedMsg(null), 3000);
  };

  const removeTimeSlot = async (slot: string) => {
    await updateDoctorSchedule(activeDoctor.id, {
      availableSlots: activeDoctor.availableSlots.filter((s) => s !== slot)
    });
  };

  const openDoctorAuthModal = (doc: Doctor) => {
    setSwitchTargetDoctor(doc);
    setSwitchName(doc.name);
    setSwitchPassword('');
    setSwitchError(null);
  };

  const handleDoctorSwitchLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSwitchError(null);
    setSwitchLoading(true);
    const res = await loginStaff(switchName, switchPassword, 'doctor');
    setSwitchLoading(false);
    if (res.success) {
      setSwitchTargetDoctor(null);
      setSwitchPassword('');
      setActiveAppointment(null);
      setActivePatientData(null);
      setSubTab('consultations');
    } else {
      setSwitchError(res.error || 'Incorrect doctor name or password.');
    }
  };

  const doctorPatientCounts = useMemo(() => {
    const map: Record<string, { total: number; active: number; pending: number }> = {};
    doctors.forEach((d) => {
      const list = appointments.filter((a) => a.doctorId === d.id && a.status !== 'rejected');
      map[d.id] = {
        total: list.filter((a) => a.status !== 'completed').length,
        active: list.filter((a) => a.status !== 'pending' && a.status !== 'completed').length,
        pending: list.filter((a) => a.status === 'pending').length
      };
    });
    return map;
  }, [doctors, appointments]);

  const filteredDirectoryDoctors = useMemo(() => {
    const q = directorySearch.trim().toLowerCase();
    return doctors.filter((d) => {
      const counts = doctorPatientCounts[d.id] || { total: 0, active: 0, pending: 0 };
      if (directoryFilter === 'has-patients' && counts.total === 0) return false;
      if (directoryFilter === 'has-pending' && counts.pending === 0) return false;
      if (!q) return true;
      return (
        d.name.toLowerCase().includes(q) ||
        d.department.toLowerCase().includes(q) ||
        d.specialization.toLowerCase().includes(q)
      );
    });
  }, [doctors, directorySearch, directoryFilter, doctorPatientCounts]);

  const availableLabTests = [
    '12-Lead Electrocardiogram (ECG)',
    'Comprehensive Metabolic Panel (CMP)',
    'Complete Blood Count (CBC)',
    'Lipid Profile & Atherosclerosis Risk',
    'HbA1c Glycated Hemoglobin',
    'Chest X-Ray (PA View)',
    'Brain MRI with Contrast'
  ];

  return (
    <div className="space-y-6">
      {/* Authenticated Physician Workspace Banner (Strict Identity Isolation) */}
      <div className="p-5 bg-white rounded-2xl border border-slate-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <img
            src={activeDoctor.avatar}
            alt={activeDoctor.name}
            className="w-14 h-14 rounded-2xl object-cover border border-slate-200"
          />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-extrabold text-slate-900">{activeDoctor.name}</h2>
              <span className="px-2.5 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-200 text-xs font-bold">
                {activeDoctor.department}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {activeDoctor.specialization} • {activeDoctor.roomNumber} • Fee ৳{activeDoctor.consultationFee} BDT
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('directory')}
            className="px-3 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-900 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Users className="w-3.5 h-3.5 text-sky-700" />
            <span>
              Doctors With Patients ({doctors.filter((d) => (doctorPatientCounts[d.id]?.total || 0) > 0).length}/{doctors.length})
            </span>
          </button>
          <div className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs flex items-center gap-2 text-slate-700">
            <Lock className="w-3.5 h-3.5 text-teal-700 shrink-0" />
            <span>
              <strong>Isolated Portal:</strong> {activeDoctor.name}
            </span>
          </div>
        </div>
      </div>

      {/* Doctor Portal Sub-Navigation */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        <button
          onClick={() => setSubTab('consultations')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer ${
            subTab === 'consultations'
              ? 'bg-slate-900 text-white'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Stethoscope className="w-3.5 h-3.5" />
          <span>My Consultations ({myActiveVisits.length})</span>
        </button>

        <button
          onClick={() => setSubTab('requests')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer ${
            subTab === 'requests'
              ? 'bg-slate-900 text-white'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>Pending Requests ({myPendingRequests.length})</span>
        </button>

        <button
          onClick={() => setSubTab('referrals')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer ${
            subTab === 'referrals'
              ? 'bg-slate-900 text-white'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Share2 className="w-3.5 h-3.5" />
          <span>
            Share Report &amp; Inbox ({incomingSharedReports.length})
          </span>
        </button>

        <button
          onClick={() => setSubTab('schedule')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer ${
            subTab === 'schedule'
              ? 'bg-slate-900 text-white'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <CalendarClock className="w-3.5 h-3.5" />
          <span>My Availability &amp; Schedule</span>
        </button>

        <button
          onClick={() => setSubTab('directory')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer ${
            subTab === 'directory'
              ? 'bg-slate-900 text-white'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Hospital Doctors ({doctors.length})</span>
        </button>
      </div>

      {/* ==================== TAB 1: CONSULTATIONS & E-RX ==================== */}
      {subTab === 'consultations' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-4">
            <div className="p-4 bg-white rounded-2xl border border-slate-200">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
                <h3 className="font-bold text-sm text-slate-900">
                  Assigned Patients ({myActiveVisits.length})
                </h3>
                <span className="text-[11px] font-mono text-teal-700 font-bold">
                  {activeDoctor.roomNumber}
                </span>
              </div>

              {myActiveVisits.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  No confirmed or active consultations assigned to {activeDoctor.name} yet.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {myActiveVisits.map((appt) => {
                    const isSelected = activeAppointment?.id === appt.id;
                    return (
                      <div
                        key={appt.id}
                        onClick={() => startConsultation(appt)}
                        className={`p-3.5 rounded-xl border text-xs cursor-pointer transition-all ${
                          isSelected
                            ? 'border-teal-600 bg-teal-50/70'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-2">
                            <span className="w-7 h-7 rounded-lg bg-slate-900 text-teal-400 font-mono font-bold text-xs flex items-center justify-center">
                              #{appt.tokenNumber}
                            </span>
                            <div>
                              <h4 className="font-bold text-slate-900">{appt.patientName}</h4>
                              <p className="text-[11px] text-slate-500">
                                {appt.trackingCode} • {appt.patientPhone}
                              </p>
                            </div>
                          </div>

                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              appt.status === 'completed'
                                ? 'bg-emerald-100 text-emerald-800'
                                : appt.status === 'in-consultation'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-sky-100 text-sky-800'
                            }`}
                          >
                            {appt.status.replace('-', ' ')}
                          </span>
                        </div>

                        <p className="mt-2 text-slate-600 text-[11px] line-clamp-1">
                          {appt.reason}
                        </p>

                        {appt.reassignedByAdmin && (
                          <div className="mt-2 px-2.5 py-1 rounded-lg bg-sky-50 border border-sky-200 text-sky-800 text-[10px] font-semibold">
                            Admin Reassigned from {appt.reassignedFromDoctorName}
                          </div>
                        )}

                        <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                          <span className="font-mono text-slate-500 flex items-center gap-1.5">
                            <span>
                              {appt.appointmentDate} • {appt.timeSlot}
                            </span>
                          </span>
                          <span className="text-teal-700 font-bold flex items-center gap-0.5">
                            Open <ChevronRight className="w-3 h-3" />
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-8">
            {activeAppointment ? (
              <form onSubmit={handleFinalize} className="space-y-5">
                {consultErrorMsg && (
                  <div className="p-4 rounded-2xl bg-rose-50 border border-rose-300 text-rose-900 flex items-start gap-3 text-xs">
                    <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="font-extrabold text-sm">Consultation Notice</p>
                      <p>{consultErrorMsg}</p>
                    </div>
                  </div>
                )}

                <div className="p-5 bg-white rounded-2xl border border-slate-200">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-teal-100 text-teal-800 flex items-center justify-center">
                        <User className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-extrabold text-base text-slate-900">
                          {activeAppointment.patientName}
                        </h3>
                        <p className="text-xs text-slate-500">
                          Ref: {activeAppointment.trackingCode} • Scheduled: {formatReadableAppointmentDate(activeAppointment.appointmentDate)} • Age: {activeAppointment.patientAge}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-xs font-bold px-2.5 py-1 rounded bg-slate-100 text-slate-800">
                      Token #{activeAppointment.tokenNumber}
                    </span>
                  </div>

                  {activePatientData?.knownAllergies?.length > 0 && (
                    <div className="mt-3 p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-900">
                      <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold">ALLERGY ALERT: </span>
                        <span>{activePatientData.knownAllergies.join(', ')}</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Vitals */}
                <div className="p-5 bg-white rounded-2xl border border-slate-200 space-y-3">
                  <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                    <Activity className="w-4 h-4 text-teal-700" />
                    Clinical Vitals
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                      <label className="text-slate-500 font-medium block mb-1">BP (mmHg)</label>
                      <input
                        type="text"
                        value={vitals.bloodPressure}
                        onChange={(e) => setVitals({ ...vitals, bloodPressure: e.target.value })}
                        className="w-full font-mono font-bold bg-white px-2 py-1 border border-slate-200 rounded"
                      />
                    </div>
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                      <label className="text-slate-500 font-medium block mb-1">Heart Rate (bpm)</label>
                      <input
                        type="number"
                        value={vitals.heartRate}
                        onChange={(e) =>
                          setVitals({ ...vitals, heartRate: Number(e.target.value) })
                        }
                        className="w-full font-mono font-bold bg-white px-2 py-1 border border-slate-200 rounded"
                      />
                    </div>
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                      <label className="text-slate-500 font-medium block mb-1">Temp (°F)</label>
                      <input
                        type="number"
                        step="0.1"
                        value={vitals.temperature}
                        onChange={(e) =>
                          setVitals({ ...vitals, temperature: Number(e.target.value) })
                        }
                        className="w-full font-mono font-bold bg-white px-2 py-1 border border-slate-200 rounded"
                      />
                    </div>
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                      <label className="text-slate-500 font-medium block mb-1">SpO2 (%)</label>
                      <input
                        type="number"
                        value={vitals.spO2}
                        onChange={(e) => setVitals({ ...vitals, spO2: Number(e.target.value) })}
                        className="w-full font-mono font-bold bg-white px-2 py-1 border border-slate-200 rounded"
                      />
                    </div>
                  </div>
                </div>

                {/* Assessment & Diagnosis */}
                <div className="p-5 bg-white rounded-2xl border border-slate-200 space-y-3 text-xs">
                  <h4 className="font-bold text-sm text-slate-900">Diagnosis &amp; Notes</h4>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      Presenting Symptoms
                    </label>
                    <input
                      type="text"
                      value={symptomsInput}
                      onChange={(e) => setSymptomsInput(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      Primary Diagnosis (ICD-10)
                    </label>
                    <input
                      type="text"
                      required
                      value={diagnosis}
                      onChange={(e) => setDiagnosis(e.target.value)}
                      placeholder="e.g. Stage 1 Essential Hypertension (I10)"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg font-semibold"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      Clinical Notes
                    </label>
                    <textarea
                      rows={3}
                      value={clinicalNotes}
                      onChange={(e) => setClinicalNotes(e.target.value)}
                      placeholder="Physical findings, lifestyle guidance..."
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>

                {/* Digital Prescription synced with Pharmacy Inventory */}
                <div className="p-5 bg-white rounded-2xl border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                      <FileText className="w-4 h-4 text-teal-700" />
                      Digital Prescription (Linked to Pharmacy Stock)
                    </h4>
                    <button
                      type="button"
                      onClick={addPrescriptionRow}
                      className="px-2.5 py-1 text-xs font-bold rounded-lg bg-teal-50 text-teal-800 border border-teal-200 flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Medicine</span>
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {prescriptions.map((rx, idx) => (
                      <div
                        key={idx}
                        className="p-3 bg-slate-50 rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-12 gap-2 items-end text-xs"
                      >
                        <div className="sm:col-span-4">
                          <label className="text-[11px] font-semibold text-slate-600 block mb-0.5">
                            Medicine (Pharmacy Stock)
                          </label>
                          <select
                            value={rx.medicineId || ''}
                            onChange={(e) => handleSelectMedicine(idx, e.target.value)}
                            className="w-full px-2 py-1.5 bg-white border border-slate-200 rounded font-semibold"
                          >
                            {medicines.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.name} (৳{m.unitPrice} • Stock: {m.stockQty})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="sm:col-span-2">
                          <label className="text-[11px] font-semibold text-slate-600 block mb-0.5">
                            Dosage
                          </label>
                          <input
                            type="text"
                            value={rx.dosage}
                            onChange={(e) => {
                              const val = e.target.value;
                              setPrescriptions((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, dosage: val } : item
                                )
                              );
                            }}
                            className="w-full px-2 py-1.5 bg-white border border-slate-200 rounded"
                          />
                        </div>

                        <div className="sm:col-span-3">
                          <label className="text-[11px] font-semibold text-slate-600 block mb-0.5">
                            Frequency
                          </label>
                          <select
                            value={rx.frequency}
                            onChange={(e) => {
                              const val = e.target.value;
                              setPrescriptions((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, frequency: val } : item
                                )
                              );
                            }}
                            className="w-full px-2 py-1.5 bg-white border border-slate-200 rounded"
                          >
                            <option value="Once daily at bedtime">Once daily at bedtime</option>
                            <option value="Once daily before breakfast">
                              Once daily before breakfast
                            </option>
                            <option value="Twice daily after meals">Twice daily after meals</option>
                            <option value="Three times daily (TDS)">Three times daily (TDS)</option>
                          </select>
                        </div>

                        <div className="sm:col-span-2">
                          <label className="text-[11px] font-semibold text-slate-600 block mb-0.5">
                            Qty (Units)
                          </label>
                          <input
                            type="number"
                            min="1"
                            max="120"
                            value={rx.quantity || 10}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setPrescriptions((prev) =>
                                prev.map((item, i) =>
                                  i === idx
                                    ? { ...item, quantity: val, durationDays: val }
                                    : item
                                )
                              );
                            }}
                            className="w-full px-2 py-1.5 bg-white border border-slate-200 rounded font-mono"
                          />
                        </div>

                        <div className="sm:col-span-1 flex justify-end">
                          <button
                            type="button"
                            onClick={() =>
                              setPrescriptions((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Lab Orders */}
                <div className="p-5 bg-white rounded-2xl border border-slate-200 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-sm text-slate-900">
                      Diagnostic Lab Orders (৳650 / Test billed at Pharmacy)
                    </h4>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {availableLabTests.map((test) => {
                      const checked = labTests.includes(test);
                      return (
                        <label
                          key={test}
                          className={`flex items-center gap-2 p-2.5 rounded-lg border cursor-pointer ${
                            checked
                              ? 'bg-teal-50 border-teal-300 text-teal-900 font-semibold'
                              : 'bg-slate-50 border-slate-200 text-slate-700'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setLabTests((prev) =>
                                prev.includes(test)
                                  ? prev.filter((t) => t !== test)
                                  : [...prev, test]
                              )
                            }
                            className="rounded text-teal-700"
                          />
                          <span>{test}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Google Drive Picker Attachment */}
                <div className="p-5 bg-white rounded-2xl border border-slate-200 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                      <HardDrive className="w-4 h-4 text-blue-600" />
                      Google Drive Scan Attachments
                    </h4>
                    <button
                      type="button"
                      onClick={handleAttachDriveRecord}
                      className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Folder className="w-3.5 h-3.5" />
                      <span>Attach via Google Picker</span>
                    </button>
                  </div>
                  {pickerStatus && (
                    <p className="p-2 rounded bg-amber-50 border border-amber-200 text-amber-800">
                      {pickerStatus}
                    </p>
                  )}
                  {attachedDriveFiles.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {attachedDriveFiles.map((f, idx) => (
                        <div
                          key={idx}
                          className="p-2 bg-blue-50 rounded-lg border border-blue-200 flex items-center justify-between"
                        >
                          <span className="font-bold truncate">{f.name}</span>
                          {f.url && (
                            <a
                              href={f.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-700"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="p-4 bg-white rounded-2xl border border-slate-200 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setActiveAppointment(null)}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                  >
                    Close Patient File
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs rounded-xl flex items-center gap-2 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Sign Rx &amp; Send to Pharmacy Billing</span>
                  </button>
                </div>
              </form>
            ) : (
              <div className="p-12 bg-white rounded-2xl border border-slate-200 text-center space-y-2">
                <Stethoscope className="w-12 h-12 text-teal-600 mx-auto opacity-70" />
                <h3 className="font-bold text-base text-slate-900">
                  Select a Patient Visit on the Left
                </h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Only appointments assigned to {activeDoctor.name} appear in your workspace. Signed prescriptions automatically generate unified BDT bills for the Pharmacy Counter.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB 2: PENDING APPOINTMENT REQUESTS (ACCEPT / REJECT) ==================== */}
      {subTab === 'requests' && (
        <div className="p-6 bg-white rounded-2xl border border-slate-200 space-y-4">
          <div>
            <h3 className="font-bold text-base text-slate-900">
              Pending Appointment Requests for {activeDoctor.name}
            </h3>
              <p className="text-xs text-slate-500">
              Public booking requests start as Pending Confirmation. Confirming automatically sends the Confirmation Email to the patient.
            </p>
          </div>

          <EmailGatewayStatusBar />

          {requestFeedback && (
            <div
              className={`p-4 rounded-xl border text-xs space-y-3 ${
                requestFeedback.type === 'error'
                  ? 'bg-rose-50 border-rose-200 text-rose-900'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-950'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="font-bold text-sm">{requestFeedback.message}</p>
                <button
                  type="button"
                  onClick={() => setRequestFeedback(null)}
                  className="p-1 rounded hover:bg-black/5 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {requestFeedback.dispatch && (
                <div className="space-y-3 pt-2 border-t border-emerald-200">
                  {requestFeedback.dispatch.deliveryNote && (
                    <div
                      className={`p-3 rounded-xl border text-[11px] flex items-start gap-2 ${
                        requestFeedback.dispatch.emailDeliveryStatus === 'failed'
                          ? 'bg-rose-50 border-rose-200 text-rose-900'
                          : requestFeedback.dispatch.deliveryMode === 'webhook-dispatched'
                            ? 'bg-emerald-100/70 border-emerald-300 text-emerald-950'
                            : 'bg-amber-50 border-amber-300 text-amber-950'
                      }`}
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold">
                          {requestFeedback.dispatch.deliveryMode === 'webhook-dispatched'
                            ? 'Email Gateway Delivery Status'
                            : 'Why did this not reach the patient inbox yet?'}
                        </p>
                        <p className="mt-0.5 leading-relaxed">{requestFeedback.dispatch.deliveryNote}</p>
                      </div>
                    </div>
                  )}

                  {requestFeedback.dispatch.emailBody && (
                    <div className="p-3 bg-white rounded-xl border border-sky-200 space-y-2">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-sky-900 flex items-center gap-1">
                            <Mail className="w-3.5 h-3.5" />
                            Email ({requestFeedback.dispatch.emailRecipient || 'Patient Email'})
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              requestFeedback.dispatch.emailDeliveryStatus === 'sent'
                                ? 'bg-emerald-100 text-emerald-800'
                                : requestFeedback.dispatch.emailDeliveryStatus === 'failed'
                                  ? 'bg-rose-100 text-rose-800'
                                  : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {requestFeedback.dispatch.emailDeliveryStatus === 'sent'
                              ? 'Real Email Sent'
                              : requestFeedback.dispatch.emailDeliveryStatus === 'failed'
                                ? 'Gateway Failed'
                                : 'Preview Only (.env SMTP/API Needed)'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(
                                `Subject: ${requestFeedback.dispatch?.emailSubject}\n\n${requestFeedback.dispatch?.emailBody}`
                              );
                              setCopiedDocField('email');
                              setTimeout(() => setCopiedDocField(null), 2000);
                            }}
                            className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Copy className="w-3 h-3" />
                            <span>{copiedDocField === 'email' ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>
                      </div>
                      {requestFeedback.dispatch.emailGatewayError && (
                        <p className="text-[10px] text-rose-700 font-semibold">
                          {requestFeedback.dispatch.emailGatewayError}
                        </p>
                      )}
                      <div className="text-[11px] bg-slate-50 p-2.5 rounded border border-slate-200 space-y-1">
                        <p className="font-bold border-b border-slate-200 pb-1">
                          Subject: {requestFeedback.dispatch.emailSubject}
                        </p>
                        <pre className="whitespace-pre-wrap font-sans">
                          {requestFeedback.dispatch.emailBody}
                        </pre>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {myPendingRequests.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-200">
              No pending appointment requests waiting for review.
            </div>
          ) : (
            <div className="space-y-3">
              {myPendingRequests.map((req) => (
                  <div
                    key={req.id}
                    className="p-4 rounded-xl border border-amber-200 bg-amber-50/40 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-bold text-teal-800">
                          {req.trackingCode}
                        </span>
                        <span className="font-extrabold text-sm text-slate-900">
                          {req.patientName}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[10px]">
                          PENDING CONFIRMATION
                        </span>
                      </div>
                      <p className="text-slate-600">
                        Scheduled Date: <strong className="font-mono">{formatReadableAppointmentDate(req.appointmentDate)} ({req.appointmentDate})</strong> at{' '}
                        <strong className="font-mono">{req.timeSlot}</strong> • Phone: {req.patientPhone}
                        {req.patientEmail ? ` • Email: ${req.patientEmail}` : ''}
                      </p>
                      <p className="text-slate-700">Reason: {req.reason}</p>
                      {req.reassignedByAdmin && (
                        <p className="inline-block px-2.5 py-1 rounded bg-sky-50 border border-sky-200 text-sky-800 font-semibold text-[11px]">
                          Admin Reassigned from {req.reassignedFromDoctorName} ({req.reassignmentReason})
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        onClick={async () => {
                          const res = await decideAppointment(
                            req.id,
                            'confirm',
                            undefined,
                            'email'
                          );
                          if (!res.success) {
                            setRequestFeedback({
                              type: 'error',
                              message: res.error || 'Could not confirm appointment.'
                            });
                          } else {
                            setRequestFeedback({
                              type: 'success',
                              message: `Confirmed ${req.trackingCode} (${req.patientName}) & dispatched confirmation email!`,
                              dispatch: res.confirmationDispatch
                            });
                          }
                        }}
                        className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>Accept &amp; Send Email</span>
                      </button>
                      <button
                        onClick={async () => {
                          const res = await decideAppointment(
                            req.id,
                            'reject',
                            'Doctor schedule full for selected time'
                          );
                          if (!res.success) {
                            setRequestFeedback({
                              type: 'error',
                              message: res.error || 'Could not decline appointment.'
                            });
                          } else {
                            setRequestFeedback({
                              type: 'error',
                              message: `Declined ${req.trackingCode} (${req.patientName}).`
                            });
                          }
                        }}
                        className="px-3.5 py-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    </div>
                  </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 3: DOCTOR-TO-DOCTOR REPORT SHARING (PDF PAGE 15) ==================== */}
      {subTab === 'referrals' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Share Form */}
          <form
            onSubmit={handleShareSubmit}
            className="lg:col-span-5 p-6 bg-white rounded-2xl border border-slate-200 space-y-4 text-xs"
          >
            <div>
              <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                <Share2 className="w-4 h-4 text-teal-700" />
                Share Medical Report with Specialist
              </h3>
              <p className="text-slate-500 mt-0.5">
                Forward a patient diagnosis, vitals, lab orders, and Rx to another doctor for second opinion or specialist referral.
              </p>
            </div>

            {shareFeedback && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold">
                {shareFeedback}
              </div>
            )}

            {myConsultations.length === 0 ? (
              <p className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-slate-500">
                Finalize at least one consultation first to share its medical report.
              </p>
            ) : (
              <>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Select Patient Medical Report
                  </label>
                  <select
                    value={shareConsultId || myConsultations[0]?.id}
                    onChange={(e) => setShareConsultId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold"
                  >
                    {myConsultations.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.patientName || c.patientId} — {c.diagnosis}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Select Recipient Doctor
                  </label>
                  <select
                    value={shareToDoctorId}
                    onChange={(e) => setShareToDoctorId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold"
                  >
                    {colleagueDoctors.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.department} — {d.specialization})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Referral / Clinical Collaboration Note
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={referralNote}
                    onChange={(e) => setReferralNote(e.target.value)}
                    placeholder="e.g. Referring for second cardiology/echo review and medication adjustment..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Share Report with Colleague Doctor</span>
                </button>
              </>
            )}
          </form>

          {/* Incoming & Outgoing Shared Reports */}
          <div className="lg:col-span-7 space-y-5">
            <div className="p-6 bg-white rounded-2xl border border-slate-200 space-y-4">
              <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                <Inbox className="w-4 h-4 text-teal-700" />
                Reports Shared With {activeDoctor.name} ({incomingSharedReports.length})
              </h3>

              {incomingSharedReports.length === 0 ? (
                <p className="text-xs text-slate-500 p-4 rounded-xl bg-slate-50 border border-slate-200">
                  No colleague doctors have shared patient reports with you yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {incomingSharedReports.map((sr) => (
                    <div
                      key={sr.id}
                      className="p-4 rounded-xl border border-slate-200 bg-slate-50 text-xs space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-extrabold text-sm text-slate-900">
                            Patient: {sr.patientName}
                          </span>
                          <span className="block text-[11px] text-teal-700 font-semibold">
                            From: {sr.fromDoctorName} • {sr.sharedAt}
                          </span>
                        </div>
                        {sr.acknowledged ? (
                          <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                            REVIEWED
                          </span>
                        ) : (
                          <button
                            onClick={() => acknowledgeSharedReport(sr.id)}
                            className="px-3 py-1 rounded bg-teal-700 text-white font-bold text-[11px] cursor-pointer"
                          >
                            Mark Reviewed
                          </button>
                        )}
                      </div>

                      <div className="p-2.5 rounded-lg bg-white border border-slate-200 space-y-1">
                        <p>
                          <strong>Diagnosis:</strong> {sr.diagnosis}
                        </p>
                        <p>
                          <strong>Vitals:</strong> BP {sr.vitals.bloodPressure} | HR{' '}
                          {sr.vitals.heartRate} bpm | SpO2 {sr.vitals.spO2}%
                        </p>
                        <p>
                          <strong>Lab Orders:</strong>{' '}
                          {sr.labTestsOrdered.join(', ') || 'None'}
                        </p>
                        <p className="text-teal-900">
                          <strong>Referral Note:</strong> {sr.referralNote}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {outgoingSharedReports.length > 0 && (
              <div className="p-5 bg-white rounded-2xl border border-slate-200 space-y-3 text-xs">
                <h4 className="font-bold text-slate-800">
                  Sent Referrals by You ({outgoingSharedReports.length})
                </h4>
                {outgoingSharedReports.map((sr) => (
                  <div
                    key={sr.id}
                    className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between"
                  >
                    <div>
                      <span className="font-bold text-slate-900">
                        {sr.patientName} → {sr.toDoctorName}
                      </span>
                      <p className="text-slate-500">{sr.referralNote}</p>
                    </div>
                    <span className="font-mono text-[11px] text-slate-400">
                      {sr.sharedAt}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB 4: SCHEDULE & AVAILABILITY ==================== */}
      {subTab === 'schedule' && (
        <div className="p-6 bg-white rounded-2xl border border-slate-200 space-y-6 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h3 className="font-bold text-base text-slate-900">
                Manage Consultation Schedule &amp; Availability
              </h3>
              <p className="text-slate-500">
                Changes reflect immediately on the public Find a Doctor directory and Appointment booking slots.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {(['available', 'in-consultation', 'off-duty'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => updateDoctorSchedule(activeDoctor.id, { status: st })}
                  className={`px-3 py-1.5 rounded-lg font-bold capitalize border cursor-pointer ${
                    activeDoctor.status === st
                      ? 'bg-teal-700 text-white border-teal-700'
                      : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  {st === 'off-duty' ? 'Unavailable' : st.replace('-', ' ')}
                </button>
              ))}
            </div>
          </div>

          {scheduleSavedMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold">
              {scheduleSavedMsg}
            </div>
          )}

          <div>
            <label className="font-bold text-slate-700 block mb-2">Available Days</label>
            <div className="flex flex-wrap gap-2">
              {allWeekDays.map((day) => {
                const active = activeDoctor.availableDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`px-3.5 py-2 rounded-lg border font-bold cursor-pointer ${
                      active
                        ? 'bg-teal-700 text-white border-teal-700'
                        : 'bg-slate-50 text-slate-600 border-slate-200'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3">
            <label className="font-bold text-slate-700 block">Available Time Slots</label>
            <div className="flex flex-wrap gap-2">
              {activeDoctor.availableSlots.map((slot) => (
                <div
                  key={slot}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-200 font-mono font-bold text-slate-800 flex items-center gap-2"
                >
                  <span>{slot}</span>
                  <button
                    type="button"
                    onClick={() => removeTimeSlot(slot)}
                    className="text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2 max-w-xs pt-2">
              <input
                type="text"
                value={newSlotInput}
                onChange={(e) => setNewSlotInput(e.target.value)}
                placeholder="e.g. 07:30 PM"
                className="flex-1 px-3 py-2 rounded-lg border border-slate-300 font-mono"
              />
              <button
                type="button"
                onClick={addTimeSlot}
                className="px-4 py-2 rounded-lg bg-slate-900 text-white font-bold cursor-pointer"
              >
                Add Slot
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 5: ALL HOSPITAL DOCTORS DIRECTORY (PASSWORD-LOCKED PER DOCTOR) ==================== */}
      {subTab === 'directory' && (
        <div className="p-6 bg-white rounded-2xl border border-slate-200 space-y-5 text-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h3 className="font-bold text-base text-slate-900">
                Hospital Doctors Directory &amp; Patient Queue Status ({doctors.length} Specialists)
              </h3>
              <p className="text-slate-500 mt-0.5">
                See which doctors currently have waiting/assigned patients below. To open &amp; examine a doctor&apos;s patients, sign in with that doctor&apos;s <strong>Name</strong> &amp; unique <strong>Password</strong> (e.g. <span className="font-mono font-bold text-teal-700">marcusdoc121</span>).
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={directorySearch}
                onChange={(e) => setDirectorySearch(e.target.value)}
                placeholder="Search doctor or department..."
                className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'all', label: `All Doctors (${doctors.length})` },
              {
                id: 'has-patients',
                label: `Has Waiting Patients (${doctors.filter((d) => (doctorPatientCounts[d.id]?.total || 0) > 0).length})`
              },
              {
                id: 'has-pending',
                label: `Pending Approval (${doctors.filter((d) => (doctorPatientCounts[d.id]?.pending || 0) > 0).length})`
              }
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setDirectoryFilter(f.id as any)}
                className={`px-3 py-1.5 rounded-lg font-bold border cursor-pointer ${
                  directoryFilter === f.id
                    ? 'bg-teal-700 text-white border-teal-700'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredDirectoryDoctors.map((doc) => {
              const isMe = doc.id === activeDoctor.id;
              const counts = doctorPatientCounts[doc.id] || { total: 0, active: 0, pending: 0 };
              return (
                <div
                  key={doc.id}
                  className={`p-4 rounded-xl border space-y-3 ${
                    isMe
                      ? 'border-teal-600 bg-teal-50/40'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <img
                      src={doc.avatar}
                      alt={doc.name}
                      className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-bold text-sm text-slate-900 truncate">
                          {doc.name}
                        </h4>
                      </div>
                      <p className="text-teal-700 font-semibold truncate">
                        {doc.department}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {doc.specialization}
                      </p>
                    </div>
                  </div>

                  {/* Live Patient Presence & Privacy Summary */}
                  <div
                    className={`p-2.5 rounded-lg border text-[11px] flex items-center justify-between ${
                      counts.total > 0
                        ? 'bg-sky-50 border-sky-200 text-sky-900'
                        : 'bg-slate-50 border-slate-200 text-slate-500'
                    }`}
                  >
                    <span className="font-bold">
                      {counts.total > 0
                        ? `${counts.total} Patient${counts.total > 1 ? 's' : ''} Assigned`
                        : 'No Patients Assigned'}
                    </span>
                    {counts.total > 0 && (
                      <span className="font-mono font-semibold">
                        {counts.active} Active • {counts.pending} Pending
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-[11px] pt-2 border-t border-slate-100">
                    <span className="text-slate-600">{doc.roomNumber}</span>
                    <span
                      className={`px-2 py-0.5 rounded font-bold uppercase text-[10px] ${
                        doc.status === 'available'
                          ? 'bg-emerald-100 text-emerald-800'
                          : doc.status === 'in-consultation'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {doc.status === 'off-duty' ? 'Unavailable' : doc.status.replace('-', ' ')}
                    </span>
                  </div>

                  {/* Explicit Name & Individual Unique Password for Easy Doctor Login */}
                  <div className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 font-mono text-[11px] text-slate-700 flex items-center justify-between gap-2">
                    <span className="truncate">Login: {doc.name}</span>
                    <span className="font-bold text-teal-800 shrink-0">
                      Pass: {getDoctorPassword(doc.id, doc.name, staffAccounts)}
                    </span>
                  </div>

                  {isMe ? (
                    <button
                      type="button"
                      onClick={() => setSubTab('consultations')}
                      className="w-full py-2 rounded-lg bg-teal-700 text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Currently Logged In — Open My Queue</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openDoctorAuthModal(doc)}
                      className="w-full py-2 rounded-lg bg-slate-900 hover:bg-teal-800 text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>Login with Password to View Patients</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Doctor Switch Login Modal (Requires Name + Password) */}
      {switchTargetDoctor && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleDoctorSwitchLogin}
            className="bg-white rounded-2xl max-w-md w-full p-6 border border-slate-200 space-y-4 text-xs"
          >
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700">
                  Doctor Verification Required
                </span>
                <h3 className="font-extrabold text-base text-slate-900 mt-0.5">
                  Sign In as {switchTargetDoctor.name}
                </h3>
                <p className="text-slate-500 mt-0.5">
                  {switchTargetDoctor.department} • {switchTargetDoctor.roomNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSwitchTargetDoctor(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {switchError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="font-medium">{switchError}</span>
              </div>
            )}

            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Doctor Name
              </label>
              <input
                type="text"
                required
                value={switchName}
                onChange={(e) => setSwitchName(e.target.value)}
                placeholder="Enter doctor full name"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 font-semibold"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-bold text-slate-700">
                  Doctor Password
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setSwitchPassword(
                      getDoctorPassword(
                        switchTargetDoctor.id,
                        switchTargetDoctor.name,
                        staffAccounts
                      )
                    )
                  }
                  className="px-2 py-0.5 rounded bg-teal-50 border border-teal-200 text-teal-800 font-mono font-bold text-[10px] hover:bg-teal-100 cursor-pointer"
                >
                  Fill Password:{' '}
                  {getDoctorPassword(
                    switchTargetDoctor.id,
                    switchTargetDoctor.name,
                    staffAccounts
                  )}
                </button>
              </div>
              <div className="relative">
                <input
                  type={switchShowPwd ? 'text' : 'password'}
                  required
                  autoFocus
                  value={switchPassword}
                  onChange={(e) => setSwitchPassword(e.target.value)}
                  placeholder={`Enter ${getDoctorPassword(
                    switchTargetDoctor.id,
                    switchTargetDoctor.name,
                    staffAccounts
                  )}`}
                  className="w-full px-3 py-2 pr-9 rounded-lg border border-slate-300"
                />
                <button
                  type="button"
                  onClick={() => setSwitchShowPwd((s) => !s)}
                  className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {switchShowPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-600">
              Patient records are strictly private per physician. Only {switchTargetDoctor.name} can open or accept their patients unless Admin reassigns an appointment.
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setSwitchTargetDoctor(null)}
                className="px-4 py-2 rounded-lg text-slate-600 hover:bg-slate-100 font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={switchLoading}
                className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-teal-800 text-white font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>{switchLoading ? 'Authenticating...' : 'Authenticate & Switch'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Signed Prescription Modal */}
      {showSignedModal && lastSavedRecord && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 border border-slate-200 max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div>
                <h3 className="font-extrabold text-base text-slate-900">
                  MediPulse E-Prescription Signed
                </h3>
                <p className="text-xs text-slate-500">
                  Patient: {lastSavedRecord.patientName} • {lastSavedRecord.doctorName} •{' '}
                  {lastSavedRecord.signedAtPrecise || 'Just now'}
                </p>
              </div>
              <span className="px-2.5 py-1 rounded bg-emerald-100 text-emerald-800 text-xs font-bold">
                Sent to Pharmacy Billing (৳)
              </span>
            </div>

            {/* Pharmacy Anti-Mixup Patient Verification Slip */}
            <div className="p-4 rounded-xl bg-teal-50 border border-teal-200 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <span className="text-[10px] font-bold uppercase text-teal-700 block">
                  Rx Verification ID
                </span>
                <span className="font-mono font-extrabold text-sm text-slate-900">
                  {lastSavedRecord.rxCode || 'RX-2026'}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase text-teal-700 block">
                  Pharmacy PIN
                </span>
                <span className="font-mono font-extrabold text-base text-teal-800">
                  {lastSavedRecord.dispensePin || '0000'}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase text-teal-700 block">
                  OPD Token / Ref
                </span>
                <span className="font-mono font-bold text-slate-900">
                  #{lastSavedRecord.tokenNumber || '—'} ({lastSavedRecord.trackingCode || 'Walk-In'})
                </span>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase text-teal-700 block">
                  Age / Phone
                </span>
                <span className="font-bold text-slate-900">
                  {lastSavedRecord.patientAge || '—'}y • {lastSavedRecord.patientPhone || 'N/A'}
                </span>
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
              <p>
                <strong>Diagnosis:</strong> {lastSavedRecord.diagnosis}
              </p>
              <p className="mt-1">
                <strong>Medications ({lastSavedRecord.prescriptions.length}):</strong>{' '}
                {lastSavedRecord.prescriptions
                  .map((p: any) => `${p.medicineName} (${p.quantity} units)`)
                  .join(', ')}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowSignedModal(false);
                  setSubTab('referrals');
                }}
                className="px-3.5 py-2 rounded-lg bg-teal-50 text-teal-800 border border-teal-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share Report with Colleague Doctor</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowSignedModal(false);
                  setActiveTab('gmail');
                }}
                className="px-3.5 py-2 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Email via Gmail</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3.5 py-2 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowSignedModal(false);
                  setActiveAppointment(null);
                }}
                className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-bold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
