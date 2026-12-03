import { Appointment, ConfirmationChannel, ConfirmationDispatch } from '../types/hms';

export const HOSPITAL_NAME = 'MediPulse Hospital';
export const HOSPITAL_ADDRESS =
  'MediPulse Specialized Medical Center, House 45, Satmasjid Road, Dhanmondi, Dhaka-1209';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December'
];

export function getTodayLocalDateStr(referenceDate: Date = new Date()): string {
  const year = referenceDate.getFullYear();
  const month = String(referenceDate.getMonth() + 1).padStart(2, '0');
  const day = String(referenceDate.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getRelativeLocalDateStr(offsetDays: number, referenceDate: Date = new Date()): string {
  const d = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
  d.setDate(d.getDate() + offsetDays);
  return getTodayLocalDateStr(d);
}

export function formatReadableAppointmentDate(isoDate: string): string {
  if (!isoDate) return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return isoDate;
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  const monthName = MONTH_NAMES[monthIdx];
  if (!monthName || !day || !year) return isoDate;
  return `${day} ${monthName} ${year}`;
}

export function isScheduledDateToday(
  appointmentDate?: string,
  referenceDate: Date = new Date()
): boolean {
  if (!appointmentDate) return false;
  return appointmentDate.trim() === getTodayLocalDateStr(referenceDate);
}

export function getDateRestrictionMessage(
  appointmentDate: string,
  referenceDate: Date = new Date()
): string {
  const todayIso = getTodayLocalDateStr(referenceDate);
  const scheduledReadable = formatReadableAppointmentDate(appointmentDate);
  const todayReadable = formatReadableAppointmentDate(todayIso);
  return `Check-up Blocked: This appointment is scheduled for ${scheduledReadable} (${appointmentDate}), while today is ${todayReadable} (${todayIso}). Patients can only come for check-in and consultation on their exact scheduled appointment date.`;
}

export function formatAppointmentSms(params: {
  patientName: string;
  doctorName: string;
  department: string;
  appointmentDate: string;
  timeSlot: string;
  trackingCode: string;
}): string {
  const readableDate = formatReadableAppointmentDate(params.appointmentDate);
  return [
    'Appointment Confirmed!',
    '',
    `Dear ${params.patientName},`,
    '',
    'Your appointment has been successfully confirmed.',
    `- Doctor: ${params.doctorName}`,
    `- Department: ${params.department}`,
    `- Date: ${readableDate}`,
    `- Time: ${params.timeSlot}`,
    `- Patient ID: ${params.trackingCode}`,
    `Please visit ${HOSPITAL_NAME} on your scheduled date and time.`,
    '',
    'Thank you.',
    '',
    HOSPITAL_NAME
  ].join('\n');
}

export function formatAppointmentEmail(params: {
  patientName: string;
  trackingCode: string;
  doctorName: string;
  department: string;
  appointmentDate: string;
  timeSlot: string;
}): { subject: string; body: string } {
  const readableDate = formatReadableAppointmentDate(params.appointmentDate);
  const subject = 'Your MediPulse Appointment is Confirmed';
  const body = [
    'Dear Patient,',
    '',
    `Your appointment has been successfully confirmed by ${HOSPITAL_NAME}.`,
    '',
    'Appointment Details',
    `- Patient Name: ${params.patientName}`,
    `- Appointment ID: ${params.trackingCode}`,
    `- Doctor Name: ${params.doctorName}`,
    `- Department: ${params.department}`,
    `- Appointment Date: ${readableDate}`,
    `- Appointment Time: ${params.timeSlot}`,
    `- Hospital Address: ${HOSPITAL_ADDRESS}`,
    'Please arrive at the hospital on your scheduled date.',
    '',
    `Thank you for choosing ${HOSPITAL_NAME}.`
  ].join('\n');

  return { subject, body };
}

export function buildConfirmationDispatch(params: {
  appointment: Pick<
    Appointment,
    | 'patientName'
    | 'patientPhone'
    | 'patientEmail'
    | 'doctorName'
    | 'department'
    | 'appointmentDate'
    | 'timeSlot'
    | 'trackingCode'
  >;
  confirmedBy: string;
  channel?: ConfirmationChannel;
  deliveryMode?: 'simulated-gateway' | 'webhook-dispatched';
}): ConfirmationDispatch {
  const { appointment, confirmedBy } = params;
  const cleanEmail = (appointment.patientEmail || '').trim();
  const hasEmail = Boolean(cleanEmail && cleanEmail.includes('@'));

  const emailContent = formatAppointmentEmail({
    patientName: appointment.patientName,
    trackingCode: appointment.trackingCode,
    doctorName: appointment.doctorName,
    department: appointment.department,
    appointmentDate: appointment.appointmentDate,
    timeSlot: appointment.timeSlot
  });

  return {
    channel: 'email',
    smsSent: false,
    emailSent: hasEmail,
    emailRecipient: hasEmail ? cleanEmail : undefined,
    emailSubject: emailContent.subject,
    emailBody: emailContent.body,
    emailDeliveryStatus: hasEmail ? 'simulated' : 'not-requested',
    deliveryNote:
      params.deliveryMode === 'webhook-dispatched'
        ? 'Real confirmation email delivered to patient inbox.'
        : 'Preview Mode: Confirmation email saved in MediPulse & Public Status Tracker. Add SMTP_EMAIL + SMTP_APP_PASSWORD (or Resend / Brevo) in .env to deliver real emails automatically.',
    dispatchedAt: new Date().toISOString(),
    dispatchedBy: confirmedBy,
    deliveryMode: params.deliveryMode || 'simulated-gateway'
  };
}
