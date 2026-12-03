import React, { useState, useMemo } from 'react';
import { useHospital } from '../context/HospitalContext';
import { RealtimeQueueBoard } from '../components/RealtimeQueueBoard';
import { EmailGatewayStatusBar } from '../components/EmailGatewayStatusBar';
import {
  ClipboardList,
  UserPlus,
  CheckCircle2,
  Search,
  Clock,
  Check,
  X,
  CalendarClock,
  MessageSquare,
  Mail,
  AlertCircle,
  Copy
} from 'lucide-react';
import { Appointment, ConfirmationDispatch } from '../types/hms';
import {
  formatReadableAppointmentDate,
  buildConfirmationDispatch
} from '../utils/appointmentNotifications';

export const ReceptionistDesk: React.FC = () => {
  const {
    doctors,
    appointments,
    decideAppointment,
    updateAppointmentStatus,
    registerWalkIn
  } = useHospital();

  const [subTab, setSubTab] = useState<'desk' | 'schedules'>('desk');
  const [showWalkInModal, setShowWalkInModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [emailByReqId, setEmailByReqId] = useState<Record<string, string>>({});
  const [deskFeedback, setDeskFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
    dispatch?: ConfirmationDispatch;
    appt?: Appointment;
  } | null>(null);
  const [inspectDispatchAppt, setInspectDispatchAppt] = useState<Appointment | null>(null);
  const [copiedMsg, setCopiedMsg] = useState<string | null>(null);

  // Walk-in form state
  const [name, setName] = useState('');
  const [age, setAge] = useState(32);
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [phone, setPhone] = useState('+880 17');
  const [bloodGroup, setBloodGroup] = useState<
    'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-'
  >('O+');
  const [doctorId, setDoctorId] = useState(doctors[0]?.id || 'doc-1');
  const [reason, setReason] = useState('');
  const [triagePriority, setTriagePriority] = useState<
    'low' | 'medium' | 'high' | 'critical'
  >('medium');
  const [allergies, setAllergies] = useState('');

  const pendingRequests = useMemo(
    () => appointments.filter((a) => a.status === 'pending'),
    [appointments]
  );

  const filteredAppointments = useMemo(
    () =>
      appointments.filter(
        (a) =>
          a.status !== 'pending' &&
          (a.patientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            a.doctorName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            a.trackingCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
            a.department.toLowerCase().includes(searchTerm.toLowerCase()))
      ),
    [appointments, searchTerm]
  );

  const handleRegisterWalkIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !doctorId) return;

    registerWalkIn(
      {
        name,
        email: `${name.toLowerCase().replace(/[^a-z]/g, '')}@example.com`,
        dateOfBirth: '1994-05-10',
        age: Number(age),
        gender,
        bloodGroup,
        contactNumber: phone,
        address: 'Walk-In Registration, Dhaka',
        emergencyContact: {
          name: 'Next of Kin',
          relationship: 'Family',
          phone
        },
        knownAllergies: allergies ? allergies.split(',').map((a) => a.trim()) : [],
        chronicConditions: []
      },
      {
        doctorId,
        reason: reason || 'Walk-in outpatient consultation',
        triagePriority
      }
    );

    setShowWalkInModal(false);
    setName('');
    setReason('');
    setAllergies('');
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-5 bg-white rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-widest text-sky-700">
            Reception &amp; Front Desk Operations
          </span>
          <h2 className="text-xl font-extrabold text-slate-900 mt-0.5">
            Appointment Confirmation, Walk-Ins &amp; Check-In Queue
          </h2>
          <p className="text-xs text-slate-500">
            Verify pending public appointment requests, register walk-in patients, check in arrivals, and inspect doctor schedules.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setSubTab(subTab === 'desk' ? 'schedules' : 'desk')}
            className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <CalendarClock className="w-4 h-4 text-teal-700" />
            <span>{subTab === 'desk' ? 'View Doctor Schedules' : 'Back to Desk Queue'}</span>
          </button>

          <button
            onClick={() => setShowWalkInModal(true)}
            className="px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs rounded-xl flex items-center gap-2 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Register Walk-In Patient</span>
          </button>
        </div>
      </div>

      {subTab === 'schedules' ? (
        <div className="p-5 bg-white rounded-2xl border border-slate-200 space-y-4">
          <h3 className="font-bold text-base text-slate-900">
            Live Doctor Schedules &amp; Availability ({doctors.length} Specialists)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            {doctors.map((doc) => (
              <div
                key={doc.id}
                className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-slate-900">{doc.name}</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      doc.status === 'off-duty'
                        ? 'bg-slate-200 text-slate-700'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {doc.status === 'off-duty' ? 'Unavailable' : doc.status}
                  </span>
                </div>
                <p className="text-teal-700 font-semibold">
                  {doc.department} • {doc.roomNumber}
                </p>
                <p className="text-slate-600">
                  <strong>Days:</strong> {doc.availableDays.join(', ')}
                </p>
                <p className="font-mono text-slate-700">
                  <strong>Slots:</strong> {doc.availableSlots.join(', ')}
                </p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <>
          {deskFeedback && (
            <div
              className={`p-4 rounded-2xl border space-y-3 text-xs ${
                deskFeedback.type === 'error'
                  ? 'bg-rose-50 border-rose-300 text-rose-900'
                  : 'bg-emerald-50 border-emerald-300 text-emerald-950'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  {deskFeedback.type === 'error' ? (
                    <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p className="font-extrabold text-sm">{deskFeedback.message}</p>
                    {deskFeedback.dispatch && (
                      <p className="text-[11px] text-emerald-800 mt-0.5">
                        Confirmed by {deskFeedback.dispatch.dispatchedBy} • Channel: Email (
                        {deskFeedback.dispatch.emailRecipient})
                      </p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDeskFeedback(null)}
                  className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {deskFeedback.dispatch && (
                <div className="space-y-3 pt-2 border-t border-emerald-200/80">
                  {deskFeedback.dispatch.deliveryNote && (
                    <div
                      className={`p-3 rounded-xl border text-[11px] flex items-start gap-2 ${
                        deskFeedback.dispatch.emailDeliveryStatus === 'failed'
                          ? 'bg-rose-50 border-rose-200 text-rose-900'
                          : deskFeedback.dispatch.deliveryMode === 'webhook-dispatched'
                            ? 'bg-emerald-100/70 border-emerald-300 text-emerald-950'
                            : 'bg-amber-50 border-amber-300 text-amber-950'
                      }`}
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold">
                          {deskFeedback.dispatch.deliveryMode === 'webhook-dispatched'
                            ? 'Email Gateway Delivery Status'
                            : 'Real Email Gateway Configuration Status'}
                        </p>
                        <p className="mt-0.5 leading-relaxed">{deskFeedback.dispatch.deliveryNote}</p>
                      </div>
                    </div>
                  )}

                  {deskFeedback.dispatch.emailBody && (
                    <div className="p-3 bg-white rounded-xl border border-sky-200 space-y-2">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-sky-900 flex items-center gap-1">
                            <Mail className="w-3.5 h-3.5" />
                            Email ({deskFeedback.dispatch.emailRecipient || 'Patient Email'})
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              deskFeedback.dispatch.emailDeliveryStatus === 'sent'
                                ? 'bg-emerald-100 text-emerald-800'
                                : deskFeedback.dispatch.emailDeliveryStatus === 'failed'
                                  ? 'bg-rose-100 text-rose-800'
                                  : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {deskFeedback.dispatch.emailDeliveryStatus === 'sent'
                              ? 'Real Email Sent'
                              : deskFeedback.dispatch.emailDeliveryStatus === 'failed'
                                ? 'Gateway Failed'
                                : 'Preview Only (.env / Gmail Needed)'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(
                                `Subject: ${deskFeedback.dispatch?.emailSubject}\n\n${deskFeedback.dispatch?.emailBody}`
                              );
                              setCopiedMsg('banner-email');
                              setTimeout(() => setCopiedMsg(null), 2000);
                            }}
                            className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Copy className="w-3 h-3" />
                            <span>{copiedMsg === 'banner-email' ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>
                      </div>
                      {deskFeedback.dispatch.emailGatewayError && (
                        <p className="text-[10px] text-rose-700 font-semibold">
                          {deskFeedback.dispatch.emailGatewayError}
                        </p>
                      )}
                      <div className="text-[11px] text-slate-800 bg-slate-50 p-2.5 rounded-lg border border-slate-200 space-y-1">
                        <p className="font-bold border-b border-slate-200 pb-1">
                          Subject: {deskFeedback.dispatch.emailSubject}
                        </p>
                        <pre className="whitespace-pre-wrap font-sans">
                          {deskFeedback.dispatch.emailBody}
                        </pre>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* New Public Appointment Requests (Pending Confirmation) */}
          <div className="p-5 bg-white rounded-2xl border border-amber-200 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-600" />
                  New Public Appointment Requests ({pendingRequests.length})
                </h3>
                <p className="text-xs text-slate-500">
                  Confirmation Email is dispatched to the patient ONLY after Reception or the Authorized Doctor confirms the appointment.
                </p>
              </div>
            </div>

            <EmailGatewayStatusBar />

            {pendingRequests.length === 0 ? (
              <p className="text-xs text-slate-500 p-4 rounded-xl bg-slate-50 border border-slate-200">
                All public appointment requests have been processed.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                {pendingRequests.map((req) => (
                    <div
                      key={req.id}
                      className="p-4 rounded-xl bg-amber-50/40 border border-amber-200 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold text-teal-800">
                            {req.trackingCode}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[10px]">
                            PENDING CONFIRMATION
                          </span>
                        </div>
                        <h4 className="font-extrabold text-sm text-slate-900">
                          {req.patientName} ({req.patientPhone})
                        </h4>
                        <p className="text-[11px] text-slate-600">
                          Confirmation Email:{' '}
                          <span className="font-mono font-semibold text-teal-800">
                            {req.patientEmail ? req.patientEmail : 'Not provided — enter below before confirming'}
                          </span>
                        </p>
                        <p className="text-slate-700 font-semibold">
                          {req.doctorName} • {req.department}
                        </p>
                        <p className="font-mono text-slate-600">
                          {formatReadableAppointmentDate(req.appointmentDate)} ({req.appointmentDate}) @ {req.timeSlot} • Fee: ৳{req.fee}
                        </p>
                        <p className="text-slate-500">Reason: {req.reason}</p>
                      </div>

                      <div className="space-y-2 pt-2 border-t border-amber-200/70">
                        {!req.patientEmail && (
                          <div>
                            <label className="block text-[10px] font-bold text-slate-600 uppercase mb-0.5">
                              Patient Email Address
                            </label>
                            <input
                              type="email"
                              value={emailByReqId[req.id] || ''}
                              onChange={(e) =>
                                setEmailByReqId((prev) => ({
                                  ...prev,
                                  [req.id]: e.target.value
                                }))
                              }
                              placeholder="patient@example.com"
                              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                            />
                          </div>
                        )}

                        <div className="flex items-center gap-2">
                          <button
                            onClick={async () => {
                              const res = await decideAppointment(
                                req.id,
                                'confirm',
                                undefined,
                                'email',
                                emailByReqId[req.id]
                              );
                              if (!res.success) {
                                setDeskFeedback({
                                  type: 'error',
                                  message: res.error || 'Could not confirm appointment.'
                                });
                              } else {
                                setDeskFeedback({
                                  type: 'success',
                                  message: `Confirmed ${req.trackingCode} for ${req.patientName} & dispatched confirmation email.`,
                                  dispatch: res.confirmationDispatch,
                                  appt: res.appointment
                                });
                              }
                            }}
                            className="flex-1 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Confirm &amp; Send Email</span>
                          </button>
                          <button
                            onClick={async () => {
                              const res = await decideAppointment(
                                req.id,
                                'reject',
                                'Requested time unavailable'
                              );
                              if (!res.success) {
                                setDeskFeedback({
                                  type: 'error',
                                  message: res.error || 'Could not decline appointment.'
                                });
                              } else {
                                setDeskFeedback({
                                  type: 'error',
                                  message: `Declined ${req.trackingCode} (${req.patientName}). No confirmation message sent.`
                                });
                              }
                            }}
                            className="px-3.5 py-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        </div>
                      </div>
                    </div>
                ))}
              </div>
            )}
          </div>

          <RealtimeQueueBoard />

          {/* Confirmed & Active Appointments Table */}
          <div className="p-5 bg-white rounded-2xl border border-slate-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 mb-4">
              <div>
                <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                  <ClipboardList className="w-4 h-4 text-teal-700" />
                  Confirmed Intake &amp; Check-In Directory
                </h3>
                <p className="text-xs text-slate-500">
                  Confirmed appointments can be checked in immediately at any time for OPD doctor consultation.
                </p>
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search Ref #, patient, or doctor..."
                  className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 font-semibold uppercase text-[10px]">
                    <th className="py-2.5 px-3">Ref / Token</th>
                    <th className="py-2.5 px-3">Patient</th>
                    <th className="py-2.5 px-3">Doctor &amp; Dept</th>
                    <th className="py-2.5 px-3">Schedule</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-right">Action &amp; Notification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAppointments.map((appt) => (
                      <tr key={appt.id} className="hover:bg-slate-50">
                        <td className="py-3 px-3 font-mono font-bold text-slate-900">
                          #{appt.tokenNumber}{' '}
                          <span className="block text-[10px] text-teal-700">
                            {appt.trackingCode}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <span className="font-bold text-slate-900 block">
                            {appt.patientName}
                          </span>
                          <span className="text-[11px] text-slate-500 block">
                            {appt.patientPhone}
                          </span>
                          {appt.patientEmail && (
                            <span className="text-[10px] text-slate-400 font-mono">
                              {appt.patientEmail}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          <span className="font-semibold text-slate-800 block">
                            {appt.doctorName}
                          </span>
                          <span className="text-[11px] text-teal-700">{appt.department}</span>
                        </td>
                        <td className="py-3 px-3">
                          <span className="font-mono text-slate-700 block font-semibold">
                            {appt.appointmentDate} • {appt.timeSlot}
                          </span>
                          <span className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Check-In Ready (Anytime)
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              appt.status === 'confirmed'
                                ? 'bg-emerald-100 text-emerald-800'
                                : appt.status === 'checked-in'
                                  ? 'bg-amber-100 text-amber-800'
                                  : appt.status === 'rejected'
                                    ? 'bg-rose-100 text-rose-800'
                                    : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {appt.status.replace('-', ' ')}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5 flex-wrap">
                            {appt.status === 'confirmed' && (
                              <button
                                onClick={async () => {
                                  const res = await updateAppointmentStatus(appt.id, 'checked-in');
                                  if (!res.success) {
                                    setDeskFeedback({
                                      type: 'error',
                                      message: res.error || 'Check-in blocked.'
                                    });
                                  } else {
                                    setDeskFeedback({
                                      type: 'success',
                                      message: `${appt.patientName} (${appt.trackingCode}) checked in for today's check-up.`
                                    });
                                  }
                                }}
                                className="px-3 py-1 font-bold text-[11px] rounded-lg border inline-flex items-center gap-1 cursor-pointer bg-teal-50 hover:bg-teal-100 text-teal-800 border-teal-200"
                              >
                                <span>Check-In Patient</span>
                              </button>
                            )}
                            {appt.status === 'checked-in' && (
                              <span className="text-slate-400 text-[11px]">In Live Queue</span>
                            )}
                            {appt.status === 'completed' && (
                              <span className="text-emerald-600 text-[11px] font-bold inline-flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Completed
                              </span>
                            )}
                            {appt.status !== 'rejected' && appt.status !== 'cancelled' && (
                              <button
                                type="button"
                                onClick={() => setInspectDispatchAppt(appt)}
                                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Mail className="w-3 h-3" />
                                <span>Email</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {inspectDispatchAppt && (
            <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
              <div className="bg-white rounded-2xl max-w-2xl w-full p-6 border border-slate-200 max-h-[90vh] overflow-y-auto space-y-4 text-xs">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900">
                      Patient Confirmation Dispatch — {inspectDispatchAppt.trackingCode}
                    </h3>
                    <p className="text-slate-500">
                      {inspectDispatchAppt.patientName} • {inspectDispatchAppt.doctorName} ({inspectDispatchAppt.appointmentDate})
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspectDispatchAppt(null)}
                    className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {(() => {
                  const d =
                    inspectDispatchAppt.confirmationDispatch ||
                    buildConfirmationDispatch({
                      appointment: inspectDispatchAppt,
                      confirmedBy: inspectDispatchAppt.reviewedBy || 'MediPulse Reception',
                      channel: inspectDispatchAppt.confirmationChannel
                    });
                  return (
                    <div className="space-y-4">
                      {d.deliveryNote && (
                        <div
                          className={`p-3 rounded-xl border text-[11px] flex items-start gap-2 ${
                            d.emailDeliveryStatus === 'failed'
                              ? 'bg-rose-50 border-rose-200 text-rose-900'
                              : d.deliveryMode === 'webhook-dispatched'
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                                : 'bg-amber-50 border-amber-200 text-amber-900'
                          }`}
                        >
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>{d.deliveryNote}</span>
                        </div>
                      )}

                      <div className="p-4 rounded-xl bg-sky-50/50 border border-sky-200 space-y-2">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-sky-900 flex items-center gap-1.5">
                              <Mail className="w-3.5 h-3.5" />
                              Email ({d.emailRecipient || inspectDispatchAppt.patientEmail || 'No email on file'})
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                d.emailDeliveryStatus === 'sent'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : d.emailDeliveryStatus === 'failed'
                                    ? 'bg-rose-100 text-rose-800'
                                    : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {d.emailDeliveryStatus === 'sent'
                                ? 'Gateway Sent'
                                : d.emailDeliveryStatus === 'failed'
                                  ? 'Gateway Failed'
                                  : 'Preview Only (.env / Gmail Needed)'}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard?.writeText(`Subject: ${d.emailSubject}\n\n${d.emailBody}`);
                                setCopiedMsg('modal-email');
                                setTimeout(() => setCopiedMsg(null), 2000);
                              }}
                              className="px-2.5 py-1 rounded bg-white border border-sky-200 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Copy className="w-3 h-3" />
                              <span>{copiedMsg === 'modal-email' ? 'Copied Email' : 'Copy Email'}</span>
                            </button>
                          </div>
                        </div>
                        <div className="bg-white p-3 rounded-lg border border-sky-200 space-y-2">
                          <p className="font-bold text-slate-900 border-b border-slate-200 pb-1">
                            Subject: {d.emailSubject}
                          </p>
                          <pre className="whitespace-pre-wrap font-sans text-slate-800 leading-relaxed">
                            {d.emailBody}
                          </pre>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          )}
        </>
      )}

      {/* Walk-In Patient Registration Modal */}
      {showWalkInModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 border border-slate-200 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold text-slate-900 mb-1">
              Walk-In Patient Registration
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Immediate triage intake and live OPD queue token issuance.
            </p>

            <form onSubmit={handleRegisterWalkIn} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Patient Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Farhan Sadik"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Age</label>
                  <input
                    type="number"
                    min="1"
                    max="110"
                    value={age}
                    onChange={(e) => setAge(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Gender</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as any)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Blood Group
                  </label>
                  <select
                    value={bloodGroup}
                    onChange={(e) => setBloodGroup(e.target.value as any)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Phone</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Assign Specialist Doctor
                </label>
                <select
                  value={doctorId}
                  onChange={(e) => setDoctorId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-medium"
                >
                  {doctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} — {d.department} (Fee: ৳{d.consultationFee} BDT)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Triage Priority
                </label>
                <select
                  value={triagePriority}
                  onChange={(e) => setTriagePriority(e.target.value as any)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-bold"
                >
                  <option value="low">Standard / Low</option>
                  <option value="medium">Medium Urgency</option>
                  <option value="high">High Urgency</option>
                  <option value="critical">Critical Emergency</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Chief Complaint
                </label>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Describe symptoms..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Known Allergies
                </label>
                <input
                  type="text"
                  value={allergies}
                  onChange={(e) => setAllergies(e.target.value)}
                  placeholder="Optional"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowWalkInModal(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-teal-700 hover:bg-teal-800 text-white font-bold rounded-lg cursor-pointer"
                >
                  Issue Token &amp; Check-In
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
