import React, { useState, useEffect } from 'react';
import { useHospital } from '../context/HospitalContext';
import {
  Activity,
  Bell,
  AlertOctagon,
  RefreshCw,
  Menu,
  X,
  ShieldAlert,
  Stethoscope,
  Calendar,
  Download,
  LogOut,
  Pill,
  Globe,
  ChevronDown,
  ArrowLeftRight
} from 'lucide-react';
import { UserRole } from '../types/hms';

interface NavbarProps {
  onToggleSidebar?: () => void;
  sidebarOpen?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({ onToggleSidebar, sidebarOpen }) => {
  const {
    currentUser,
    logoutStaff,
    logoutToStaffPortal,
    notifications,
    markNotificationAsRead,
    simulateLiveEmergency,
    resetAllHospitalData,
    activeTab,
    setActiveTab
  } = useHospital();

  const [time, setTime] = useState<string>('');
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [showZipMenu, setShowZipMenu] = useState(false);
  const [isDownloadingZip, setIsDownloadingZip] = useState(false);
  const [showHiddenExport, setShowHiddenExport] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('export') === '1';
  });

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.shiftKey && (e.code === 'KeyZ' || e.key.toLowerCase() === 'z')) {
        e.preventDefault();
        setShowHiddenExport((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const downloadVerifiedZip = async (url: string, filename: string) => {
    try {
      setIsDownloadingZip(true);
      const res = await fetch(url);
      if (!res.ok) throw new Error('Download failed');
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
    } catch {
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } finally {
      setIsDownloadingZip(false);
      setShowZipMenu(false);
    }
  };

  useEffect(() => {
    const updateTime = () => {
      setTime(
        new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Filter notifications relevant to current user (Doctor receives only own + general alerts)
  const visibleNotifs = notifications.filter((n) => {
    if (!currentUser) return false;
    if (currentUser.role === 'doctor') {
      if (n.targetDoctorId) return n.targetDoctorId === currentUser.doctorId;
      return n.targetRole === 'doctor' || !n.targetRole;
    }
    return true;
  });
  const unreadNotifs = visibleNotifs.filter((n) => !n.read);

  const roleLabels: Record<UserRole, { label: string; icon: typeof ShieldAlert; color: string }> = {
    admin: {
      label: 'Admin Portal',
      icon: ShieldAlert,
      color: 'bg-slate-100 text-slate-800 border-slate-300'
    },
    doctor: {
      label: 'Doctor Portal',
      icon: Stethoscope,
      color: 'bg-teal-50 text-teal-800 border-teal-200'
    },
    receptionist: {
      label: 'Reception Portal',
      icon: Calendar,
      color: 'bg-sky-50 text-sky-800 border-sky-200'
    },
    pharmacist: {
      label: 'Pharmacy Portal',
      icon: Pill,
      color: 'bg-emerald-50 text-emerald-800 border-emerald-200'
    },
    patient: {
      label: 'Patient View',
      icon: Globe,
      color: 'bg-slate-100 text-slate-700 border-slate-200'
    }
  };

  const roleMeta = currentUser ? roleLabels[currentUser.role] : roleLabels.patient;
  const RoleIcon = roleMeta.icon;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Left: Mobile Toggle & Clean Brand Lockup */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onToggleSidebar}
            className="md:hidden p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
            aria-label="Toggle Navigation"
          >
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <button
            onClick={() => setActiveTab('public')}
            className="flex items-center gap-2.5 text-left cursor-pointer shrink-0"
          >
            <div className="w-9 h-9 rounded-xl bg-teal-700 flex items-center justify-center text-white">
              <Activity className="w-5 h-5 stroke-[2.4]" />
            </div>
            <div>
              <span className="font-extrabold text-lg text-slate-900 tracking-tight block leading-none">
                MediPulse
              </span>
              <span className="text-[11px] text-slate-500 hidden sm:block font-medium mt-0.5">
                {currentUser ? `${currentUser.name} (${currentUser.staffId || currentUser.role})` : 'Hospital Operations'}
              </span>
            </div>
          </button>
        </div>

        {/* Center Clock */}
        <div className="hidden xl:flex items-center gap-3 text-xs font-medium text-slate-600 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">
          <span className="font-semibold text-slate-700">{roleMeta.label}</span>
          <span className="text-slate-300">|</span>
          <span className="font-mono text-slate-900">{time}</span>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setActiveTab('public')}
            className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5 text-teal-700" />
            <span className="hidden sm:inline">Public Website</span>
          </button>

          {currentUser && (currentUser.role === 'receptionist' || currentUser.role === 'admin') && (
            <button
              onClick={() => simulateLiveEmergency()}
              title="Simulate Inbound Code Red Emergency"
              className="hidden sm:flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 cursor-pointer"
            >
              <AlertOctagon className="w-3.5 h-3.5" />
              <span>Code Red</span>
            </button>
          )}

          {/* Authenticated Role Badge (No free role switch allowed!) */}
          {currentUser && (
            <div
              className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold rounded-lg border ${roleMeta.color}`}
            >
              <RoleIcon className="w-3.5 h-3.5" />
              <span>{roleMeta.label}</span>
            </div>
          )}

          {/* Notifications Bell (Authenticated Staff Only) */}
          {currentUser && (
            <div className="relative">
              <button
                onClick={() => setShowNotifMenu((s) => !s)}
                className="relative p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadNotifs.length > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-rose-600 text-white text-[9px] font-bold flex items-center justify-center">
                    {unreadNotifs.length}
                  </span>
                )}
              </button>

              {showNotifMenu && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-xl shadow-2xl border border-slate-200 p-3 z-50 max-h-96 overflow-y-auto">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100 mb-2">
                    <span className="font-bold text-xs text-slate-900">
                      Portal Notifications
                    </span>
                    <span className="text-[11px] text-teal-700 font-semibold">
                      {unreadNotifs.length} unread
                    </span>
                  </div>

                  <div className="space-y-2">
                    {visibleNotifs.slice(0, 8).map((notif) => (
                      <div
                        key={notif.id}
                        onClick={() => markNotificationAsRead(notif.id)}
                        className={`p-2.5 rounded-lg text-xs cursor-pointer ${
                          notif.read
                            ? 'bg-slate-50 text-slate-600'
                            : 'bg-teal-50/70 border border-teal-200 text-slate-900'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-0.5">
                          <span className="font-bold">{notif.title}</span>
                          <span className="text-[10px] text-slate-400">{notif.timestamp}</span>
                        </div>
                        <p className="text-[11px] text-slate-600">{notif.message}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Hidden Source Archive Export (Alt+Shift+Z or ?export=1) */}
          {showHiddenExport && (
            <div className="relative">
              <button
                onClick={() => setShowZipMenu((s) => !s)}
                disabled={isDownloadingZip}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold rounded-lg bg-teal-700 hover:bg-teal-800 text-white cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">ZIP</span>
                <ChevronDown className="w-3 h-3 opacity-80" />
              </button>

              {showZipMenu && (
                <div className="absolute right-0 mt-2 w-72 bg-white rounded-xl shadow-2xl border border-slate-200 p-3 z-50 space-y-2 text-xs">
                  <button
                    onClick={() =>
                      downloadVerifiedZip(
                        '/medipulse-hms-source-code.zip',
                        'medipulse-hms-source-code.zip'
                      )
                    }
                    className="w-full text-left p-2.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 cursor-pointer"
                  >
                    <span className="font-bold text-emerald-900 block">
                      Source Code ZIP (VS Code Ready)
                    </span>
                    <span className="text-[11px] text-emerald-700">
                      Clean Windows/Mac/Linux project with UI photos
                    </span>
                  </button>
                  <button
                    onClick={() =>
                      downloadVerifiedZip(
                        '/medipulse-hms-full-code.zip',
                        'medipulse-hms-full-code.zip'
                      )
                    }
                    className="w-full text-left p-2.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 cursor-pointer"
                  >
                    <span className="font-bold text-slate-900 block">
                      Full Project Archive ZIP
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Complete workspace source archive
                    </span>
                  </button>
                </div>
              )}
            </div>
          )}

          {currentUser && currentUser.role === 'admin' && (
            <button
              onClick={() => {
                if (window.confirm('Reset hospital demonstration dataset to baseline?')) {
                  resetAllHospitalData();
                }
              }}
              title="Reset Hospital Data"
              className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          )}

          {currentUser ? (
            <div className="flex items-center gap-1.5">
              <button
                onClick={logoutToStaffPortal}
                title="Finish current desk work and return to Staff Portal"
                className="px-3 py-1.5 rounded-lg border border-teal-600 bg-teal-50 hover:bg-teal-700 hover:text-white text-teal-800 text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Staff Portal</span>
              </button>
              <button
                onClick={logoutStaff}
                title="Sign out to Public Hospital Website"
                className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          ) : (
            <button
              onClick={() => setActiveTab('staff-login')}
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-teal-800 text-white text-xs font-bold whitespace-nowrap cursor-pointer"
            >
              Staff Login
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
