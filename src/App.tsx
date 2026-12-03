import React, { useState } from 'react';
import { HospitalProvider, useHospital } from './context/HospitalContext';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { PublicHospitalSite } from './pages/PublicHospitalSite';
import { StaffLoginPortal } from './pages/StaffLoginPortal';
import { AdminDashboard } from './pages/AdminDashboard';
import { DoctorPortal } from './pages/DoctorPortal';
import { ReceptionistDesk } from './pages/ReceptionistDesk';
import { PharmacyBilling } from './pages/PharmacyBilling';
import { GoogleDriveHub } from './pages/GoogleDriveHub';
import { GmailCommunications } from './pages/GmailCommunications';

const MainContent: React.FC = () => {
  const { activeTab, currentUser } = useHospital();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Public Website (Default Unauthenticated Landing Page)
  if (activeTab === 'public') {
    return <PublicHospitalSite />;
  }

  // Separated 4-Portal Staff Authentication Screen
  if (activeTab === 'staff-login') {
    return <StaffLoginPortal />;
  }

  // Protected Role Guard Fallback: If someone accesses a staff portal unauthenticated, render Staff Login
  const isStaffTab =
    activeTab === 'admin' ||
    activeTab === 'doctor' ||
    activeTab === 'receptionist' ||
    activeTab === 'pharmacy';

  if (isStaffTab && !currentUser) {
    return <StaffLoginPortal />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <Navbar
        onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        sidebarOpen={sidebarOpen}
      />

      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 min-w-0 overflow-y-auto">
          {activeTab === 'admin' && currentUser?.role === 'admin' && <AdminDashboard />}
          {activeTab === 'doctor' && currentUser?.role === 'doctor' && <DoctorPortal />}
          {activeTab === 'receptionist' &&
            (currentUser?.role === 'receptionist' || currentUser?.role === 'admin') && (
              <ReceptionistDesk />
            )}
          {activeTab === 'pharmacy' &&
            (currentUser?.role === 'pharmacist' || currentUser?.role === 'admin') && (
              <PharmacyBilling />
            )}
          {activeTab === 'drive' && <GoogleDriveHub />}
          {activeTab === 'gmail' && <GmailCommunications />}
        </main>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <HospitalProvider>
      <MainContent />
    </HospitalProvider>
  );
}
