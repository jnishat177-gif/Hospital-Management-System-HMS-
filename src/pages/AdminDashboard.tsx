import React, { useState } from 'react';
import { useHospital } from '../context/HospitalContext';
import { StatCard } from '../components/StatCard';
import { RealtimeQueueBoard } from '../components/RealtimeQueueBoard';
import {
  Users,
  Stethoscope,
  Calendar,
  Bed,
  Plus,
  Search,
  Building2,
  Trash2,
  Edit3,
  UserCog,
  ShieldCheck,
  Activity,
  CheckCircle2,
  AlertCircle,
  ArrowRightLeft
} from 'lucide-react';
import { Doctor } from '../types/hms';

type AdminSubTab = 'overview' | 'doctors' | 'reassign' | 'departments' | 'staff' | 'audit';

export const AdminDashboard: React.FC = () => {
  const {
    doctors,
    departments,
    patients,
    appointments,
    invoices,
    staffAccounts,
    auditLogs,
    hospitalMetrics,
    addDoctor,
    updateDoctor,
    deleteDoctor,
    updateDoctorSchedule,
    addDepartment,
    deleteDepartment,
    createStaffAccount,
    toggleStaffActive,
    reassignAppointmentByAdmin
  } = useHospital();

  const [subTab, setSubTab] = useState<AdminSubTab>('overview');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDeptFilter, setSelectedDeptFilter] = useState<string>('all');

  // Add / Edit Doctor Modal
  const [showDoctorModal, setShowDoctorModal] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState<Doctor | null>(null);
  const [docName, setDocName] = useState('');
  const [docEmail, setDocEmail] = useState('');
  const [docSpec, setDocSpec] = useState('');
  const [docQual, setDocQual] = useState('MBBS, FCPS');
  const [docDept, setDocDept] = useState(departments[0]?.name || 'Cardiology');
  const [docFee, setDocFee] = useState(1000);
  const [docRoom, setDocRoom] = useState('Suite 305');
  const [docExp, setDocExp] = useState(8);

  // Add Department state
  const [newDeptName, setNewDeptName] = useState('');
  const [newDeptHead, setNewDeptHead] = useState('');
  const [newDeptFloor, setNewDeptFloor] = useState('');
  const [newDeptDesc, setNewDeptDesc] = useState('');

  // Admin-Only Staff Account Creation state (PDF Page 14)
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPwd, setStaffPwd] = useState('');
  const [staffRole, setStaffRole] = useState<'receptionist' | 'pharmacist' | 'doctor' | 'admin'>('receptionist');
  const [staffDept, setStaffDept] = useState('Front Desk & Triage');
  const [staffFeedback, setStaffFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  // Admin-Only Free Doctor Reassignment State
  const [reassignTargets, setReassignTargets] = useState<Record<string, string>>({});
  const [reassignReasons, setReassignReasons] = useState<Record<string, string>>({});
  const [reassignFeedback, setReassignFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const totalRevenueBdt = invoices
    .filter((i) => i.status === 'paid')
    .reduce((acc, i) => acc + i.totalAmount, 0);

  const filteredDoctors = doctors.filter((doc) => {
    const matchesSearch =
      doc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doc.specialization.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDept = selectedDeptFilter === 'all' || doc.department === selectedDeptFilter;
    return matchesSearch && matchesDept;
  });

  const openNewDoctorModal = () => {
    setEditingDoctor(null);
    setDocName('');
    setDocEmail('');
    setDocSpec('');
    setDocQual('MBBS, MD');
    setDocDept(departments[0]?.name || 'Cardiology');
    setDocFee(1000);
    setDocRoom('OPD Suite 305');
    setDocExp(7);
    setShowDoctorModal(true);
  };

  const openEditDoctorModal = (doc: Doctor) => {
    setEditingDoctor(doc);
    setDocName(doc.name);
    setDocEmail(doc.email);
    setDocSpec(doc.specialization);
    setDocQual(doc.qualification);
    setDocDept(doc.department);
    setDocFee(doc.consultationFee);
    setDocRoom(doc.roomNumber);
    setDocExp(doc.experienceYears);
    setShowDoctorModal(true);
  };

  const handleSaveDoctor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docName.trim()) return;

    if (editingDoctor) {
      updateDoctor(editingDoctor.id, {
        name: docName,
        email: docEmail,
        specialization: docSpec,
        qualification: docQual,
        department: docDept,
        consultationFee: Number(docFee),
        roomNumber: docRoom,
        experienceYears: Number(docExp)
      });
    } else {
      addDoctor({
        name: docName,
        email:
          docEmail.trim() ||
          `${docName.toLowerCase().replace(/[^a-z]/g, '')}@medipulse.org`,
        specialization: docSpec || `${docDept} Specialist`,
        qualification: docQual,
        department: docDept,
        consultationFee: Number(docFee),
        availableDays: ['Saturday', 'Sunday', 'Monday', 'Wednesday', 'Thursday'],
        availableSlots: ['09:00 AM', '10:00 AM', '11:30 AM', '04:00 PM', '06:00 PM'],
        experienceYears: Number(docExp),
        roomNumber: docRoom,
        status: 'available'
      });
    }
    setShowDoctorModal(false);
  };

  const handleCreateDept = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeptName.trim()) return;
    addDepartment({
      name: newDeptName.trim(),
      headDoctor: newDeptHead.trim() || 'TBD',
      floor: newDeptFloor.trim() || 'Level 2',
      phoneExt: `Ext. ${Math.floor(200 + Math.random() * 299)}`,
      description: newDeptDesc.trim() || `Specialized clinical unit for ${newDeptName}.`
    });
    setNewDeptName('');
    setNewDeptHead('');
    setNewDeptFloor('');
    setNewDeptDesc('');
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setStaffFeedback(null);
    const res = await createStaffAccount({
      name: staffName,
      email: staffEmail,
      password: staffPwd,
      role: staffRole,
      department: staffDept
    });
    if (res.success) {
      setStaffFeedback({
        ok: true,
        msg: `Created ${staffRole.toUpperCase()} account for ${staffName}. They can now log in via Staff Portal.`
      });
      setStaffName('');
      setStaffEmail('');
      setStaffPwd('');
    } else {
      setStaffFeedback({ ok: false, msg: res.error || 'Failed to create staff account.' });
    }
  };

  const freeDoctors = doctors.filter((d) => d.status === 'available');
  const activeAppointmentsForReassign = appointments.filter(
    (a) => a.status !== 'completed' && a.status !== 'rejected'
  );

  const handleAdminReassign = async (apptId: string, defaultTargetId: string) => {
    setReassignFeedback(null);
    const chosenDoctorId = reassignTargets[apptId] || defaultTargetId;
    if (!chosenDoctorId) {
      setReassignFeedback({ ok: false, msg: 'Please choose an available / free doctor first.' });
      return;
    }
    const reason = reassignReasons[apptId] || '';
    const res = await reassignAppointmentByAdmin(apptId, chosenDoctorId, reason);
    if (res.success) {
      const targetDoc = doctors.find((d) => d.id === chosenDoctorId);
      setReassignFeedback({
        ok: true,
        msg: `Successfully reassigned patient appointment to free doctor ${targetDoc?.name || ''}.`
      });
    } else {
      setReassignFeedback({
        ok: false,
        msg: res.error || 'Could not reassign appointment.'
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Executive Header */}
      <div className="p-6 rounded-2xl bg-slate-900 text-white flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-teal-400">
            Admin Command Console
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-1">
            Hospital Management, Staff RBAC &amp; Analytics
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            Manage doctors, departments, staff credentials, live bed telemetry, and security audit logs.
          </p>
        </div>

      </div>

      {/* Admin Sub-Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'overview', label: 'Analytics & Telemetry', icon: Activity },
          { id: 'doctors', label: `Doctors & Schedules (${doctors.length})`, icon: Stethoscope },
          { id: 'reassign', label: `Patient Reassignment (${activeAppointmentsForReassign.length})`, icon: ArrowRightLeft },
          { id: 'departments', label: `Departments (${departments.length})`, icon: Building2 },
          { id: 'staff', label: `Staff Accounts (${staffAccounts.length})`, icon: UserCog },
          { id: 'audit', label: `Audit Logs (${auditLogs.length})`, icon: ShieldCheck }
        ].map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setSubTab(tab.id as AdminSubTab)}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                active
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ==================== TAB 1: OVERVIEW & ANALYTICS ==================== */}
      {subTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Registered Patients"
              value={patients.length + 1240}
              subtitle="Outpatient & walk-in EHR"
              trend="+8.4%"
              trendUp={true}
              icon={Users}
              color="teal"
            />
            <StatCard
              title="Active Doctors"
              value={doctors.filter((d) => d.status !== 'off-duty').length}
              subtitle={`Across ${departments.length} departments`}
              trend={`${doctors.length} total`}
              trendUp={true}
              icon={Stethoscope}
              color="sky"
            />
            <StatCard
              title="Appointment Requests"
              value={appointments.length}
              subtitle={`${appointments.filter((a) => a.status === 'pending').length} pending review`}
              trend="Live"
              trendUp={true}
              icon={Calendar}
              color="amber"
            />
            <StatCard
              title="Settled Revenue (BDT)"
              value={`৳${totalRevenueBdt.toLocaleString()}`}
              subtitle="Pharmacy + Doctor + Lab"
              trend="BDT ৳"
              trendUp={true}
              icon={Activity}
              color="purple"
            />
          </div>

          <RealtimeQueueBoard />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="p-5 bg-white rounded-2xl border border-slate-200 space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <Bed className="w-4 h-4 text-teal-700" />
                  Inpatient Bed Capacity
                </h3>
                <span className="font-mono text-xs font-bold text-teal-800">
                  {hospitalMetrics.bedsOccupied}/{hospitalMetrics.bedTotal}
                </span>
              </div>
              <div className="space-y-3 text-xs">
                <div>
                  <div className="flex justify-between mb-1">
                    <span>General Wards</span>
                    <span className="font-mono font-bold">85%</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-2 bg-teal-600 rounded-full" style={{ width: '85%' }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span>ICU Critical Beds</span>
                    <span className="font-mono font-bold text-rose-700">
                      {hospitalMetrics.icuBedsTotal - hospitalMetrics.icuBedsAvailable}/{hospitalMetrics.icuBedsTotal}
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-2 bg-rose-600 rounded-full" style={{ width: '83%' }} />
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-2 p-5 bg-white rounded-2xl border border-slate-200">
              <h3 className="font-bold text-sm text-slate-900 pb-3 border-b border-slate-100 mb-3">
                Department Doctor Distribution &amp; Load
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {departments.map((dept) => {
                  const deptDocs = doctors.filter((d) => d.department === dept.name);
                  const deptAppts = appointments.filter((a) => a.department === dept.name);
                  return (
                    <div
                      key={dept.id}
                      className="p-3.5 rounded-xl bg-slate-50 border border-slate-200"
                    >
                      <span className="font-bold text-xs text-slate-900 block truncate">
                        {dept.name}
                      </span>
                      <div className="mt-2 flex items-baseline justify-between text-xs">
                        <span className="font-mono font-extrabold text-lg text-teal-800">
                          {deptDocs.length} Doctors
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {deptAppts.length} visits
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: DOCTOR ADD / EDIT / DELETE & SCHEDULES ==================== */}
      {subTab === 'doctors' && (
        <div className="p-5 bg-white rounded-2xl border border-slate-200 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-base text-slate-900">
                Doctor Management &amp; Roster Control
              </h3>
              <p className="text-xs text-slate-500">
                Add, edit, delete physicians or toggle live duty schedule availability.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search doctors..."
                  className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50"
                />
              </div>
              <select
                value={selectedDeptFilter}
                onChange={(e) => setSelectedDeptFilter(e.target.value)}
                className="py-1.5 px-3 text-xs border border-slate-200 rounded-lg bg-slate-50"
              >
                <option value="all">All Departments</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>
              <button
                onClick={openNewDoctorModal}
                className="px-3.5 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Doctor</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredDoctors.map((doc) => (
              <div
                key={doc.id}
                className="p-4 rounded-xl border border-slate-200 bg-white space-y-3"
              >
                <div className="flex items-start gap-3">
                  <img
                    src={doc.avatar}
                    alt={doc.name}
                    className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <h4 className="font-bold text-sm text-slate-900 truncate">{doc.name}</h4>
                    <p className="text-xs text-teal-700 font-semibold truncate">
                      {doc.specialization}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {doc.department} • {doc.roomNumber}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100">
                  <span className="font-mono font-bold text-slate-900">
                    ৳{doc.consultationFee} BDT
                  </span>
                  <select
                    value={doc.status}
                    onChange={(e) =>
                      updateDoctorSchedule(doc.id, {
                        status: e.target.value as Doctor['status']
                      })
                    }
                    className="px-2 py-1 rounded border border-slate-200 bg-slate-50 text-[11px] font-bold"
                  >
                    <option value="available">Available</option>
                    <option value="in-consultation">In Consultation</option>
                    <option value="off-duty">Unavailable</option>
                  </select>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 text-xs">
                  <button
                    onClick={() => openEditDoctorModal(doc)}
                    className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                  <button
                    onClick={() => {
                      if (window.confirm(`Remove ${doc.name} from directory?`)) {
                        deleteDoctor(doc.id);
                      }
                    }}
                    className="px-2.5 py-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================== TAB 2.5: ADMIN-ONLY PATIENT REASSIGNMENT TO FREE DOCTORS ==================== */}
      {subTab === 'reassign' && (
        <div className="space-y-6">
          <div className="p-5 bg-white rounded-2xl border border-slate-200 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                  <ArrowRightLeft className="w-4 h-4 text-teal-700" />
                  Admin-Only Patient Reassignment to Free Doctors
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Strict Policy: Doctors cannot view or accept another doctor&apos;s patients. Only Admin can reassign a patient to a currently Free / Available doctor when the original doctor is busy or unavailable.
                </p>
              </div>
              <span className="px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold shrink-0">
                {freeDoctors.length} Free Doctors Available Now
              </span>
            </div>

            {reassignFeedback && (
              <div
                className={`p-3.5 rounded-xl border text-xs flex items-start gap-2 ${
                  reassignFeedback.ok
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800 font-semibold'
                    : 'bg-rose-50 border-rose-200 text-rose-800 font-semibold'
                }`}
              >
                {reassignFeedback.ok ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{reassignFeedback.msg}</span>
              </div>
            )}

            {/* Free Doctors Summary Strip */}
            <div className="space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Currently Free / Available Specialists
              </span>
              <div className="flex flex-wrap gap-2">
                {freeDoctors.map((doc) => (
                  <div
                    key={doc.id}
                    className="px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs flex items-center gap-2"
                  >
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span className="font-bold text-slate-900">{doc.name}</span>
                    <span className="text-emerald-800">({doc.department})</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Active Appointments Reassignment List */}
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px]">
                    <th className="py-3 px-4">Patient &amp; Ref</th>
                    <th className="py-3 px-4">Current Assigned Doctor</th>
                    <th className="py-3 px-4">Visit Status</th>
                    <th className="py-3 px-4">Assign to Free Doctor</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeAppointmentsForReassign.map((appt) => {
                    const currentDoc = doctors.find((d) => d.id === appt.doctorId);
                    const candidateFreeDoctors = freeDoctors.filter(
                      (d) => d.id !== appt.doctorId
                    );
                    const defaultCandidateId = candidateFreeDoctors[0]?.id || '';
                    const selectedTargetId = reassignTargets[appt.id] || defaultCandidateId;

                    return (
                      <tr key={appt.id} className="hover:bg-slate-50 align-top">
                        <td className="py-3 px-4">
                          <span className="font-bold text-slate-900 block">
                            {appt.patientName}
                          </span>
                          <span className="font-mono text-[11px] text-teal-800">
                            {appt.trackingCode} • Token #{appt.tokenNumber}
                          </span>
                          <span className="block text-[11px] text-slate-500 mt-0.5">
                            {appt.appointmentDate} • {appt.timeSlot}
                          </span>
                        </td>

                        <td className="py-3 px-4">
                          <span className="font-bold text-slate-900 block">
                            {appt.doctorName}
                          </span>
                          <span className="text-[11px] text-slate-500 block">
                            {appt.department}
                          </span>
                          {currentDoc && (
                            <span
                              className={`inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                currentDoc.status === 'available'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : currentDoc.status === 'in-consultation'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {currentDoc.status === 'off-duty'
                                ? 'Unavailable'
                                : currentDoc.status.replace('-', ' ')}
                            </span>
                          )}
                          {appt.reassignedByAdmin && (
                            <span className="block mt-1 text-[10px] text-sky-700 font-semibold">
                              Previously reassigned from {appt.reassignedFromDoctorName}
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-bold text-[10px] uppercase">
                            {appt.status.replace('-', ' ')}
                          </span>
                        </td>

                        <td className="py-3 px-4 space-y-1.5 min-w-[240px]">
                          <select
                            value={selectedTargetId}
                            onChange={(e) =>
                              setReassignTargets((prev) => ({
                                ...prev,
                                [appt.id]: e.target.value
                              }))
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold"
                          >
                            {candidateFreeDoctors.length === 0 ? (
                              <option value="">No other free doctors available</option>
                            ) : (
                              candidateFreeDoctors.map((fd) => (
                                <option key={fd.id} value={fd.id}>
                                  {fd.name} ({fd.department}) — Free
                                </option>
                              ))
                            )}
                          </select>
                          <input
                            type="text"
                            value={reassignReasons[appt.id] || ''}
                            onChange={(e) =>
                              setReassignReasons((prev) => ({
                                ...prev,
                                [appt.id]: e.target.value
                              }))
                            }
                            placeholder="Optional note (e.g. Original doctor busy)"
                            className="w-full px-2.5 py-1 rounded border border-slate-200 text-[11px]"
                          />
                        </td>

                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            disabled={candidateFreeDoctors.length === 0}
                            onClick={() => handleAdminReassign(appt.id, defaultCandidateId)}
                            className="px-3.5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 disabled:opacity-40 text-white font-bold text-[11px] cursor-pointer whitespace-nowrap"
                          >
                            Reassign to Free Doctor
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 3: DEPARTMENT MANAGEMENT ==================== */}
      {subTab === 'departments' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateDept}
            className="lg:col-span-4 p-5 bg-white rounded-2xl border border-slate-200 space-y-3 text-xs h-fit"
          >
            <h3 className="font-bold text-base text-slate-900">Add New Department</h3>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Department Name</label>
              <input
                type="text"
                required
                value={newDeptName}
                onChange={(e) => setNewDeptName(e.target.value)}
                placeholder="e.g. Dermatology"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Department Head</label>
              <input
                type="text"
                value={newDeptHead}
                onChange={(e) => setNewDeptHead(e.target.value)}
                placeholder="e.g. Dr. Nadia Sultana"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Floor / Wing</label>
              <input
                type="text"
                value={newDeptFloor}
                onChange={(e) => setNewDeptFloor(e.target.value)}
                placeholder="e.g. Level 3, West Wing"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Clinical Scope</label>
              <textarea
                rows={2}
                value={newDeptDesc}
                onChange={(e) => setNewDeptDesc(e.target.value)}
                placeholder="Services offered..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold cursor-pointer"
            >
              Create Department
            </button>
          </form>

          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {departments.map((dept) => {
              const count = doctors.filter((d) => d.department === dept.name).length;
              return (
                <div
                  key={dept.id}
                  className="p-5 bg-white rounded-2xl border border-slate-200 space-y-2 text-xs"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-bold text-base text-slate-900">{dept.name}</h4>
                      <span className="text-slate-500">
                        {dept.floor} • {dept.phoneExt}
                      </span>
                    </div>
                    <button
                      onClick={() => deleteDepartment(dept.id)}
                      className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                      title="Delete Department"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-slate-600">{dept.description}</p>
                  <div className="pt-2 border-t border-slate-100 flex justify-between font-semibold">
                    <span>Head: {dept.headDoctor}</span>
                    <span className="text-teal-700">{count} Doctors Assigned</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== TAB 4: ADMIN-ONLY STAFF ACCOUNTS ==================== */}
      {subTab === 'staff' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateStaff}
            className="lg:col-span-4 p-5 bg-white rounded-2xl border border-slate-200 space-y-3 text-xs h-fit"
          >
            <h3 className="font-bold text-base text-slate-900">
              Create Staff Account (Admin-Only)
            </h3>
            <p className="text-slate-500">
              Public users cannot self-register. Only Admins issue Reception, Pharmacy, Doctor, or Admin login credentials.
            </p>

            {staffFeedback && (
              <div
                className={`p-3 rounded-xl border flex items-start gap-2 ${
                  staffFeedback.ok
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                {staffFeedback.ok ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{staffFeedback.msg}</span>
              </div>
            )}

            <div>
              <label className="font-bold text-slate-700 block mb-1">Full Name</label>
              <input
                type="text"
                required
                value={staffName}
                onChange={(e) => setStaffName(e.target.value)}
                placeholder="e.g. Nusrat Karim"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">Role Portal</label>
              <select
                value={staffRole}
                onChange={(e) => setStaffRole(e.target.value as any)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-semibold"
              >
                <option value="receptionist">Reception Staff</option>
                <option value="pharmacist">Pharmacy Officer</option>
                <option value="doctor">Physician / Doctor</option>
                <option value="admin">Administrator</option>
              </select>
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">Official Email</label>
              <input
                type="email"
                required
                value={staffEmail}
                onChange={(e) => setStaffEmail(e.target.value)}
                placeholder="staff@medipulse.org"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">Initial Password</label>
              <input
                type="password"
                required
                value={staffPwd}
                onChange={(e) => setStaffPwd(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">Department / Unit</label>
              <input
                type="text"
                value={staffDept}
                onChange={(e) => setStaffDept(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-teal-800 text-white font-bold cursor-pointer"
            >
              Issue Staff Credentials
            </button>
          </form>

          <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-100">
              <h3 className="font-bold text-base text-slate-900">
                Registered Hospital Staff Directory ({staffAccounts.length})
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px]">
                    <th className="py-3 px-4">Staff ID</th>
                    <th className="py-3 px-4">Name &amp; Email</th>
                    <th className="py-3 px-4">Portal Role</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Control</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {staffAccounts.map((st) => (
                    <tr key={st.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-mono font-bold text-teal-800">
                        {st.staffId}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-bold text-slate-900 block">{st.name}</span>
                        <span className="text-slate-500 font-mono text-[11px]">{st.email}</span>
                      </td>
                      <td className="py-3 px-4 uppercase font-bold text-[11px] text-slate-700">
                        {st.role}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            st.active
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {st.active ? 'ACTIVE' : 'DISABLED'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => toggleStaffActive(st.id)}
                          className="px-2.5 py-1 rounded border border-slate-200 bg-white hover:bg-slate-100 text-[11px] font-semibold cursor-pointer"
                        >
                          {st.active ? 'Disable' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 5: SECURITY AUDIT LOGS & APPOINTMENTS ==================== */}
      {subTab === 'audit' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-100">
              <h3 className="font-bold text-base text-slate-900">
                Security Audit Log (Authentication, RBAC Blocks &amp; Clinical Actions)
              </h3>
            </div>
            <div className="overflow-x-auto max-h-[420px]">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px]">
                    <th className="py-2.5 px-4">Time</th>
                    <th className="py-2.5 px-4">Actor (Role)</th>
                    <th className="py-2.5 px-4">Action</th>
                    <th className="py-2.5 px-4">Target &amp; Details</th>
                    <th className="py-2.5 px-4">Outcome</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-4 font-mono text-slate-500 whitespace-nowrap">
                        {log.timestamp}
                      </td>
                      <td className="py-2.5 px-4">
                        <span className="font-bold text-slate-900">{log.actorName}</span>{' '}
                        <span className="text-[10px] uppercase text-slate-500">
                          ({log.actorRole})
                        </span>
                      </td>
                      <td className="py-2.5 px-4 font-mono font-bold text-slate-800">
                        {log.action}
                      </td>
                      <td className="py-2.5 px-4 text-slate-600">
                        <strong className="text-slate-800">{log.target}:</strong> {log.details}
                      </td>
                      <td className="py-2.5 px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            log.status === 'success'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {log.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Doctor Modal */}
      {showDoctorModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-slate-200 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">
              {editingDoctor ? `Edit ${editingDoctor.name}` : 'Add New Specialist Doctor'}
            </h3>
            <form onSubmit={handleSaveDoctor} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={docName}
                  onChange={(e) => setDocName(e.target.value)}
                  placeholder="e.g. Dr. Kamran Ahmed"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Official Email</label>
                <input
                  type="email"
                  value={docEmail}
                  onChange={(e) => setDocEmail(e.target.value)}
                  placeholder="kamran.ahmed@medipulse.org"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Department</label>
                  <select
                    value={docDept}
                    onChange={(e) => setDocDept(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    {departments.map((d) => (
                      <option key={d.id} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Fee (BDT ৳)</label>
                  <input
                    type="number"
                    min="200"
                    value={docFee}
                    onChange={(e) => setDocFee(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Specialization</label>
                  <input
                    type="text"
                    value={docSpec}
                    onChange={(e) => setDocSpec(e.target.value)}
                    placeholder="e.g. Echocardiography"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Room / Suite</label>
                  <input
                    type="text"
                    value={docRoom}
                    onChange={(e) => setDocRoom(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowDoctorModal(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-teal-700 hover:bg-teal-800 text-white font-bold rounded-lg cursor-pointer"
                >
                  {editingDoctor ? 'Save Changes' : 'Save & Create Login'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
