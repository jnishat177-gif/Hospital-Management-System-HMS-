import React, { useState, useRef } from 'react';
import { useHospital } from '../context/HospitalContext';
import { getDoctorPassword } from '../data/mockData';
import {
  Activity,
  Stethoscope,
  ShieldAlert,
  ClipboardList,
  Pill,
  ArrowLeft,
  Lock,
  AlertCircle,
  KeyRound,
  CheckCircle2,
  Eye,
  EyeOff,
  Search
} from 'lucide-react';

type PortalOption = 'doctor' | 'admin' | 'receptionist' | 'pharmacist';

export const StaffLoginPortal: React.FC = () => {
  const { loginStaff, doctors, appointments, staffAccounts, setActiveTab } = useHospital();

  const [selectedPortal, setSelectedPortal] = useState<PortalOption>('doctor');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [doctorSearch, setDoctorSearch] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const passwordInputRef = useRef<HTMLInputElement>(null);

  const portals: {
    id: PortalOption;
    title: string;
    destination: string;
    subtitle: string;
    icon: typeof Stethoscope;
    accentClass: string;
  }[] = [
    {
      id: 'doctor',
      title: 'Doctor Login',
      destination: 'Doctor Dashboard',
      subtitle: 'Login with Doctor Name & Password for Isolated Patient Access',
      icon: Stethoscope,
      accentClass: 'border-teal-600 bg-teal-50/70 text-teal-900'
    },
    {
      id: 'admin',
      title: 'Admin Login',
      destination: 'Admin Dashboard',
      subtitle: 'Doctors, Departments, Free-Doctor Reassignment & Audit Logs',
      icon: ShieldAlert,
      accentClass: 'border-slate-900 bg-slate-100 text-slate-900'
    },
    {
      id: 'receptionist',
      title: 'Reception Login',
      destination: 'Reception Dashboard',
      subtitle: 'Approve Requests, Check-In, Walk-Ins & Live Queue',
      icon: ClipboardList,
      accentClass: 'border-sky-600 bg-sky-50/70 text-sky-900'
    },
    {
      id: 'pharmacist',
      title: 'Pharmacy Login',
      destination: 'Pharmacy Dashboard',
      subtitle: 'Stock, Dispense Rx, BDT Billing & Receipt Print',
      icon: Pill,
      accentClass: 'border-emerald-600 bg-emerald-50/70 text-emerald-900'
    }
  ];

  const activeConfig = portals.find((p) => p.id === selectedPortal)!;

  const filteredDoctors = doctors.filter((doc) => {
    const q = doctorSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      doc.name.toLowerCase().includes(q) ||
      doc.department.toLowerCase().includes(q) ||
      doc.specialization.toLowerCase().includes(q)
    );
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsLoading(true);
    const res = await loginStaff(identifier, password, selectedPortal);
    setIsLoading(false);
    if (!res.success) {
      setErrorMsg(res.error || 'Authentication failed.');
    }
  };

  const selectDoctorForLogin = (docName: string, docPassword: string) => {
    setSelectedPortal('doctor');
    setIdentifier(docName);
    setPassword(docPassword);
    setErrorMsg(null);
    setTimeout(() => passwordInputRef.current?.focus(), 50);
  };

  const quickFillDemo = (email: string, pwd: string, role: PortalOption) => {
    setSelectedPortal(role);
    setIdentifier(email);
    setPassword(pwd);
    setErrorMsg(null);
    setTimeout(() => passwordInputRef.current?.focus(), 50);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Bar */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-700 text-white flex items-center justify-center">
              <Activity className="w-5 h-5" />
            </div>
            <span className="font-extrabold text-lg text-slate-900 tracking-tight">
              MediPulse
            </span>
          </div>

          <button
            onClick={() => setActiveTab('public')}
            className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Public Hospital Website</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-teal-700">
            <Lock className="w-3.5 h-3.5" />
            <span>Central Staff Authentication System</span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            MediPulse – Staff Portal
          </h1>
          <p className="text-sm text-slate-600">
            Select your authorized department and authenticate with your Name / ID &amp; Password
          </p>
        </div>

        {/* 4 Separated Portal Selector Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {portals.map((portal) => {
            const Icon = portal.icon;
            const isSelected = selectedPortal === portal.id;
            return (
              <button
                key={portal.id}
                type="button"
                onClick={() => {
                  setSelectedPortal(portal.id);
                  setErrorMsg(null);
                }}
                className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                  isSelected
                    ? `${portal.accentClass} ring-2 ring-teal-500/20`
                    : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                      isSelected ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  {isSelected && <CheckCircle2 className="w-4 h-4 text-teal-700" />}
                </div>
                <h2 className="font-bold text-sm text-slate-900">{portal.title}</h2>
                <p className="text-[11px] font-semibold text-teal-700 mt-0.5">
                  → {portal.destination}
                </p>
                <p className="text-[11px] text-slate-500 mt-1.5 leading-snug">
                  {portal.subtitle}
                </p>
              </button>
            );
          })}
        </div>

        {/* Central Auth Credential Card + Full Hospital Doctor / Staff Directory */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Login Form */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-6 p-6 sm:p-8 rounded-2xl bg-white border border-slate-200 space-y-5"
          >
            <div className="border-b border-slate-100 pb-4">
              <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700 block">
                Role-Restricted Portal Entry
              </span>
              <h3 className="text-xl font-extrabold text-slate-900 mt-0.5">
                {activeConfig.title} ({activeConfig.destination})
              </h3>
            </div>

            {errorMsg && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="font-medium">{errorMsg}</span>
              </div>
            )}

            <div className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1.5">
                  {selectedPortal === 'doctor'
                    ? 'Doctor Name, Staff ID, or Email'
                    : 'Staff Name, Staff ID, or Official Email'}
                </label>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={
                    selectedPortal === 'doctor'
                      ? 'e.g. Dr. Elena Rostova, DOC-205, or elena.rostova@medipulse.org'
                      : 'e.g. admin@medipulse.org or ADM-101'
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-hidden focus:border-teal-600"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    ref={passwordInputRef}
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      selectedPortal === 'doctor'
                        ? "Enter doctor's individual password (e.g. marcusdoc121)"
                        : 'Enter staff password...'
                    }
                    className="w-full px-3.5 py-2.5 pr-10 rounded-lg border border-slate-300 text-sm focus:outline-hidden focus:border-teal-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 rounded-xl bg-slate-900 hover:bg-teal-800 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <KeyRound className="w-4 h-4" />
              <span>
                {isLoading
                  ? 'Verifying Credentials...'
                  : `Sign In to ${activeConfig.destination}`}
              </span>
            </button>

            <p className="text-[11px] text-slate-500 leading-relaxed pt-1">
              <strong>Isolation Policy:</strong> Each doctor logs in individually with their Name &amp; Password and can only check or accept their own assigned patients. Only Admin can reassign a patient to another free doctor.
            </p>
          </form>

          {/* Right Panel: ALL Doctors when Doctor Portal selected, plus Non-Doctor Staff */}
          <div className="lg:col-span-6 p-6 rounded-2xl bg-white border border-slate-200 space-y-4 text-xs">
            {selectedPortal === 'doctor' ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-extrabold text-sm text-slate-900">
                      All Hospital Doctors ({doctors.length})
                    </h4>
                    <p className="text-slate-500 mt-0.5">
                      Click any doctor to fill their <strong>Name</strong> &amp; unique <strong>Password</strong> (e.g. <span className="font-mono font-bold text-teal-700">marcusdoc121</span>).
                    </p>
                  </div>
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    value={doctorSearch}
                    onChange={(e) => setDoctorSearch(e.target.value)}
                    placeholder="Search doctor name or department..."
                    className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs focus:outline-hidden focus:border-teal-600"
                  />
                </div>

                <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                  {filteredDoctors.map((doc) => {
                    const isSelectedDoc =
                      identifier.trim().toLowerCase() === doc.name.toLowerCase();
                    const docPwd = getDoctorPassword(doc.id, doc.name, staffAccounts);
                    const docAppts = appointments.filter(
                      (a) => a.doctorId === doc.id && a.status !== 'rejected'
                    );
                    const pendingCount = docAppts.filter((a) => a.status === 'pending').length;
                    const activeCount = docAppts.filter(
                      (a) => a.status !== 'pending' && a.status !== 'completed'
                    ).length;

                    return (
                      <button
                        key={doc.id}
                        type="button"
                        onClick={() => selectDoctorForLogin(doc.name, docPwd)}
                        className={`w-full p-2.5 rounded-xl border text-left cursor-pointer transition-colors ${
                          isSelectedDoc
                            ? 'border-teal-600 bg-teal-50/70'
                            : 'border-slate-200 hover:border-teal-500 bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-900">{doc.name}</span>
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                docAppts.length > 0
                                  ? 'bg-sky-100 text-sky-800'
                                  : 'bg-slate-200 text-slate-600'
                              }`}
                            >
                              {docAppts.length > 0
                                ? `${docAppts.length} Patient${docAppts.length > 1 ? 's' : ''} (${activeCount} Active • ${pendingCount} Pending)`
                                : '0 Patients'}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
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
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-500 mt-1">
                          <span>
                            {doc.department} • {doc.roomNumber}
                          </span>
                          <span className="font-mono font-bold text-teal-800">
                            Name: {doc.name} • Pass: {docPwd}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <>
                <div>
                  <h4 className="font-extrabold text-sm text-slate-900">
                    Authorized Administrative &amp; Counter Staff
                  </h4>
                  <p className="text-slate-500 mt-1 leading-relaxed">
                    Click an account to pre-fill ID/email &amp; password, then press Sign In. Cross-role login and wrong passwords are blocked &amp; audited.
                  </p>
                </div>

                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => quickFillDemo('admin@medipulse.org', 'admin@2026', 'admin')}
                    className="w-full p-3 rounded-xl border border-slate-200 hover:border-teal-500 bg-slate-50 text-left cursor-pointer"
                  >
                    <div className="flex justify-between font-bold text-slate-900">
                      <span>Admin — Dr. Evelyn Reed</span>
                      <span className="font-mono text-slate-700">ADM-101</span>
                    </div>
                    <span className="text-[11px] text-slate-500 font-mono">
                      admin@medipulse.org • Pass: admin@2026
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => quickFillDemo('reception@medipulse.org', 'rec123', 'receptionist')}
                    className="w-full p-3 rounded-xl border border-slate-200 hover:border-teal-500 bg-slate-50 text-left cursor-pointer"
                  >
                    <div className="flex justify-between font-bold text-slate-900">
                      <span>Reception — Emily Watson</span>
                      <span className="font-mono text-sky-700">REC-301</span>
                    </div>
                    <span className="text-[11px] text-slate-500 font-mono">
                      reception@medipulse.org • Pass: rec123
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => quickFillDemo('pharmacy@medipulse.org', 'phm123', 'pharmacist')}
                    className="w-full p-3 rounded-xl border border-slate-200 hover:border-teal-500 bg-slate-50 text-left cursor-pointer"
                  >
                    <div className="flex justify-between font-bold text-slate-900">
                      <span>Pharmacy — Kamrul Hasan</span>
                      <span className="font-mono text-emerald-700">PHM-401</span>
                    </div>
                    <span className="text-[11px] text-slate-500 font-mono">
                      pharmacy@medipulse.org • Pass: phm123
                    </span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
