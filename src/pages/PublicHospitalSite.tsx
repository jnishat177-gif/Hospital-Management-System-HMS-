import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useHospital, PublicSection } from '../context/HospitalContext';
import { HOSPITAL_MEDIA } from '../assets/hospitalMedia';
import { Doctor, Appointment } from '../types/hms';
import {
  Activity,
  Stethoscope,
  Calendar,
  Clock,
  Search,
  CheckCircle2,
  AlertCircle,
  Lock,
  Building2,
  Phone,
  Mail,
  MapPin,
  ArrowRight,
  X,
  UserCheck,
  ShieldCheck,
  FileSearch,
  MessageSquare,
  Copy,
  RefreshCw
} from 'lucide-react';
import {
  getTodayLocalDateStr,
  formatReadableAppointmentDate,
  buildConfirmationDispatch
} from '../utils/appointmentNotifications';

export const PublicHospitalSite: React.FC = () => {
  const {
    departments,
    doctors,
    appointments,
    publicSection,
    setPublicSection,
    preselectedBookingDoctorId,
    setPreselectedBookingDoctorId,
    submitPublicAppointment,
    setActiveTab
  } = useHospital();

  // Find a Doctor filters (PDF Page 4)
  const [filterDept, setFilterDept] = useState<string>('all');
  const [filterDate, setFilterDate] = useState<string>('');
  const [filterTime, setFilterTime] = useState<string>('all');
  const [searchDocQuery, setSearchDocQuery] = useState<string>('');
  const [selectedDoctorModal, setSelectedDoctorModal] = useState<Doctor | null>(null);

  // Appointment Booking Form state (PDF Pages 4-5)
  const initialDoc =
    doctors.find((d) => d.id === preselectedBookingDoctorId) || doctors[0];
  const [bookingPatientName, setBookingPatientName] = useState('');
  const [bookingEmail, setBookingEmail] = useState('');
  const [bookingPhone, setBookingPhone] = useState('');
  const [bookingDept, setBookingDept] = useState<string>(initialDoc?.department || departments[0]?.name || 'Cardiology');
  const [bookingDoctorId, setBookingDoctorId] = useState<string>(initialDoc?.id || doctors[0]?.id || '');
  const [bookingDate, setBookingDate] = useState<string>(() => getTodayLocalDateStr());
  const [bookingTimeSlot, setBookingTimeSlot] = useState<string>(initialDoc?.availableSlots[0] || '09:30 AM');
  const [bookingReason, setBookingReason] = useState('');
  const [isSubmittingBooking, setIsSubmittingBooking] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [submittedConfirmation, setSubmittedConfirmation] = useState<Appointment | null>(null);

  // Appointment Status Tracker
  const [statusQuery, setStatusQuery] = useState('');
  const [liveStatusResults, setLiveStatusResults] = useState<Appointment[] | null>(null);
  const [statusLoading, setStatusLoading] = useState(false);
  const [expandedMsgId, setExpandedMsgId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [contactSent, setContactSent] = useState(false);

  const selectedDayName = useMemo(() => {
    if (!filterDate) return null;
    const d = new Date(`${filterDate}T12:00:00`);
    return d.toLocaleDateString('en-US', { weekday: 'long' });
  }, [filterDate]);

  const allUniqueTimes = useMemo(() => {
    const set = new Set<string>();
    doctors.forEach((d) => d.availableSlots.forEach((s) => set.add(s)));
    return Array.from(set);
  }, [doctors]);

  const filteredDoctors = useMemo(() => {
    return doctors.filter((doc) => {
      const matchesDept = filterDept === 'all' || doc.department === filterDept;
      const matchesDay = !selectedDayName || doc.availableDays.includes(selectedDayName);
      const matchesTime = filterTime === 'all' || doc.availableSlots.includes(filterTime);
      const q = searchDocQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        doc.name.toLowerCase().includes(q) ||
        doc.specialization.toLowerCase().includes(q) ||
        doc.department.toLowerCase().includes(q);
      return matchesDept && matchesDay && matchesTime && matchesSearch;
    });
  }, [doctors, filterDept, selectedDayName, filterTime, searchDocQuery]);

  const deptDoctorsForBooking = useMemo(
    () => doctors.filter((d) => d.department === bookingDept),
    [doctors, bookingDept]
  );

  const activeBookingDoc = useMemo(
    () => doctors.find((d) => d.id === bookingDoctorId) || deptDoctorsForBooking[0] || doctors[0],
    [doctors, bookingDoctorId, deptDoctorsForBooking]
  );

  const jumpToBookWithDoctor = (doc: Doctor) => {
    setPreselectedBookingDoctorId(doc.id);
    setBookingDept(doc.department);
    setBookingDoctorId(doc.id);
    setBookingTimeSlot(doc.availableSlots[0] || '09:30 AM');
    setSubmittedConfirmation(null);
    setBookingError(null);
    setPublicSection('booking');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDepartmentSelect = (deptName: string) => {
    setFilterDept(deptName);
    setPublicSection('doctors');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBookingDepartmentChange = (newDept: string) => {
    setBookingDept(newDept);
    const matchingDocs = doctors.filter((d) => d.department === newDept);
    if (matchingDocs.length > 0) {
      setBookingDoctorId(matchingDocs[0].id);
      setBookingTimeSlot(matchingDocs[0].availableSlots[0] || '');
    }
  };

  const handleBookingDoctorChange = (docId: string) => {
    setBookingDoctorId(docId);
    const found = doctors.find((d) => d.id === docId);
    if (found && found.availableSlots.length > 0) {
      setBookingTimeSlot(found.availableSlots[0]);
    }
  };

  const handlePublicBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBookingError(null);
    if (!bookingPatientName.trim()) {
      setBookingError('Please enter patient full name.');
      return;
    }
    const cleanPhone = bookingPhone.trim();
    const cleanEmail = bookingEmail.trim();
    const hasEmail = Boolean(cleanEmail && cleanEmail.includes('@'));
    if (!hasEmail) {
      setBookingError('Please enter a valid Email Address to receive your confirmation email.');
      return;
    }
    if (!bookingDoctorId || !bookingTimeSlot) {
      setBookingError('Please select an available doctor and time slot.');
      return;
    }

    setIsSubmittingBooking(true);
    const res = await submitPublicAppointment({
      patientName: bookingPatientName,
      patientEmail: cleanEmail,
      patientPhone: cleanPhone || 'Not provided',
      department: bookingDept,
      doctorId: bookingDoctorId,
      appointmentDate: bookingDate,
      timeSlot: bookingTimeSlot,
      reason: bookingReason || 'Specialist consultation'
    });
    setIsSubmittingBooking(false);

    if (!res.success || !res.appointment) {
      setBookingError(res.message);
      return;
    }

    setSubmittedConfirmation(res.appointment);
    setBookingPatientName('');
    setBookingEmail('');
    setBookingPhone('');
    setBookingReason('');
  };

  const fetchLiveStatus = useCallback(async (queryText: string) => {
    setStatusLoading(true);
    try {
      const q = queryText.trim();
      const url = q
        ? `/api/public/appointment-status?q=${encodeURIComponent(q)}`
        : `/api/public/appointment-status?recent=1`;
      const resp = await fetch(url);
      if (resp.ok) {
        const data = await resp.json();
        if (Array.isArray(data.appointments)) {
          setLiveStatusResults(data.appointments);
        }
      }
    } catch {
      // keep local state fallback
    } finally {
      setStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    if (publicSection !== 'status') return;
    const timer = setTimeout(() => {
      void fetchLiveStatus(statusQuery);
    }, 180);
    return () => clearTimeout(timer);
  }, [publicSection, statusQuery, fetchLiveStatus]);

  const statusMatches = useMemo(() => {
    const q = statusQuery.trim().toLowerCase();
    const localMatches = !q
      ? appointments.slice(0, 8)
      : appointments.filter(
          (a) =>
            a.trackingCode.toLowerCase().includes(q) ||
            a.patientName.toLowerCase().includes(q) ||
            (a.patientEmail || '').toLowerCase().includes(q) ||
            a.patientPhone.toLowerCase().includes(q) ||
            a.doctorName.toLowerCase().includes(q)
        );
    if (!liveStatusResults) return localMatches;
    const mergedMap = new Map<string, Appointment>();
    liveStatusResults.forEach((a) => mergedMap.set(a.id, a));
    localMatches.forEach((a) => {
      if (!mergedMap.has(a.id)) mergedMap.set(a.id, a);
    });
    return Array.from(mergedMap.values());
  }, [appointments, statusQuery, liveStatusResults]);

  const navLinks: { id: PublicSection; label: string }[] = [
    { id: 'home', label: 'Home' },
    { id: 'about', label: 'About Us' },
    { id: 'departments', label: 'Departments' },
    { id: 'doctors', label: 'Find a Doctor' },
    { id: 'booking', label: 'Appointment' },
    { id: 'status', label: 'Status' },
    { id: 'contact', label: 'Contact Us' }
  ];

  const renderStatusLabel = (status: Appointment['status']) => {
    if (status === 'pending') {
      return (
        <span className="px-2.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold">
          Pending Confirmation
        </span>
      );
    }
    if (status === 'confirmed') {
      return (
        <span className="px-2.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold">
          Confirmed by Hospital
        </span>
      );
    }
    if (status === 'rejected' || status === 'cancelled') {
      return (
        <span className="px-2.5 py-0.5 rounded bg-rose-100 text-rose-800 border border-rose-200 text-xs font-bold">
          {status === 'rejected' ? 'Declined / Reschedule' : 'Cancelled'}
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 rounded bg-sky-100 text-sky-800 border border-sky-200 text-xs font-bold uppercase">
        {status.replace('-', ' ')}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-[#FAFBFD] text-slate-900 flex flex-col">
      {/* Top Public Header Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Left: Single Clean Brand Lockup */}
          <button
            onClick={() => setPublicSection('home')}
            className="flex items-center gap-2.5 text-left cursor-pointer shrink-0"
          >
            <div className="w-9 h-9 rounded-xl bg-teal-700 flex items-center justify-center text-white">
              <Activity className="w-5 h-5 stroke-[2.4]" />
            </div>
            <span className="font-extrabold text-xl tracking-tight text-slate-900">
              MediPulse
            </span>
          </button>

          {/* Center: Public Navigation Links */}
          <nav className="hidden lg:flex items-center gap-1">
            {navLinks.map((link) => (
              <button
                key={link.id}
                onClick={() => {
                  setPublicSection(link.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  publicSection === link.id
                    ? 'bg-teal-50 text-teal-800 font-semibold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                {link.label}
              </button>
            ))}
          </nav>

          {/* Right Actions: Staff Login CTA */}
          <div className="flex items-center gap-2.5 shrink-0">

            <button
              onClick={() => setActiveTab('staff-login')}
              className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-teal-800 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Staff Login</span>
            </button>
          </div>
        </div>

        {/* Mobile Nav Strip */}
        <div className="lg:hidden border-t border-slate-100 px-3 py-2 flex items-center gap-1.5 overflow-x-auto bg-white">
          {navLinks.map((link) => (
            <button
              key={link.id}
              onClick={() => setPublicSection(link.id)}
              className={`px-3 py-1 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 ${
                publicSection === link.id
                  ? 'bg-teal-700 text-white'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              {link.label}
            </button>
          ))}
        </div>
      </header>

      {/* Main Public Content Viewport */}
      <main className="flex-1">
        {/* ==================== HOME SECTION ==================== */}
        {publicSection === 'home' && (
          <div>
            {/* Hero Banner Section (PDF Page 2) */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-6 space-y-6">
                  <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
                    MediPulse Specialized Medical Center • Dhaka
                  </p>
                  <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-[1.12]">
                    Your Health, Our Priority.
                  </h1>
                  <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                    Find the Right Doctor and Book Your Appointment Easily. Browse verified specialists across every department, check live slot availability, and submit appointment requests in seconds.
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      onClick={() => setPublicSection('doctors')}
                      className="px-6 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-sm flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <Stethoscope className="w-4 h-4" />
                      <span>Find a Doctor</span>
                    </button>
                    <button
                      onClick={() => setPublicSection('booking')}
                      className="px-6 py-3 rounded-xl bg-white hover:bg-slate-50 text-slate-900 border border-slate-300 font-bold text-sm flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <Calendar className="w-4 h-4 text-teal-700" />
                      <span>Book Appointment</span>
                    </button>
                  </div>

                  {/* Clean Structured Metrics Strip */}
                  <div className="pt-6 border-t border-slate-200 grid grid-cols-3 gap-4 max-w-lg">
                    <div>
                      <span className="font-mono text-2xl font-extrabold text-slate-900 block">
                        {doctors.length}
                      </span>
                      <span className="text-xs text-slate-500">Active Specialists</span>
                    </div>
                    <div>
                      <span className="font-mono text-2xl font-extrabold text-slate-900 block">
                        {departments.length}
                      </span>
                      <span className="text-xs text-slate-500">Clinical Departments</span>
                    </div>
                    <div>
                      <span className="font-mono text-2xl font-extrabold text-teal-700 block">
                        ৳700+
                      </span>
                      <span className="text-xs text-slate-500">Transparent OPD Fees</span>
                    </div>
                  </div>
                </div>

                {/* High-Impact 16:9 Architectural Hero Image */}
                <div className="lg:col-span-6">
                  <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white">
                    <img
                      src={HOSPITAL_MEDIA.heroBanner}
                      alt="MediPulse Specialized Medical Center modern outpatient atrium"
                      className="w-full aspect-16/10 object-cover"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Departments Overview Strip (Multiple Doctors per Dept) */}
            <section className="bg-white border-y border-slate-200 py-14">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-teal-700 mb-1">
                      Multi-Specialist Care
                    </p>
                    <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                      Specialized Clinical Departments
                    </h2>
                  </div>
                  <button
                    onClick={() => setPublicSection('departments')}
                    className="text-sm font-bold text-teal-700 hover:text-teal-900 flex items-center gap-1 cursor-pointer"
                  >
                    <span>Explore All Departments</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {departments.map((dept, i) => {
                    const deptDocs = doctors.filter((d) => d.department === dept.name);
                    return (
                      <div
                        key={dept.id}
                        className="p-5 rounded-xl border border-slate-200 bg-[#FAFBFD] hover:border-teal-600 transition-colors flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                            <span className="font-mono font-bold text-teal-700">
                              0{i + 1}.
                            </span>
                            <span className="font-semibold text-slate-700">
                              {deptDocs.length} Doctors Available
                            </span>
                          </div>
                          <h3 className="text-lg font-bold text-slate-900">{dept.name}</h3>
                          <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                            {dept.description}
                          </p>
                        </div>

                        <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between text-xs">
                          <span className="text-slate-500">{dept.floor}</span>
                          <button
                            onClick={() => handleDepartmentSelect(dept.name)}
                            className="font-bold text-teal-700 hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <span>View {deptDocs.length} Doctors</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Quick Workflow Explanation: How Booking & Pharmacy Work */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="p-6 rounded-xl bg-white border border-slate-200 space-y-2">
                  <span className="font-mono text-xs font-bold text-teal-700">STEP 01</span>
                  <h3 className="font-bold text-base text-slate-900">
                    Find Doctor &amp; Request Slot
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Filter specialists by department, day, and time. Submit an online appointment request with zero account signup required.
                  </p>
                </div>
                <div className="p-6 rounded-xl bg-white border border-slate-200 space-y-2">
                  <span className="font-mono text-xs font-bold text-teal-700">STEP 02</span>
                  <h3 className="font-bold text-base text-slate-900">
                    Hospital Confirmation &amp; Care
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Doctor or Reception confirms your request (Pending to Confirmed). Physicians maintain digital Rx &amp; specialist report referrals.
                  </p>
                </div>
                <div className="p-6 rounded-xl bg-white border border-slate-200 space-y-2">
                  <span className="font-mono text-xs font-bold text-teal-700">STEP 03</span>
                  <h3 className="font-bold text-base text-slate-900">
                    Unified Pharmacy Billing (BDT)
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Doctor Fee, Lab Fee, and Medicine Fee are combined at Pharmacy Counter in BD Taka (৳) via bKash, Nagad, Card, or Cash On with full receipt print.
                  </p>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ==================== ABOUT US SECTION ==================== */}
        {publicSection === 'about' && (
          <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
            <div className="p-8 rounded-2xl bg-white border border-slate-200 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 space-y-4">
                <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
                  About MediPulse Medical Center
                </p>
                <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
                  Patient-First Clinical Care Backed by Strict Digital Isolation
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  MediPulse Hospital Management System separates public outpatient discovery from internal hospital staff portals. Visitors freely browse multi-doctor departments, inspect availability, and submit appointment requests, while Doctor, Admin, Reception, and Pharmacy teams work inside authenticated, role-enforced workspaces.
                </p>
                <div className="grid grid-cols-2 gap-4 pt-2 text-xs">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <ShieldCheck className="w-4 h-4 text-teal-700 mb-1" />
                    <span className="font-bold text-slate-900 block">4 Protected Staff Portals</span>
                    <span className="text-slate-500">Doctor, Admin, Reception &amp; Pharmacy RBAC</span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <Building2 className="w-4 h-4 text-teal-700 mb-1" />
                    <span className="font-bold text-slate-900 block">250-Bed Clinical Center</span>
                    <span className="text-slate-500">24 ICU Beds • Integrated Lab &amp; Pharmacy</span>
                  </div>
                </div>
              </div>
              <div className="lg:col-span-5">
                <img
                  src={HOSPITAL_MEDIA.heroBanner}
                  alt="MediPulse Hospital Lobby"
                  className="w-full rounded-xl border border-slate-200 aspect-4/3 object-cover"
                />
              </div>
            </div>
          </section>
        )}

        {/* ==================== DEPARTMENTS SECTION ==================== */}
        {publicSection === 'departments' && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
                Clinical Directory
              </p>
              <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
                Hospital Departments &amp; Multi-Doctor Roster
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Every department is staffed with multiple specialists. Select a department to browse its doctors and book an appointment.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {departments.map((dept) => {
                const deptDocs = doctors.filter((d) => d.department === dept.name);
                return (
                  <div
                    key={dept.id}
                    className="p-6 rounded-xl bg-white border border-slate-200 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="text-xl font-bold text-slate-900">{dept.name}</h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {dept.floor} • {dept.phoneExt} • Head: {dept.headDoctor}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded bg-teal-50 text-teal-800 border border-teal-200 text-xs font-bold whitespace-nowrap">
                        {deptDocs.length} Doctors
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">{dept.description}</p>

                    <div className="space-y-2 pt-2 border-t border-slate-100">
                      {deptDocs.map((doc) => (
                        <div
                          key={doc.id}
                          className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img
                              src={doc.avatar}
                              alt={doc.name}
                              className="w-9 h-9 rounded-lg object-cover border border-slate-200 shrink-0"
                            />
                            <div className="min-w-0">
                              <span className="font-bold text-slate-900 block truncate">
                                {doc.name}
                              </span>
                              <span className="text-[11px] text-slate-500 block truncate">
                                {doc.specialization} • ৳{doc.consultationFee}
                              </span>
                            </div>
                          </div>
                          <button
                            onClick={() => jumpToBookWithDoctor(doc)}
                            className="px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white font-bold text-[11px] shrink-0 cursor-pointer"
                          >
                            Book
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* ==================== FIND A DOCTOR SECTION (PDF Pages 3-4) ==================== */}
        {publicSection === 'doctors' && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
                Specialist Directory
              </p>
              <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
                Find a Doctor
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Filter doctors by department, available day, time slot, or name. Each department offers multiple specialists.
              </p>
            </div>

            {/* Filter Controls (PDF Page 4: Department, Date, Available Time, Search Doctor) */}
            <div className="p-4 rounded-xl bg-white border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Select Department
                </label>
                <select
                  value={filterDept}
                  onChange={(e) => setFilterDept(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 font-medium focus:outline-hidden focus:border-teal-600"
                >
                  <option value="all">All Departments ({doctors.length} Doctors)</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.name}>
                      {d.name} ({doctors.filter((doc) => doc.department === d.name).length})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Select Date {selectedDayName ? `(${selectedDayName})` : ''}
                </label>
                <input
                  type="date"
                  value={filterDate}
                  onChange={(e) => setFilterDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 font-mono focus:outline-hidden focus:border-teal-600"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Select Available Time
                </label>
                <select
                  value={filterTime}
                  onChange={(e) => setFilterTime(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 font-mono focus:outline-hidden focus:border-teal-600"
                >
                  <option value="all">Any Time Slot</option>
                  {allUniqueTimes.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Search Doctor
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={searchDocQuery}
                    onChange={(e) => setSearchDocQuery(e.target.value)}
                    placeholder="Doctor name or specialty..."
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 focus:outline-hidden focus:border-teal-600"
                  />
                </div>
              </div>
            </div>

            {/* Doctors Grid */}
            {filteredDoctors.length === 0 ? (
              <div className="p-10 rounded-xl bg-white border border-slate-200 text-center space-y-2">
                <p className="font-bold text-slate-800">No doctors match your selected filters.</p>
                <button
                  onClick={() => {
                    setFilterDept('all');
                    setFilterDate('');
                    setFilterTime('all');
                    setSearchDocQuery('');
                  }}
                  className="px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-bold cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredDoctors.map((doc) => {
                  const isAvailable = doc.status !== 'off-duty';
                  return (
                    <div
                      key={doc.id}
                      className="p-5 rounded-xl bg-white border border-slate-200 flex flex-col justify-between space-y-4"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start gap-3">
                          <img
                            src={doc.avatar}
                            alt={doc.name}
                            className="w-14 h-14 rounded-xl object-cover border border-slate-200 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="font-bold text-base text-slate-900 truncate">
                                {doc.name}
                              </h3>
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                                  isAvailable
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-slate-200 text-slate-700'
                                }`}
                              >
                                {isAvailable ? 'Available' : 'Unavailable'}
                              </span>
                            </div>
                            <p className="text-xs font-semibold text-teal-700">
                              {doc.specialization}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {doc.department} • {doc.qualification}
                            </p>
                          </div>
                        </div>

                        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-slate-500 font-medium">Available Days:</span>
                            <span className="text-slate-800 font-semibold text-right">
                              {doc.availableDays.join(', ')}
                            </span>
                          </div>
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-slate-500 font-medium">Available Time:</span>
                            <span className="font-mono text-slate-800 font-semibold text-right">
                              {doc.availableSlots[0]} – {doc.availableSlots[doc.availableSlots.length - 1]}
                            </span>
                          </div>
                          <div className="flex items-center justify-between pt-1 border-t border-slate-200">
                            <span className="text-slate-500 font-medium">Consultation Fee:</span>
                            <span className="font-mono font-extrabold text-slate-900">
                              ৳{doc.consultationFee} BDT
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          onClick={() => setSelectedDoctorModal(doc)}
                          className="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                        >
                          Doctor Details
                        </button>
                        <button
                          onClick={() => jumpToBookWithDoctor(doc)}
                          disabled={!isAvailable}
                          className="flex-1 px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Calendar className="w-3.5 h-3.5" />
                          <span>Book Appointment</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* ==================== APPOINTMENT BOOKING SECTION (PDF Pages 4-5) ==================== */}
        {publicSection === 'booking' && (
          <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="mb-6">
              <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
                Online Appointment Request
              </p>
              <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
                Book an Appointment
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Submitted requests begin with Status: Pending Confirmation until verified by Doctor or Reception.
              </p>
            </div>

            {submittedConfirmation ? (
              <div className="p-8 rounded-2xl bg-white border border-amber-300 space-y-6">
                <div className="flex items-start gap-3">
                  <Clock className="w-8 h-8 text-amber-600 shrink-0" />
                  <div>
                    <h3 className="text-xl font-extrabold text-slate-900">
                      Appointment Request Submitted (Pending Confirmation)
                    </h3>
                    <p className="text-xs text-slate-600 mt-1">
                      Confirmation Email is <strong>NOT sent immediately</strong>. Hospital Reception or your assigned Doctor will verify and confirm your request first.
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1.5">
                  <p className="font-bold flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
                    <span>Next Steps &amp; Email Confirmation</span>
                  </p>
                  <p>
                    Your confirmation email will be sent to{' '}
                    <span className="font-mono font-bold">{submittedConfirmation.patientEmail}</span>{' '}
                    only after Hospital Reception or <strong>{submittedConfirmation.doctorName}</strong> approves this booking.
                  </p>
                </div>

                <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-slate-500 block">Tracking Reference</span>
                    <span className="font-mono font-extrabold text-base text-teal-800">
                      {submittedConfirmation.trackingCode}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Status</span>
                    <div className="mt-1">{renderStatusLabel(submittedConfirmation.status)}</div>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Doctor</span>
                    <span className="font-bold text-slate-900">{submittedConfirmation.doctorName}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Department</span>
                    <span className="font-bold text-slate-900">{submittedConfirmation.department}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Scheduled Date</span>
                    <span className="font-mono font-bold text-slate-900">
                      {formatReadableAppointmentDate(submittedConfirmation.appointmentDate)} ({submittedConfirmation.appointmentDate})
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Time</span>
                    <span className="font-mono font-bold text-slate-900">
                      {submittedConfirmation.timeSlot}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Patient Name</span>
                    <span className="font-bold text-slate-900">
                      {submittedConfirmation.patientName}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Consultation Fee</span>
                    <span className="font-mono font-bold text-slate-900">
                      ৳{submittedConfirmation.fee} BDT (Payable at Hospital/Pharmacy Counter)
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => {
                      setStatusQuery(submittedConfirmation.trackingCode);
                      setPublicSection('status');
                    }}
                    className="px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileSearch className="w-4 h-4" />
                    <span>Track Appointment Status</span>
                  </button>
                  <button
                    onClick={() => setSubmittedConfirmation(null)}
                    className="px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold cursor-pointer"
                  >
                    Book Another Appointment
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handlePublicBookingSubmit}
                className="p-6 sm:p-8 rounded-2xl bg-white border border-slate-200 space-y-5 text-xs"
              >
                {bookingError && (
                  <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{bookingError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1.5">
                      Patient Name <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={bookingPatientName}
                      onChange={(e) => setBookingPatientName(e.target.value)}
                      placeholder="e.g. Tanvirul Hasan"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-hidden focus:border-teal-600 text-sm"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1.5">
                      Email Address (For Confirmation Email) <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="email"
                      required
                      value={bookingEmail}
                      onChange={(e) => setBookingEmail(e.target.value)}
                      placeholder="patient@example.com"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-hidden focus:border-teal-600 text-sm"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1.5">
                      Mobile Number (Contact Phone)
                    </label>
                    <input
                      type="tel"
                      value={bookingPhone}
                      onChange={(e) => setBookingPhone(e.target.value)}
                      placeholder="+880 17XX-XXXXXX"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-hidden focus:border-teal-600 font-mono text-sm"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1.5">
                      Select Department <span className="text-rose-600">*</span>
                    </label>
                    <select
                      value={bookingDept}
                      onChange={(e) => handleBookingDepartmentChange(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white focus:outline-hidden focus:border-teal-600 text-sm font-medium"
                    >
                      {departments.map((d) => (
                        <option key={d.id} value={d.name}>
                          {d.name} ({doctors.filter((doc) => doc.department === d.name).length} Doctors)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1.5">
                      Select Doctor <span className="text-rose-600">*</span>
                    </label>
                    <select
                      value={bookingDoctorId}
                      onChange={(e) => handleBookingDoctorChange(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white focus:outline-hidden focus:border-teal-600 text-sm font-medium"
                    >
                      {deptDoctorsForBooking.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name} — ৳{d.consultationFee} ({d.status === 'off-duty' ? 'Unavailable' : 'Available'})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1.5">
                      Appointment Date <span className="text-rose-600">*</span>
                    </label>
                      <input
                        type="date"
                        required
                        min={getTodayLocalDateStr()}
                        value={bookingDate}
                        onChange={(e) => setBookingDate(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 font-mono text-sm focus:outline-hidden focus:border-teal-600"
                      />
                  </div>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1.5">
                    Available Time Slot <span className="text-rose-600">*</span>
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(activeBookingDoc?.availableSlots || []).map((slot) => {
                      const isBooked = appointments.some(
                        (a) =>
                          a.doctorId === activeBookingDoc.id &&
                          a.appointmentDate === bookingDate &&
                          a.timeSlot === slot &&
                          a.status !== 'cancelled' &&
                          a.status !== 'rejected'
                      );
                      return (
                        <button
                          key={slot}
                          type="button"
                          disabled={isBooked}
                          onClick={() => setBookingTimeSlot(slot)}
                          className={`py-2 px-3 rounded-lg border font-mono text-xs font-bold transition-colors cursor-pointer ${
                            isBooked
                              ? 'bg-slate-100 text-slate-400 border-slate-200 line-through cursor-not-allowed'
                              : bookingTimeSlot === slot
                                ? 'bg-teal-700 text-white border-teal-700'
                                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          {slot} {isBooked ? '(Booked)' : ''}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1.5">
                    Appointment Reason
                  </label>
                  <textarea
                    rows={3}
                    value={bookingReason}
                    onChange={(e) => setBookingReason(e.target.value)}
                    placeholder="Briefly describe symptoms or consultation purpose..."
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-hidden focus:border-teal-600 text-sm"
                  />
                </div>

                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <p className="text-[11px] leading-relaxed">
                    <strong>Pending Review Notice:</strong> Online appointments remain <strong>Pending</strong> until Hospital Reception or your assigned Doctor approves them. A confirmation email is sent automatically to your inbox once approved.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <span className="text-slate-500 block">Selected Specialist &amp; Fee</span>
                    <span className="font-bold text-slate-900 text-sm">
                      {activeBookingDoc?.name} ({activeBookingDoc?.department}) —{' '}
                      <span className="font-mono text-teal-800">
                        ৳{activeBookingDoc?.consultationFee || 1000} BDT
                      </span>
                    </span>
                  </div>
                  <button
                    type="submit"
                    disabled={isSubmittingBooking}
                    className="px-6 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-sm flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <Clock className="w-4 h-4" />
                    <span>
                      {isSubmittingBooking ? 'Submitting Request...' : 'Submit Appointment Request'}
                    </span>
                  </button>
                </div>
              </form>
            )}
          </section>
        )}

        {/* ==================== APPOINTMENT STATUS CHECK SECTION (PDF Page 13) ==================== */}
        {publicSection === 'status' && (
          <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
                Real-Time Request Tracker
              </p>
              <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
                Appointment Status &amp; Confirmation Email
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Search by Reference ID (e.g. MP-2026-105), Patient Name, Email, or Phone. Confirmation Email appears once Reception or your Doctor confirms the appointment.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-white border border-slate-200 flex items-center gap-3">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={statusQuery}
                onChange={(e) => setStatusQuery(e.target.value)}
                placeholder="Enter Reference Code (MP-2026-105), Patient Name, Email, or Phone..."
                className="flex-1 text-sm bg-transparent focus:outline-hidden"
              />
              <button
                type="button"
                onClick={() => void fetchLiveStatus(statusQuery)}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${statusLoading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-bold">
                      <th className="py-3 px-4">Reference</th>
                      <th className="py-3 px-4">Patient</th>
                      <th className="py-3 px-4">Doctor &amp; Department</th>
                      <th className="py-3 px-4">Appointment Schedule</th>
                      <th className="py-3 px-4">Status &amp; Notification</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {statusMatches.map((a) => {
                      const isConfirmedLike =
                        a.status === 'confirmed' ||
                        a.status === 'checked-in' ||
                        a.status === 'in-consultation' ||
                        a.status === 'completed';
                      const dispatch =
                        isConfirmedLike
                          ? a.confirmationDispatch ||
                            buildConfirmationDispatch({
                              appointment: a,
                              confirmedBy: a.reviewedBy || 'MediPulse Reception',
                              channel: a.confirmationChannel
                            })
                          : null;
                      const isExpanded = expandedMsgId === a.id;

                      return (
                        <React.Fragment key={a.id}>
                          <tr className="hover:bg-slate-50">
                            <td className="py-3.5 px-4 font-mono font-bold text-teal-800">
                              {a.trackingCode}
                            </td>
                            <td className="py-3.5 px-4">
                              <span className="font-semibold text-slate-900 block">
                                {a.patientName}
                              </span>
                              <span className="text-[11px] font-mono text-slate-500">
                                {a.patientPhone}
                              </span>
                            </td>
                            <td className="py-3.5 px-4">
                              <span className="font-bold text-slate-800 block">{a.doctorName}</span>
                              <span className="text-slate-500">{a.department}</span>
                            </td>
                            <td className="py-3.5 px-4">
                              <span className="font-mono text-slate-700 block font-semibold">
                                {formatReadableAppointmentDate(a.appointmentDate)} • {a.timeSlot}
                              </span>
                              <span className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                {isConfirmedLike
                                  ? 'Confirmed — Ready for OPD Check-Up'
                                  : 'Awaiting Hospital Confirmation'}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 space-y-1.5">
                              <div>{renderStatusLabel(a.status)}</div>
                              {a.status === 'pending' && (
                                <p className="text-[11px] text-amber-700 font-medium">
                                  Confirmation email held until Reception or Doctor approves.
                                </p>
                              )}
                              {dispatch && (
                                <button
                                  type="button"
                                  onClick={() => setExpandedMsgId(isExpanded ? null : a.id)}
                                  className="px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <MessageSquare className="w-3 h-3" />
                                  <span>
                                    {isExpanded ? 'Hide Confirmation Email' : 'View Confirmation Email'}
                                  </span>
                                </button>
                              )}
                            </td>
                          </tr>
                          {dispatch && isExpanded && (
                            <tr className="bg-emerald-50/40">
                              <td colSpan={5} className="p-4 border-t border-emerald-200 space-y-3">
                                {dispatch.deliveryNote && (
                                  <div
                                    className={`p-3 rounded-xl border text-[11px] flex items-start gap-2 mb-3 ${
                                      dispatch.emailDeliveryStatus === 'failed'
                                        ? 'bg-rose-50 border-rose-200 text-rose-900'
                                        : dispatch.deliveryMode === 'webhook-dispatched'
                                          ? 'bg-emerald-100/70 border-emerald-300 text-emerald-950'
                                          : 'bg-amber-50 border-amber-300 text-amber-950'
                                    }`}
                                  >
                                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                                    <span>{dispatch.deliveryNote}</span>
                                  </div>
                                )}
                                <div className="p-4 bg-white rounded-xl border border-sky-200 space-y-2">
                                  <div className="flex items-center justify-between gap-2 flex-wrap">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className="font-bold text-sky-900 flex items-center gap-1.5">
                                        <Mail className="w-3.5 h-3.5" />
                                        Email Confirmation ({dispatch.emailRecipient || a.patientEmail || 'No email provided'})
                                      </span>
                                      <span
                                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                          dispatch.emailDeliveryStatus === 'sent'
                                            ? 'bg-emerald-100 text-emerald-800'
                                            : dispatch.emailDeliveryStatus === 'failed'
                                              ? 'bg-rose-100 text-rose-800'
                                              : 'bg-amber-100 text-amber-800'
                                        }`}
                                      >
                                        {dispatch.emailDeliveryStatus === 'sent'
                                          ? 'Sent to Email Inbox'
                                          : dispatch.emailDeliveryStatus === 'failed'
                                            ? 'Gateway Failed'
                                            : 'Tracker Preview (Needs .env SMTP/API)'}
                                      </span>
                                    </div>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const fullEmail = `Subject: ${dispatch.emailSubject}\n\n${dispatch.emailBody}`;
                                          navigator.clipboard?.writeText(fullEmail);
                                          setCopiedId(`email-${a.id}`);
                                          setTimeout(() => setCopiedId(null), 2000);
                                        }}
                                        className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                                      >
                                        <Copy className="w-3 h-3" />
                                        <span>{copiedId === `email-${a.id}` ? 'Copied' : 'Copy Email'}</span>
                                      </button>
                                    </div>
                                    <div className="text-[11px] leading-relaxed text-slate-800 bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-2">
                                      <p className="font-bold text-slate-900 border-b border-slate-200 pb-1">
                                        Subject: {dispatch.emailSubject}
                                      </p>
                                      <pre className="whitespace-pre-wrap font-sans">
                                        {dispatch.emailBody}
                                      </pre>
                                    </div>
                                  </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* ==================== CONTACT US SECTION (PDF Page 13) ==================== */}
        {publicSection === 'contact' && (
          <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
                24/7 Hospital Support
              </p>
              <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
                Contact Us
              </h2>
              <div className="space-y-3 text-sm text-slate-600 pt-2">
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-teal-700 shrink-0 mt-1" />
                  <span>
                    MediPulse Specialized Medical Center, House 45, Satmasjid Road, Dhanmondi, Dhaka-1209
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <Phone className="w-4 h-4 text-teal-700 shrink-0" />
                  <span className="font-mono font-semibold text-slate-800">
                    +880 1711-MEDIPULSE (10612 Emergency)
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="w-4 h-4 text-teal-700 shrink-0" />
                  <span>care@medipulse.org</span>
                </div>
                <div className="flex items-center gap-3">
                  <Clock className="w-4 h-4 text-teal-700 shrink-0" />
                  <span>OPD Hours: 08:30 AM – 09:00 PM • Pharmacy &amp; ER: 24/7</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 p-6 rounded-2xl bg-white border border-slate-200">
              {contactSent ? (
                <div className="py-10 text-center space-y-2">
                  <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                  <h3 className="font-bold text-slate-900">Inquiry Received</h3>
                  <p className="text-xs text-slate-600">
                    Our hospital help desk will respond shortly.
                  </p>
                  <button
                    onClick={() => setContactSent(false)}
                    className="mt-3 px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setContactSent(true);
                  }}
                  className="space-y-4 text-xs"
                >
                  <h3 className="font-bold text-base text-slate-900">Send an Inquiry</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      placeholder="Your Full Name"
                      className="px-3.5 py-2.5 rounded-lg border border-slate-300"
                    />
                    <input
                      type="tel"
                      required
                      placeholder="Phone Number (+880...)"
                      className="px-3.5 py-2.5 rounded-lg border border-slate-300 font-mono"
                    />
                  </div>
                  <textarea
                    rows={4}
                    required
                    placeholder="How can our clinical desk help you?"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300"
                  />
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs cursor-pointer"
                  >
                    Submit Message
                  </button>
                </form>
              )}
            </div>
          </section>
        )}
      </main>

      {/* Operational Footer */}
      <footer className="bg-slate-900 text-slate-300 border-t border-slate-800 py-8 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 text-xs">
          <div>
            <span className="font-extrabold text-white text-sm">
              MediPulse Hospital Management System
            </span>
            <p className="text-slate-400 mt-1">
              Developed by Nishat Jahan Dipu (18356), Jannatul Ferdoush Anjum (18317), &amp; MD. Zahid Hossain (18099) • Supervisor: Mustakim Billah Bedar, Asst. Prof., Dept. of CSE
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => setActiveTab('staff-login')}
              className="px-3 py-1.5 rounded bg-teal-600 hover:bg-teal-500 text-white font-bold cursor-pointer"
            >
              Staff Login
            </button>
          </div>
        </div>
      </footer>

      {/* Doctor Details Modal */}
      {selectedDoctorModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 border border-slate-200 space-y-4">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3.5">
                <img
                  src={selectedDoctorModal.avatar}
                  alt={selectedDoctorModal.name}
                  className="w-16 h-16 rounded-xl object-cover border border-slate-200"
                />
                <div>
                  <h3 className="font-extrabold text-lg text-slate-900">
                    {selectedDoctorModal.name}
                  </h3>
                  <p className="text-xs font-semibold text-teal-700">
                    {selectedDoctorModal.specialization}
                  </p>
                  <p className="text-xs text-slate-500">
                    {selectedDoctorModal.qualification}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedDoctorModal(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              {selectedDoctorModal.bio}
            </p>

            <div className="grid grid-cols-2 gap-3 text-xs p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div>
                <span className="text-slate-500 block">Department</span>
                <span className="font-bold text-slate-900">{selectedDoctorModal.department}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Room / Chamber</span>
                <span className="font-bold text-slate-900">{selectedDoctorModal.roomNumber}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Experience</span>
                <span className="font-bold text-slate-900">{selectedDoctorModal.experienceYears} Years</span>
              </div>
              <div>
                <span className="text-slate-500 block">Consultation Fee</span>
                <span className="font-mono font-extrabold text-teal-800">
                  ৳{selectedDoctorModal.consultationFee} BDT
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setSelectedDoctorModal(null)}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Close
              </button>
              <button
                onClick={() => {
                  const d = selectedDoctorModal;
                  setSelectedDoctorModal(null);
                  jumpToBookWithDoctor(d);
                }}
                className="px-5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Book with {selectedDoctorModal.name}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
