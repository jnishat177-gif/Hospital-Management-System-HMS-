import React, { useState, useEffect } from 'react';
import { 
  initAuth, googleSignIn, logout, getAccessToken 
} from '../services/googleAuth';
import { 
  listGmailMessages, sendGmailMessage, deleteGmailMessage, 
  getGmailProfile, GmailMessageSummary, GmailProfile 
} from '../services/gmailService';
import { useHospital } from '../context/HospitalContext';
import { User } from 'firebase/auth';
import { 
  Mail, Send, Inbox, Trash2, RefreshCw, AlertTriangle, 
  CheckCircle2, Sparkles, FileText, User as UserIcon, 
  Calendar, Stethoscope, Search, LogOut, Lock, X
} from 'lucide-react';

export const GmailCommunications: React.FC = () => {
  const { patients, doctors, appointments } = useHospital();

  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Messages state
  const [messages, setMessages] = useState<GmailMessageSummary[]>([]);
  const [profile, setProfile] = useState<GmailProfile | null>(null);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [mailboxView, setMailboxView] = useState<'inbox' | 'sent'>('inbox');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMessage, setSelectedMessage] = useState<GmailMessageSummary | null>(null);

  // Status alerts
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Compose Modal State
  const [showComposeModal, setShowComposeModal] = useState(false);
  const [recipient, setRecipient] = useState('alex.rivera@gmail.com');
  const [subject, setSubject] = useState('MediPulse: Your Scheduled Appointment Confirmation');
  const [bodyText, setBodyText] = useState(
    'Dear Alexander Rivera,\n\nYour clinical consultation with Dr. Marcus Vance (Cardiology) is confirmed for today at 09:30 AM in Cardio Suite 302.\n\nPlease arrive 10 minutes early at the outpatient reception desk to receive your triage token.\n\nWarm regards,\nMediPulse Clinical Operations Team'
  );

  // MANDATORY: User Confirmation for Destructive / Send Operations (Per Skill)
  const [showSendConfirmation, setShowSendConfirmation] = useState(false);
  const [isSending, setIsSending] = useState(false);

  // MANDATORY: User Confirmation for Message Deletion (Per Skill)
  const [messageToDelete, setMessageToDelete] = useState<GmailMessageSummary | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Initialize Auth
  useEffect(() => {
    const unsubscribe = initAuth(
      (authUser, authToken) => {
        setUser(authUser);
        setToken(authToken);
        setNeedsAuth(false);
        fetchMessages(authToken, mailboxView);
        fetchProfile(authToken);
      },
      () => {
        setUser(null);
        setToken(null);
        setNeedsAuth(true);
      }
    );
    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setErrorMessage(null);
    try {
      const result = await googleSignIn();
      if (result) {
        setUser(result.user);
        setToken(result.accessToken);
        setNeedsAuth(false);
        fetchMessages(result.accessToken, mailboxView);
        fetchProfile(result.accessToken);
      } else {
        setErrorMessage('Google sign-in popup was closed before finishing. Click Sign in with Google to try again.');
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Google sign-in could not be completed.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setToken(null);
    setMessages([]);
    setProfile(null);
    setNeedsAuth(true);
  };

  const fetchProfile = async (accessTokenToUse?: string) => {
    const activeToken = accessTokenToUse || token || (await getAccessToken());
    if (!activeToken) return;
    try {
      const prof = await getGmailProfile(activeToken);
      setProfile(prof);
    } catch {
      // profile fetch is non-blocking
    }
  };

  const fetchMessages = async (accessTokenToUse?: string, view: 'inbox' | 'sent' = 'inbox') => {
    const activeToken = accessTokenToUse || token || (await getAccessToken());
    if (!activeToken) return;

    setLoadingMessages(true);
    setErrorMessage(null);
    try {
      const query = view === 'sent' 
        ? `in:sent ${searchQuery}`.trim() 
        : `in:inbox ${searchQuery}`.trim();
      
      const list = await listGmailMessages(activeToken, query, 15);
      setMessages(list);
    } catch (err: any) {
      console.error('Error fetching messages:', err);
      setErrorMessage(err.message || 'Unable to load Gmail messages.');
    } finally {
      setLoadingMessages(false);
    }
  };

  // Quick Template Injectors
  const applyTemplate = (type: 'appointment' | 'prescription' | 'lab') => {
    const patient = patients[0];
    const doc = doctors[0];

    if (type === 'appointment') {
      setRecipient(patient.email);
      setSubject(`MediPulse Appointment Confirmation: ${patient.name}`);
      setBodyText(
        `Dear ${patient.name},\n\n` +
        `This is a confirmation for your upcoming outpatient appointment:\n` +
        `• Physician: ${doc.name} (${doc.specialization})\n` +
        `• Department: ${doc.department} — Room ${doc.roomNumber}\n` +
        `• Date: Today at 09:30 AM\n` +
        `• Consultation Fee: $${doc.consultationFee}\n\n` +
        `Please present your patient ID #${patient.id} upon check-in at the front desk.\n\n` +
        `Sincerely,\nMediPulse Clinical Front Desk`
      );
    } else if (type === 'prescription') {
      setRecipient(patient.email);
      setSubject(`Digital Clinical Prescription Summary - ${patient.name}`);
      setBodyText(
        `Dear ${patient.name},\n\n` +
        `Dr. ${doc.name} has signed and finalized your clinical consultation summary:\n\n` +
        `• Diagnosis: Stage 1 Essential Hypertension (Primary)\n` +
        `• Prescribed: Atorvastatin 20mg (Once daily at bedtime, 30 days)\n` +
        `• Instructions: Take after dinner with water. Monitor for muscle ache.\n` +
        `• Vitals Captured: BP 124/80 mmHg | Heart Rate 76 bpm | SpO2 99%\n\n` +
        `Your electronic prescription has been automatically routed to the Hospital Pharmacy.\n\n` +
        `In health,\nMediPulse Outpatient Care Unit`
      );
    } else if (type === 'lab') {
      setRecipient(patient.email);
      setSubject(`Diagnostic Pathology Results Notification - ${patient.name}`);
      setBodyText(
        `Dear ${patient.name},\n\n` +
        `Your requested laboratory results (12-Lead ECG & Lipid Fraction Profile) have been processed by Central Pathology.\n\n` +
        `Status: Verified by Clinical Laboratory Director.\n` +
        `You may review your full reports in the MediPulse Patient Portal or discuss them with Dr. ${doc.name} during your follow-up.\n\n` +
        `Best regards,\nCentral Pathology & Diagnostics Department`
      );
    }
    setShowComposeModal(true);
  };

  // Step 1 of Send: Open Confirmation Dialog (MANDATORY per skill)
  const handleInitiateSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipient || !subject) return;
    setShowSendConfirmation(true);
  };

  // Step 2 of Send: Execute Send after explicit user confirmation
  const executeSendEmail = async () => {
    const activeToken = token || (await getAccessToken());
    if (!activeToken) return;

    setIsSending(true);
    setErrorMessage(null);
    try {
      await sendGmailMessage(activeToken, {
        to: recipient,
        subject,
        body: bodyText
      });
      setShowSendConfirmation(false);
      setShowComposeModal(false);
      setSuccessMessage(`Email sent successfully via Gmail to "${recipient}"!`);
      setTimeout(() => setSuccessMessage(null), 5000);
      if (mailboxView === 'sent') fetchMessages(activeToken, 'sent');
    } catch (err: any) {
      console.error('Send error:', err);
      setErrorMessage(err.message || 'Failed to send email via Gmail API.');
    } finally {
      setIsSending(false);
    }
  };

  // Delete message execution after explicit confirmation (MANDATORY per skill)
  const executeDeleteMessage = async () => {
    if (!messageToDelete) return;
    const activeToken = token || (await getAccessToken());
    if (!activeToken) return;

    setIsDeleting(true);
    setErrorMessage(null);
    try {
      await deleteGmailMessage(activeToken, messageToDelete.id);
      setSuccessMessage(`Message was deleted from your Gmail account.`);
      setMessageToDelete(null);
      fetchMessages(activeToken, mailboxView);
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: any) {
      console.error('Delete message error:', err);
      setErrorMessage(err.message || 'Failed to delete message from Gmail.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="p-6 bg-linear-to-r from-red-900 via-rose-950 to-slate-900 text-white rounded-2xl shadow-md border border-red-800/40 relative overflow-hidden">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/20 text-red-300 text-xs font-semibold mb-2 border border-red-500/30">
              <Mail className="w-3.5 h-3.5" />
              <span>Google Workspace Email Gateway</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Gmail Clinical Communications Center
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              Send automated appointment reminders, dispatch signed prescription slips, deliver lab reports, and manage hospital communications via Gmail.
            </p>
          </div>

          {/* User Sign In Status */}
          <div className="flex items-center gap-3 shrink-0">
            {user ? (
              <div className="flex items-center gap-3 bg-white/10 p-2.5 rounded-xl border border-white/10 backdrop-blur-xs">
                {user.photoURL ? (
                  <img src={user.photoURL} alt={user.displayName || 'User'} className="w-9 h-9 rounded-full border border-rose-400" />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-rose-600 flex items-center justify-center font-bold text-white text-xs">
                    {user.email?.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="text-left text-xs">
                  <span className="font-bold block truncate max-w-36 text-white">{user.displayName || 'Gmail User'}</span>
                  <span className="text-[10px] text-rose-300 truncate block max-w-36">{user.email}</span>
                </div>
                <button
                  onClick={handleLogout}
                  title="Disconnect Gmail Account"
                  className="p-1.5 text-slate-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors ml-1"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              /* Official Google Sign-in button */
              <button
                onClick={handleLogin}
                disabled={isLoggingIn}
                className="gsi-material-button inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-white text-slate-800 hover:bg-slate-50 font-semibold text-xs shadow-md transition-all border border-slate-200 cursor-pointer disabled:opacity-50"
              >
                <div className="gsi-material-button-icon mr-2.5">
                  <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="w-4 h-4 block">
                    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                  </svg>
                </div>
                <span>{isLoggingIn ? 'Connecting...' : 'Sign in with Google'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Notifications / Alerts */}
      {errorMessage && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="font-bold">Gmail API Notice: </span>
            <span>{errorMessage}</span>
          </div>
        </div>
      )}

      {successMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2.5 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="font-semibold">{successMessage}</span>
        </div>
      )}

      {/* Quick Clinical Templates Bar */}
      <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-rose-600" />
            Quick Clinical Dispatch Templates
          </h3>
          <span className="text-[11px] text-slate-400">Click to prefill clinical email</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            onClick={() => applyTemplate('appointment')}
            disabled={needsAuth}
            className="p-3 text-left bg-slate-50 hover:bg-rose-50/60 rounded-xl border border-slate-200 hover:border-rose-300 transition-all text-xs disabled:opacity-50 cursor-pointer group"
          >
            <div className="flex items-center gap-2 text-rose-700 font-bold mb-1">
              <Calendar className="w-3.5 h-3.5" />
              <span>Appointment Confirmation</span>
            </div>
            <p className="text-[11px] text-slate-500">Send time slot, doctor room, and arrival prep to patient.</p>
          </button>

          <button
            onClick={() => applyTemplate('prescription')}
            disabled={needsAuth}
            className="p-3 text-left bg-slate-50 hover:bg-teal-50/60 rounded-xl border border-slate-200 hover:border-teal-300 transition-all text-xs disabled:opacity-50 cursor-pointer group"
          >
            <div className="flex items-center gap-2 text-teal-700 font-bold mb-1">
              <Stethoscope className="w-3.5 h-3.5" />
              <span>Prescription & Vitals</span>
            </div>
            <p className="text-[11px] text-slate-500">Email medication dosage and clinical instructions.</p>
          </button>

          <button
            onClick={() => applyTemplate('lab')}
            disabled={needsAuth}
            className="p-3 text-left bg-slate-50 hover:bg-sky-50/60 rounded-xl border border-slate-200 hover:border-sky-300 transition-all text-xs disabled:opacity-50 cursor-pointer group"
          >
            <div className="flex items-center gap-2 text-sky-700 font-bold mb-1">
              <FileText className="w-3.5 h-3.5" />
              <span>Diagnostic Lab Results</span>
            </div>
            <p className="text-[11px] text-slate-500">Notify patient that blood & ECG tests are completed.</p>
          </button>
        </div>
      </div>

      {/* Main Mailbox Interface */}
      <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-4">
        {/* Controls Bar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setMailboxView('inbox');
                fetchMessages(token || undefined, 'inbox');
              }}
              className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-colors ${
                mailboxView === 'inbox' ? 'bg-rose-600 text-white shadow-2xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Inbox className="w-3.5 h-3.5" />
              <span>Inbox</span>
            </button>

            <button
              onClick={() => {
                setMailboxView('sent');
                fetchMessages(token || undefined, 'sent');
              }}
              className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-colors ${
                mailboxView === 'sent' ? 'bg-rose-600 text-white shadow-2xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Send className="w-3.5 h-3.5" />
              <span>Sent</span>
            </button>

            {profile && (
              <span className="text-xs text-slate-400 font-mono hidden sm:inline ml-2">
                {profile.messagesTotal} total messages
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {/* Search */}
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search messages..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && fetchMessages(token || undefined, mailboxView)}
                disabled={needsAuth}
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden disabled:opacity-50"
              />
            </div>

            <button
              onClick={() => fetchMessages(token || undefined, mailboxView)}
              disabled={needsAuth || loadingMessages}
              className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors disabled:opacity-50 cursor-pointer"
              title="Refresh Messages"
            >
              <RefreshCw className={`w-4 h-4 ${loadingMessages ? 'animate-spin text-rose-600' : ''}`} />
            </button>

            <button
              onClick={() => setShowComposeModal(true)}
              disabled={needsAuth}
              className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Compose Email</span>
            </button>
          </div>
        </div>

        {/* Mailbox List Table */}
        {needsAuth ? (
          <div className="text-center py-12 px-4 space-y-3">
            <Lock className="w-12 h-12 text-slate-400 mx-auto opacity-50" />
            <h4 className="font-bold text-slate-800 text-sm">Gmail Authentication Required</h4>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Please sign in with your Google Account using the button above to view your Gmail inbox and dispatch clinical emails.
            </p>
            <div className="pt-2">
              <button
                onClick={handleLogin}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors"
              >
                Sign in with Google
              </button>
            </div>
          </div>
        ) : loadingMessages ? (
          <div className="text-center py-12 text-slate-500 text-xs">
            <RefreshCw className="w-8 h-8 text-rose-600 animate-spin mx-auto mb-2" />
            <span>Loading emails from Gmail API...</span>
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center py-10 text-slate-400 text-xs">
            <Inbox className="w-12 h-12 text-slate-300 mx-auto mb-2" />
            <p className="font-semibold text-slate-700">No Messages Found</p>
            <p className="text-slate-400">Your {mailboxView} is currently empty.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 uppercase text-[10px] font-semibold">
                  <th className="py-2.5 px-3">Sender / Recipient</th>
                  <th className="py-2.5 px-3">Subject & Snippet</th>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {messages.map((msg) => (
                  <tr 
                    key={msg.id} 
                    className={`hover:bg-slate-50 transition-colors ${msg.unread ? 'bg-rose-50/20 font-bold' : ''}`}
                  >
                    <td className="py-3 px-3 text-slate-900 font-semibold max-w-44 truncate">
                      {mailboxView === 'sent' ? msg.to || 'Recipient' : msg.from}
                    </td>
                    <td className="py-3 px-3">
                      <div 
                        onClick={() => setSelectedMessage(msg)}
                        className="cursor-pointer max-w-md"
                      >
                        <span className={`block truncate ${msg.unread ? 'text-slate-900 font-bold' : 'text-slate-800'}`}>
                          {msg.subject}
                        </span>
                        {msg.snippet && (
                          <span className="text-[11px] text-slate-400 truncate block font-normal">
                            {msg.snippet}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                      {msg.date}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        onClick={() => setMessageToDelete(msg)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                        title="Delete message from Gmail"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Compose Email Modal */}
      {showComposeModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Mail className="w-4 h-4 text-rose-600" />
                Compose Clinical Email
              </h3>
              <button onClick={() => setShowComposeModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleInitiateSend} className="space-y-3.5 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">To (Patient / Recipient Email)</label>
                <input
                  type="email"
                  required
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono text-slate-800 focus:outline-hidden focus:border-rose-500"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Subject</label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg font-semibold text-slate-800 focus:outline-hidden focus:border-rose-500"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Message Body</label>
                <textarea
                  rows={8}
                  required
                  value={bodyText}
                  onChange={(e) => setBodyText(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono text-xs text-slate-800 leading-relaxed focus:outline-hidden focus:border-rose-500"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowComposeModal(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Review & Send Email</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MANDATORY EXPLICIT USER CONFIRMATION MODAL BEFORE SENDING EMAIL (Per Skill) */}
      {showSendConfirmation && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-55 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 text-xs">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center mb-3">
              <Send className="w-5 h-5" />
            </div>

            <h3 className="text-base font-extrabold text-slate-900 mb-1">
              Confirm Email Dispatch via Gmail?
            </h3>
            <p className="text-slate-600 leading-relaxed mb-3">
              Are you sure you want to send this email message from your authorized Gmail account?
            </p>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5 mb-4 text-[11px]">
              <div><strong className="text-slate-700">Recipient:</strong> <span className="font-mono text-slate-900">{recipient}</span></div>
              <div><strong className="text-slate-700">Subject:</strong> <span className="font-semibold text-slate-900">{subject}</span></div>
              <div className="pt-1 text-slate-500 italic max-h-16 overflow-hidden text-ellipsis line-clamp-2">"{bodyText}"</div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowSendConfirmation(false)}
                className="px-4 py-2 font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeSendEmail}
                disabled={isSending}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-extrabold rounded-lg shadow-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                {isSending ? 'Sending via Gmail...' : 'Confirm & Send Email'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MANDATORY EXPLICIT USER CONFIRMATION MODAL BEFORE DELETING EMAIL (Per Skill) */}
      {messageToDelete && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-55 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 text-xs">
            <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center mb-3">
              <AlertTriangle className="w-5 h-5" />
            </div>

            <h3 className="text-base font-extrabold text-slate-900 mb-1">
              Delete Email from Gmail?
            </h3>
            <p className="text-slate-600 leading-relaxed mb-3">
              Are you sure you want to permanently delete the message <strong className="text-slate-900 font-semibold">"{messageToDelete.subject}"</strong> from your Gmail mailbox? This operation cannot be undone.
            </p>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-slate-500 mb-4 font-mono text-[11px]">
              <div>ID: {messageToDelete.id}</div>
              <div>From: {messageToDelete.from}</div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setMessageToDelete(null)}
                className="px-4 py-2 font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeDeleteMessage}
                disabled={isDeleting}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-extrabold rounded-lg shadow-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? 'Deleting...' : 'Confirm & Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Message Detail Viewer Drawer */}
      {selectedMessage && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 text-xs max-h-[85vh] overflow-y-auto">
            <div className="flex justify-between items-start pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">{selectedMessage.subject}</h3>
                <p className="text-[11px] text-slate-500 mt-0.5">From: {selectedMessage.from}</p>
                {selectedMessage.to && <p className="text-[11px] text-slate-500">To: {selectedMessage.to}</p>}
              </div>
              <button onClick={() => setSelectedMessage(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="my-4 p-4 bg-slate-50 rounded-xl border border-slate-200 text-slate-800 leading-relaxed font-mono whitespace-pre-wrap">
              {selectedMessage.snippet || '(No snippet available for this message)'}
            </div>

            <div className="flex justify-between items-center pt-2 border-t border-slate-100">
              <span className="font-mono text-slate-400">{selectedMessage.date}</span>
              <button
                onClick={() => setSelectedMessage(null)}
                className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
