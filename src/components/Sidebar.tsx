import React from 'react';
import { useHospital, ActiveTab } from '../context/HospitalContext';
import {
  LayoutDashboard,
  Stethoscope,
  ClipboardList,
  Pill,
  Bed,
  ChevronRight,
  HardDrive,
  Mail,
  Globe,
  Lock,
  ArrowLeftRight
} from 'lucide-react';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const { activeTab, setActiveTab, queue, hospitalMetrics, currentUser, logoutToStaffPortal } =
    useHospital();

  const allPortalItems: {
    id: ActiveTab;
    label: string;
    sublabel: string;
    icon: typeof LayoutDashboard;
    badge: string | null;
    allowedRoles?: ('admin' | 'doctor' | 'receptionist' | 'pharmacist')[];
    featured?: boolean;
  }[] = [
    {
      id: 'admin',
      label: 'Admin Dashboard',
      sublabel: 'Doctors, Depts, Staff & Audit',
      icon: LayoutDashboard,
      badge: 'Admin',
      allowedRoles: ['admin']
    },
    {
      id: 'doctor',
      label: 'Doctor Dashboard',
      sublabel: 'Assigned Visits, Rx & Referrals',
      icon: Stethoscope,
      badge: 'Clinical',
      allowedRoles: ['doctor']
    },
    {
      id: 'receptionist',
      label: 'Reception Dashboard',
      sublabel: 'Confirmations, Walk-Ins & Queue',
      icon: ClipboardList,
      badge: `${queue.filter((q) => q.status !== 'done').length} Active`,
      allowedRoles: ['receptionist', 'admin']
    },
    {
      id: 'pharmacy',
      label: 'Pharmacy & Billing',
      sublabel: 'Stock, Dispense & BDT Checkout',
      icon: Pill,
      badge: 'BDT ৳',
      allowedRoles: ['pharmacist', 'admin']
    },
    {
      id: 'drive',
      label: 'Google Drive & Picker',
      sublabel: 'Cloud Scans & Records',
      icon: HardDrive,
      badge: 'Drive'
    },
    {
      id: 'gmail',
      label: 'Gmail Communications',
      sublabel: 'Clinical Dispatch & Inbox',
      icon: Mail,
      badge: 'Gmail'
    }
  ];

  // Only show staff dashboards authorized for the currently logged-in role!
  const visibleItems = allPortalItems.filter((item) => {
    if (!item.allowedRoles) return true;
    if (!currentUser) return false;
    return item.allowedRoles.includes(currentUser.role as any);
  });

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-40 md:hidden"
        />
      )}

      <aside
        className={`fixed md:sticky top-16 left-0 z-45 w-72 h-[calc(100vh-4rem)] bg-white border-r border-slate-200 p-4 flex flex-col justify-between overflow-y-auto transition-transform duration-200 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="space-y-6">
          <div>
            <button
              onClick={() => {
                setActiveTab('public');
                onClose();
              }}
              className="w-full mb-2 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-bold flex items-center justify-between cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-teal-700" />
                <span>Public Hospital Website</span>
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {currentUser && (
              <button
                onClick={() => {
                  logoutToStaffPortal();
                  onClose();
                }}
                className="w-full mb-4 px-3.5 py-2.5 rounded-xl border border-teal-200 bg-teal-50/70 hover:bg-teal-700 hover:text-white text-teal-900 text-xs font-bold flex items-center justify-between transition-colors cursor-pointer group"
              >
                <span className="flex items-center gap-2">
                  <ArrowLeftRight className="w-4 h-4 text-teal-700 group-hover:text-white" />
                  <span>Finish Desk → Staff Portal</span>
                </span>
                <ChevronRight className="w-3.5 h-3.5 opacity-70" />
              </button>
            )}

            <div className="px-3 mb-2 flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                {currentUser ? 'Authorized Modules' : 'Workspace Tools'}
              </span>
              {currentUser && (
                <span className="text-[10px] bg-teal-50 text-teal-800 border border-teal-200 px-1.5 py-0.5 rounded font-mono uppercase">
                  {currentUser.role}
                </span>
              )}
            </div>

            <nav className="space-y-1">
              {visibleItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      onClose();
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left transition-all group cursor-pointer ${
                      isActive
                        ? 'bg-teal-50 text-teal-900 font-semibold border border-teal-200'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50 border border-transparent'
                    }`}
                  >
                    <div
                      className={`p-2 rounded-lg transition-colors ${
                        isActive
                          ? 'bg-teal-700 text-white'
                          : item.featured
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs truncate">{item.label}</span>
                        {item.badge && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-bold shrink-0">
                            {item.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-400 truncate mt-0.5 font-normal">
                        {item.sublabel}
                      </p>
                    </div>
                  </button>
                );
              })}
            </nav>

            {!currentUser && (
              <div className="mt-4 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
                <div className="flex items-center gap-1.5 font-bold text-slate-800">
                  <Lock className="w-3.5 h-3.5 text-teal-700" />
                  <span>Staff Portals Protected</span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Doctor, Admin, Reception, and Pharmacy modules require staff login.
                </p>
                <button
                  onClick={() => {
                    setActiveTab('staff-login');
                    onClose();
                  }}
                  className="w-full py-2 rounded-lg bg-slate-900 hover:bg-teal-800 text-white font-bold text-xs cursor-pointer"
                >
                  Open Staff Login
                </button>
              </div>
            )}
          </div>

          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between text-xs font-bold text-slate-800">
              <span className="flex items-center gap-1.5">
                <Bed className="w-3.5 h-3.5 text-teal-700" />
                Bed Capacity
              </span>
              <span className="font-mono text-teal-700">
                {Math.round((hospitalMetrics.bedsOccupied / hospitalMetrics.bedTotal) * 100)}%
              </span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
              <div
                className="bg-teal-600 h-2 rounded-full"
                style={{
                  width: `${(hospitalMetrics.bedsOccupied / hospitalMetrics.bedTotal) * 100}%`
                }}
              />
            </div>
            <div className="flex justify-between text-[11px] text-slate-500">
              <span>{hospitalMetrics.bedsOccupied} Occupied</span>
              <span>{hospitalMetrics.bedTotal - hospitalMetrics.bedsOccupied} Free</span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
