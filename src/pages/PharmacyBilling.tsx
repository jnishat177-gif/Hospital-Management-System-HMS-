import React, { useState, useMemo } from 'react';
import { jsPDF } from 'jspdf';
import { useHospital } from '../context/HospitalContext';
import {
  Pill,
  CreditCard,
  Printer,
  Search,
  FileText,
  Smartphone,
  Wallet,
  Plus,
  CheckCircle2,
  AlertTriangle,
  PackageCheck,
  Receipt,
  Download,
  X,
  ArrowRight,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Clock,
  KeyRound,
  Phone,
  Hash,
  ArrowLeftRight
} from 'lucide-react';
import { ConsultationRecord, Invoice } from '../types/hms';

type PharmacySubTab = 'prescriptions' | 'billing' | 'inventory' | 'sales';
type BdPaymentChannel = 'bKash' | 'Nagad' | 'Card' | 'Cash On';

export const PharmacyBilling: React.FC = () => {
  const {
    consultations,
    patients,
    appointments,
    medicines,
    invoices,
    pharmacySales,
    doctors,
    addMedicine,
    restockMedicine,
    dispenseConsultation,
    recordDispenseSafetyBlock,
    createCustomUnifiedInvoice,
    payInvoice
  } = useHospital();

  const [subTab, setSubTab] = useState<PharmacySubTab>('prescriptions');
  const [searchTerm, setSearchTerm] = useState('');
  const [rxSearchTerm, setRxSearchTerm] = useState('');
  const [showPendingRxOnly, setShowPendingRxOnly] = useState(false);
  const [medSearch, setMedSearch] = useState('');
  const [actionFeedback, setActionFeedback] = useState<{ ok: boolean; msg: string } | null>(
    null
  );

  // Safety Verification Gate Modal State (Anti-Wrong-Medicine / Same-Name Protection)
  const [verifyingConsult, setVerifyingConsult] = useState<ConsultationRecord | null>(null);
  const [verifyCodeInput, setVerifyCodeInput] = useState('');
  const [confirmDemographicsChecked, setConfirmDemographicsChecked] = useState(false);
  const [confirmAllergyMedChecked, setConfirmAllergyMedChecked] = useState(false);
  const [verifyError, setVerifyError] = useState<{
    msg: string;
    matchedOtherConsult?: ConsultationRecord;
  } | null>(null);

  // Side-by-Side Same-Name Comparison Modal
  const [comparingName, setComparingName] = useState<string | null>(null);

  // Payment Checkout Modal State (bKash, Nagad, Card, Cash On in BDT)
  const [payingInvoice, setPayingInvoice] = useState<Invoice | null>(null);
  const [paymentChannel, setPaymentChannel] = useState<BdPaymentChannel>('bKash');
  const [mfsPhone, setMfsPhone] = useState('01711-234567');
  const [mfsTrxId, setMfsTrxId] = useState('');
  const [cardLast4, setCardLast4] = useState('4242');
  const [cardHolder, setCardHolder] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  // Full Payment Receipt Print Modal
  const [receiptInvoice, setReceiptInvoice] = useState<Invoice | null>(null);

  // Add Medicine Modal
  const [showAddMedModal, setShowAddMedModal] = useState(false);
  const [medName, setMedName] = useState('');
  const [medGeneric, setMedGeneric] = useState('');
  const [medCat, setMedCat] = useState('Cardiovascular');
  const [medPrice, setMedPrice] = useState(15);
  const [medStock, setMedStock] = useState(200);
  const [medMfg, setMedMfg] = useState('Square Pharmaceuticals');

  // Custom Unified Bill Modal (Dr Fee + Lab Fee + Pharmacy Medicine)
  const [showCustomBillModal, setShowCustomBillModal] = useState(false);
  const [cbPatientName, setCbPatientName] = useState('');
  const [cbPhone, setCbPhone] = useState('+880 17');
  const [cbDoctorName, setCbDoctorName] = useState(doctors[0]?.name || 'Dr. Marcus Vance');
  const [cbDocFee, setCbDocFee] = useState(doctors[0]?.consultationFee || 1200);
  const [cbLabFee, setCbLabFee] = useState(650);
  const [cbMedId, setCbMedId] = useState(medicines[0]?.id || '');
  const [cbMedQty, setCbMedQty] = useState(20);

  const totalCollectedBdt = invoices
    .filter((i) => i.status === 'paid')
    .reduce((acc, i) => acc + i.totalAmount, 0);
  const totalPendingBdt = invoices
    .filter((i) => i.status !== 'paid')
    .reduce((acc, i) => acc + i.totalAmount, 0);

  // Resolve full clinical & demographic metadata for any consultation (including legacy records)
  const resolveRxMeta = (c: ConsultationRecord) => {
    const pat = patients.find((p) => p.id === c.patientId);
    const appt = appointments.find((a) => a.id === c.appointmentId);
    const name = c.patientName || pat?.name || appt?.patientName || c.patientId;
    const phone = c.patientPhone || pat?.contactNumber || appt?.patientPhone || 'N/A';
    const phoneDigits = phone.replace(/\D/g, '');
    const phoneLast4 = phoneDigits.length >= 4 ? phoneDigits.slice(-4) : '';
    const tokenNumber = c.tokenNumber ?? appt?.tokenNumber;
    const trackingCode = c.trackingCode || appt?.trackingCode || 'Walk-In';
    const rxCode =
      c.rxCode || `RX-${c.id.replace(/[^a-zA-Z0-9]/g, '').slice(-6).toUpperCase()}`;
    const dispensePin =
      c.dispensePin ||
      String(
        1000 +
          (Math.abs(
            c.id.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7)
          ) %
            9000)
      );
    const age = c.patientAge ?? pat?.age ?? appt?.patientAge;
    const gender = c.patientGender || pat?.gender || appt?.patientGender;
    const bloodGroup = c.patientBloodGroup || pat?.bloodGroup;
    const allergies =
      (c.patientAllergies && c.patientAllergies.length > 0
        ? c.patientAllergies
        : pat?.knownAllergies) || [];
    const signedTime =
      c.signedAtPrecise ||
      (c.date
        ? new Date(c.date).toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
          })
        : 'Recent');

    return {
      name,
      normalizedName: name.trim().toLowerCase().replace(/\s+/g, ' '),
      phone,
      phoneLast4,
      tokenNumber,
      trackingCode,
      rxCode,
      dispensePin,
      age,
      gender,
      bloodGroup,
      allergies,
      signedTime
    };
  };

  // Detect Same-Name Patient Collisions across consultations
  const sameNameCollisionMap = useMemo(() => {
    const map = new Map<string, ConsultationRecord[]>();
    consultations.forEach((c) => {
      const key = (c.patientName || c.patientId).trim().toLowerCase().replace(/\s+/g, ' ');
      const list = map.get(key) || [];
      list.push(c);
      map.set(key, list);
    });
    return map;
  }, [consultations]);

  const collidingNamesList = useMemo(() => {
    const names: { key: string; displayName: string; count: number; sameDoctor: boolean }[] = [];
    sameNameCollisionMap.forEach((list, key) => {
      if (list.length > 1) {
        const docSet = new Set(list.map((x) => x.doctorId));
        names.push({
          key,
          displayName: list[0].patientName || key,
          count: list.length,
          sameDoctor: docSet.size < list.length
        });
      }
    });
    return names;
  }, [sameNameCollisionMap]);

  const filteredConsultations = useMemo(() => {
    const q = rxSearchTerm.trim().toLowerCase().replace(/^#/, '');
    return consultations.filter((c) => {
      if (showPendingRxOnly && c.dispensed) return false;
      if (!q) return true;
      const meta = resolveRxMeta(c);
      return (
        meta.name.toLowerCase().includes(q) ||
        meta.rxCode.toLowerCase().includes(q) ||
        meta.trackingCode.toLowerCase().includes(q) ||
        meta.dispensePin.toLowerCase() === q ||
        (meta.tokenNumber !== undefined && String(meta.tokenNumber) === q) ||
        meta.phone.toLowerCase().includes(q) ||
        c.doctorName.toLowerCase().includes(q)
      );
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [consultations, rxSearchTerm, showPendingRxOnly, patients, appointments]);

  const filteredInvoices = invoices.filter(
    (inv) =>
      inv.patientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inv.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (inv.rxCode || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (inv.patientPhone || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredMedicines = medicines.filter(
    (m) =>
      m.name.toLowerCase().includes(medSearch.toLowerCase()) ||
      m.genericName.toLowerCase().includes(medSearch.toLowerCase()) ||
      m.category.toLowerCase().includes(medSearch.toLowerCase())
  );

  const openCheckoutModal = (inv: Invoice) => {
    setPayingInvoice(inv);
    setCardHolder(inv.patientName);
    setMfsTrxId(`BD${Math.floor(1000000 + Math.random() * 8999999)}`);
  };

  // Opens Mandatory 2-Factor Verification Gate instead of blindly dispensing
  const openVerificationGate = (consult: ConsultationRecord) => {
    setVerifyingConsult(consult);
    setVerifyCodeInput('');
    setConfirmDemographicsChecked(false);
    setConfirmAllergyMedChecked(false);
    setVerifyError(null);
  };

  const matchesConsultationToken = (c: ConsultationRecord, cleanInput: string) => {
    if (!cleanInput) return false;
    const meta = resolveRxMeta(c);
    const normalized = cleanInput.toLowerCase().replace(/^#/, '').trim();
    if (!normalized) return false;
    if (normalized === meta.dispensePin.toLowerCase()) return true;
    if (meta.tokenNumber !== undefined && normalized === String(meta.tokenNumber)) return true;
    if (normalized === meta.trackingCode.toLowerCase()) return true;
    if (normalized === meta.rxCode.toLowerCase()) return true;
    if (meta.phoneLast4 && normalized === meta.phoneLast4) return true;
    return false;
  };

  const handleConfirmVerifiedDispense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyingConsult) return;

    const cleanInput = verifyCodeInput.trim();
    if (!cleanInput) {
      setVerifyError({
        msg: 'Enter the patient Token #, 4-digit Dispense PIN, Rx Code, or Phone Last-4 digits before dispensing.'
      });
      return;
    }

    const isExactMatch = matchesConsultationToken(verifyingConsult, cleanInput);
    if (!isExactMatch) {
      // Check if the entered code belongs to ANOTHER patient (e.g., same-name Patient #2 came before #1!)
      const otherMatch = consultations.find(
        (c) => c.id !== verifyingConsult.id && matchesConsultationToken(c, cleanInput)
      );
      const selectedMeta = resolveRxMeta(verifyingConsult);

      if (otherMatch) {
        const otherMeta = resolveRxMeta(otherMatch);
        recordDispenseSafetyBlock(
          `${selectedMeta.rxCode} (${selectedMeta.name})`,
          `Intercepted mismatch: Counter input "${cleanInput}" belongs to ${otherMeta.name} (Token #${otherMeta.tokenNumber ?? '—'}, Age ${otherMeta.age ?? '—'}, ${otherMeta.rxCode}), NOT ${selectedMeta.rxCode}.`
        );
        setVerifyError({
          msg: `WRONG PATIENT INTERCEPTED! "${cleanInput}" belongs to ${otherMeta.name} (Token #${
            otherMeta.tokenNumber ?? '—'
          } • Age ${otherMeta.age ?? '—'}y • Phone ${otherMeta.phone} • ${otherMeta.rxCode} @ ${
            otherMeta.signedTime
          }), NOT this prescription (${selectedMeta.rxCode} / Token #${
            selectedMeta.tokenNumber ?? '—'
          }).`,
          matchedOtherConsult: otherMatch
        });
      } else {
        recordDispenseSafetyBlock(
          `${selectedMeta.rxCode} (${selectedMeta.name})`,
          `Blocked dispensing due to unrecognized verification input "${cleanInput}".`
        );
        setVerifyError({
          msg: `Verification code "${cleanInput}" does not match ${selectedMeta.name}'s Rx (${selectedMeta.rxCode} / Token #${
            selectedMeta.tokenNumber ?? '—'
          } / Phone ending ${selectedMeta.phoneLast4 || 'N/A'}). Dispensing blocked for patient safety.`
        });
      }
      return;
    }

    if (!confirmDemographicsChecked || !confirmAllergyMedChecked) {
      setVerifyError({
        msg: 'Please tick both clinical safety checklists (Age/Phone identity & Allergy/Medicine cross-check) before confirming.'
      });
      return;
    }

    const meta = resolveRxMeta(verifyingConsult);
    const verifiedMethod = `Verified via "${cleanInput.toUpperCase()}" (${meta.rxCode} / Token #${
      meta.tokenNumber ?? '—'
    })`;
    const res = dispenseConsultation(verifyingConsult.id, verifiedMethod);
    setVerifyingConsult(null);
    setActionFeedback({ ok: res.success, msg: res.message });
    if (res.success && res.invoice) {
      if (res.invoice.status !== 'paid') {
        openCheckoutModal(res.invoice);
      } else {
        setReceiptInvoice(res.invoice);
      }
    }
    setTimeout(() => setActionFeedback(null), 6000);
  };

  const handleSettlePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingInvoice) return;
    setIsProcessing(true);

    setTimeout(() => {
      let txId = `CASH-${Date.now().toString().slice(-6)}`;
      if (paymentChannel === 'bKash' || paymentChannel === 'Nagad') {
        txId = mfsTrxId.trim() || `MFS-${Date.now().toString().slice(-6)}`;
      } else if (paymentChannel === 'Card') {
        txId = `CARD-${cardLast4 || '4242'}-${Date.now().toString().slice(-4)}`;
      }

      const res = payInvoice(payingInvoice.id, paymentChannel, {
        transactionId: txId,
        mfsNumber: mfsPhone,
        cardLast4
      });
      setIsProcessing(false);
      setPayingInvoice(null);
      if (res.updatedInvoice) {
        setReceiptInvoice(res.updatedInvoice);
      }
    }, 450);
  };

  const handleDownloadPdfReceipt = (inv: Invoice) => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text('MediPulse Specialized Medical Center & Pharmacy', 14, 18);
    doc.setFontSize(10);
    doc.text(`Official Unified Payment Receipt (BDT) • Invoice #${inv.invoiceNumber}`, 14, 25);
    doc.line(14, 29, 196, 29);

    doc.text(`Patient Name: ${inv.patientName}`, 14, 38);
    doc.text(`Physician: ${inv.doctorName || 'Consultant Physician'}`, 14, 44);
    doc.text(`Billing Date: ${inv.date}`, 14, 50);
    doc.text(`Payment Channel: ${inv.paymentMethod || 'Cash On'}`, 14, 56);
    doc.text(`Transaction ID: ${inv.transactionId || 'N/A'}`, 14, 62);
    doc.text(`Status: PAID & SETTLED`, 14, 68);

    doc.line(14, 73, 196, 73);
    let y = 81;
    doc.setFontSize(10);
    doc.text('Itemized Charges Breakdown:', 14, y);
    y += 7;
    inv.services.forEach((s) => {
      doc.text(`- ${s.description}`, 14, y);
      doc.text(`BDT ${s.amount.toLocaleString()}`, 196, y, { align: 'right' });
      y += 6;
    });
    doc.line(14, y + 2, 196, y + 2);
    y += 10;
    doc.setFontSize(12);
    doc.text(`TOTAL PAID (BDT):`, 14, y);
    doc.text(`BDT ${inv.totalAmount.toLocaleString()}.00`, 196, y, { align: 'right' });

    doc.save(`${inv.invoiceNumber}_MediPulse_Receipt.pdf`);
  };

  const handleAddMedicineSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!medName.trim()) return;
    addMedicine({
      name: medName.trim(),
      genericName: medGeneric.trim() || medName.trim(),
      category: medCat,
      dosageForm: 'Tablet',
      unitPrice: Number(medPrice),
      stockQty: Number(medStock),
      reorderLevel: 50,
      expiryDate: '2028-06-30',
      manufacturer: medMfg
    });
    setShowAddMedModal(false);
    setMedName('');
    setMedGeneric('');
  };

  const handleCreateCustomBillSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cbPatientName.trim()) return;
    const res = createCustomUnifiedInvoice({
      patientName: cbPatientName.trim(),
      patientPhone: cbPhone,
      doctorName: cbDoctorName,
      doctorFee: Number(cbDocFee),
      labFee: Number(cbLabFee),
      medicineItems: cbMedId ? [{ medicineId: cbMedId, quantity: Number(cbMedQty) }] : []
    });
    setActionFeedback({ ok: res.success, msg: res.message });
    if (res.success && res.invoice) {
      setShowCustomBillModal(false);
      setCbPatientName('');
      openCheckoutModal(res.invoice);
    }
  };

  return (
    <div className="space-y-6">
      {/* Pharmacy & Unified Billing Header */}
      <div className="p-5 bg-white rounded-2xl border border-slate-200 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-widest text-emerald-700">
            Pharmacy Dispensary &amp; Unified Billing Counter
          </span>
          <h2 className="text-xl font-extrabold text-slate-900 mt-0.5">
            Prescriptions, Medicine Stock &amp; BDT Counter Checkout
          </h2>
          <p className="text-xs text-slate-500">
            Verify stock availability, dispense doctor Rx, combine Doctor + Lab + Pharmacy fees in BD Taka (৳), and settle via bKash, Nagad, Card, or Cash On.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="px-3.5 py-2 bg-emerald-50 rounded-xl border border-emerald-200">
            <span className="text-slate-500 block text-[10px] uppercase font-bold">
              Collected (BDT)
            </span>
            <span className="font-mono font-extrabold text-emerald-800 text-sm">
              ৳{totalCollectedBdt.toLocaleString()}
            </span>
          </div>
          <div className="px-3.5 py-2 bg-amber-50 rounded-xl border border-amber-200">
            <span className="text-slate-500 block text-[10px] uppercase font-bold">
              Pending Dues (BDT)
            </span>
            <span className="font-mono font-extrabold text-amber-800 text-sm">
              ৳{totalPendingBdt.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {actionFeedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center gap-2 font-semibold ${
            actionFeedback.ok
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {actionFeedback.ok ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          <span>{actionFeedback.msg}</span>
        </div>
      )}

      {/* Pharmacy Sub-Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        {[
          {
            id: 'prescriptions',
            label: `Doctor Prescriptions (${consultations.length})`,
            icon: FileText
          },
          {
            id: 'billing',
            label: `Unified BDT Billing (${invoices.length})`,
            icon: CreditCard
          },
          {
            id: 'inventory',
            label: `Medicine Stock (${medicines.length})`,
            icon: Pill
          },
          {
            id: 'sales',
            label: `Sales Records (${pharmacySales.length})`,
            icon: Receipt
          }
        ].map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setSubTab(tab.id as PharmacySubTab)}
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

      {/* ==================== TAB 1: DOCTOR PRESCRIPTIONS & SAFETY VERIFICATION ==================== */}
      {subTab === 'prescriptions' && (
        <div className="space-y-4">
          {/* Same-Name Patient Collision Warning Banner */}
          {collidingNamesList.length > 0 && (
            <div className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-300 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
              <div className="flex items-start gap-3">
                <ShieldAlert className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <span className="font-extrabold text-amber-900 uppercase tracking-wide block">
                    Duplicate / Same-Name Patient Safety Alert Active
                  </span>
                  <p className="text-amber-900 mt-0.5">
                    Multiple prescriptions share the exact same name (
                    {collidingNamesList
                      .map(
                        (n) =>
                          `${n.displayName} (${n.count} Rx${
                            n.sameDoctor ? ', Same Doctor' : ''
                          })`
                      )
                      .join('; ')}
                    ). <strong>2-Factor Counter Verification</strong> (Token #, 4-Digit Dispense PIN, or Phone Last-4) +{' '}
                    <strong>Age/Allergy Check</strong> is mandatory before dispensing to prevent wrong-patient mix-ups.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setComparingName(collidingNamesList[0].key)}
                className="px-3.5 py-2 rounded-xl bg-amber-700 hover:bg-amber-800 text-white font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>Compare "{collidingNamesList[0].displayName}" Side-by-Side</span>
              </button>
            </div>
          )}

          {/* Counter Barcode / Token / Phone Quick Filter Bar */}
          <div className="p-4 bg-white rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={rxSearchTerm}
                onChange={(e) => setRxSearchTerm(e.target.value)}
                placeholder="Scan or search Token # (e.g. 15), Rx Code (RX-2026-842), Phone Last-4, PIN, or Patient Name..."
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-teal-600"
              />
            </div>
            <label className="flex items-center gap-2 font-semibold text-slate-700 cursor-pointer select-none px-2">
              <input
                type="checkbox"
                checked={showPendingRxOnly}
                onChange={(e) => setShowPendingRxOnly(e.target.checked)}
                className="rounded text-teal-700"
              />
              <span>Awaiting Dispense Only</span>
            </label>
          </div>

          {filteredConsultations.length === 0 ? (
            <div className="p-10 bg-white rounded-2xl border border-slate-200 text-center text-xs text-slate-500">
              No matching doctor prescriptions found.
            </div>
          ) : (
            filteredConsultations.map((c) => {
              const linkedInvoice = invoices.find((inv) => inv.consultationId === c.id);
              const meta = resolveRxMeta(c);
              const collisionGroup = sameNameCollisionMap.get(meta.normalizedName) || [];
              const hasCollision = collisionGroup.length > 1;
              const sameDocCollision =
                hasCollision &&
                collisionGroup.filter((other) => other.doctorId === c.doctorId).length > 1;

              return (
                <div
                  key={c.id}
                  className={`p-5 bg-white rounded-2xl border space-y-4 text-xs ${
                    hasCollision && !c.dispensed
                      ? 'border-amber-400 ring-1 ring-amber-200'
                      : 'border-slate-200'
                  }`}
                >
                  {/* Top Header + Collision Warning */}
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        {meta.tokenNumber !== undefined && (
                          <span className="px-2 py-0.5 rounded bg-slate-900 text-teal-400 font-mono font-extrabold text-[11px]">
                            TOKEN #{meta.tokenNumber}
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded bg-teal-50 border border-teal-200 text-teal-800 font-mono font-bold text-[11px]">
                          {meta.rxCode}
                        </span>
                        <h3 className="font-extrabold text-base text-slate-900">
                          {meta.name}
                        </h3>
                        {c.dispensed ? (
                          <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                            VERIFIED &amp; DISPENSED
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[10px]">
                            AWAITING VERIFICATION
                          </span>
                        )}
                        {hasCollision && (
                          <span className="px-2 py-0.5 rounded bg-rose-100 border border-rose-200 text-rose-800 font-extrabold text-[10px] flex items-center gap-1">
                            <ShieldAlert className="w-3 h-3" />
                            <span>
                              SAME-NAME COLLISION ({collisionGroup.length}x
                              {sameDocCollision ? ' • SAME DOCTOR' : ''})
                            </span>
                          </span>
                        )}
                      </div>

                      {/* Demographic + Precise Checkup Time Strip */}
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-600">
                        <span>
                          Age/Sex:{' '}
                          <strong className="text-slate-900">
                            {meta.age ? `${meta.age} yrs` : 'N/A'} • {meta.gender || 'N/A'}
                          </strong>
                          {meta.bloodGroup ? ` • Blood: ${meta.bloodGroup}` : ''}
                        </span>
                        <span className="flex items-center gap-1 font-mono">
                          <Phone className="w-3 h-3 text-teal-700" />
                          <strong className="text-slate-900">{meta.phone}</strong>
                        </span>
                        <span className="flex items-center gap-1 font-mono">
                          <Clock className="w-3 h-3 text-slate-500" />
                          Signed: <strong className="text-slate-900">{meta.signedTime}</strong>
                        </span>
                        <span className="font-mono text-slate-500">
                          Ref: <strong>{meta.trackingCode}</strong>
                        </span>
                      </div>

                      <p className="text-slate-600">
                        Prescribed by <strong>{c.doctorName}</strong> ({c.department}) • Diagnosis:{' '}
                        <strong className="text-slate-900">{c.diagnosis}</strong>
                      </p>

                      {/* Clinical Differentiation & Allergy Bar */}
                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-[10px] text-slate-700">
                          BP: {c.vitals.bloodPressure} • HR: {c.vitals.heartRate} bpm • Wt:{' '}
                          {c.vitals.weightKg}kg
                        </span>
                        {meta.allergies.length > 0 ? (
                          <span className="px-2 py-0.5 rounded bg-rose-50 border border-rose-200 text-rose-800 font-bold text-[10px] flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" />
                            <span>Known Allergies: {meta.allergies.join(', ')}</span>
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold text-[10px]">
                            No Known Drug Allergies
                          </span>
                        )}
                      </div>
                      {c.clinicalNotes && (
                        <p className="text-[11px] text-slate-500 italic">
                          Doctor Note: {c.clinicalNotes}
                        </p>
                      )}
                      {c.dispensed && c.verifiedByMethod && (
                        <p className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>{c.verifiedByMethod}</span>
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {hasCollision && (
                        <button
                          type="button"
                          onClick={() => setComparingName(meta.normalizedName)}
                          className="px-3 py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <ArrowLeftRight className="w-3.5 h-3.5" />
                          <span>Compare Same-Name Rx</span>
                        </button>
                      )}
                      {!c.dispensed ? (
                        <button
                          onClick={() => openVerificationGate(c)}
                          className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <ShieldCheck className="w-4 h-4" />
                          <span>Verify Identity &amp; Dispense</span>
                        </button>
                      ) : linkedInvoice && linkedInvoice.status !== 'paid' ? (
                        <button
                          onClick={() => openCheckoutModal(linkedInvoice)}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                        >
                          Pay Unified Bill (৳{linkedInvoice.totalAmount})
                        </button>
                      ) : linkedInvoice ? (
                        <button
                          onClick={() => setReceiptInvoice(linkedInvoice)}
                          className="px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800 font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Print Full Receipt</span>
                        </button>
                      ) : null}
                    </div>
                  </div>

                  {/* Medicine Availability Check Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {c.prescriptions.map((rx, i) => {
                      const stockItem = medicines.find(
                        (m) =>
                          m.id === rx.medicineId ||
                          m.name.toLowerCase().includes(rx.medicineName.toLowerCase())
                      );
                      const qty = rx.quantity || rx.durationDays || 10;
                      const availableQty = stockItem?.stockQty ?? 0;
                      const enough = stockItem ? availableQty >= qty : true;
                      return (
                        <div
                          key={i}
                          className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
                        >
                          <div>
                            <span className="font-bold text-slate-900 block">
                              {rx.medicineName} ({rx.dosage})
                            </span>
                            <span className="text-[11px] text-slate-500">
                              {rx.frequency} • Qty: {qty} units @ ৳{stockItem?.unitPrice || rx.unitPrice || 15}
                            </span>
                            {rx.instructions && (
                              <span className="text-[10px] text-teal-700 block mt-0.5">
                                {rx.instructions}
                              </span>
                            )}
                          </div>
                          <div className="text-right shrink-0">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold block ${
                                enough
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {stockItem
                                ? enough
                                  ? `In Stock (${availableQty})`
                                  : `Low (${availableQty})`
                                : 'External'}
                            </span>
                            <span className="font-mono font-bold text-slate-800 block mt-1">
                              ৳{(qty * (stockItem?.unitPrice || rx.unitPrice || 15)).toLocaleString()}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* ==================== TAB 2: UNIFIED BDT BILLING & PAYMENT COUNTER ==================== */}
      {subTab === 'billing' && (
        <div className="p-5 bg-white rounded-2xl border border-slate-200 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-base text-slate-900">
                Unified BDT Invoices (Doctor Fee + Lab Fee + Pharmacy Medicine)
              </h3>
              <p className="text-xs text-slate-500">
                Settle combined patient charges using bKash, Nagad, Card, or Cash On and print official BDT receipt.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search invoice # or patient..."
                  className="pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>
              <button
                onClick={() => setShowCustomBillModal(true)}
                className="px-3.5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Counter Bill</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 font-semibold uppercase text-[10px]">
                  <th className="py-2.5 px-3">Invoice #</th>
                  <th className="py-2.5 px-3">Patient &amp; Doctor</th>
                  <th className="py-2.5 px-3">Dr Fee</th>
                  <th className="py-2.5 px-3">Lab Fee</th>
                  <th className="py-2.5 px-3">Pharmacy</th>
                  <th className="py-2.5 px-3">Grand Total</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50">
                    <td className="py-3 px-3 font-mono font-bold text-teal-800">
                      {inv.invoiceNumber}
                      <span className="block text-[10px] text-slate-400 font-normal">
                        {inv.date} {inv.rxCode ? `• ${inv.rxCode}` : ''}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span className="font-bold text-slate-900 block">
                        {inv.patientName}
                        {inv.tokenNumber ? ` (#${inv.tokenNumber})` : ''}
                        {inv.patientAge ? ` • ${inv.patientAge}y` : ''}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {inv.doctorName || 'OPD Consultant'}
                        {inv.patientPhone ? ` • ${inv.patientPhone}` : ''}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono">৳{inv.doctorFee.toLocaleString()}</td>
                    <td className="py-3 px-3 font-mono">৳{inv.labFee.toLocaleString()}</td>
                    <td className="py-3 px-3 font-mono">
                      ৳{inv.medicineFee.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 font-mono font-extrabold text-slate-900">
                      ৳{inv.totalAmount.toLocaleString()}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          inv.status === 'paid'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {inv.status}
                        {inv.paymentMethod ? ` (${inv.paymentMethod})` : ''}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      {inv.status !== 'paid' ? (
                        <button
                          onClick={() => openCheckoutModal(inv)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer"
                        >
                          Pay Now (৳)
                        </button>
                      ) : (
                        <button
                          onClick={() => setReceiptInvoice(inv)}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 font-bold text-xs inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5 text-teal-700" />
                          <span>Full Receipt</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== TAB 3: MEDICINE INVENTORY & STOCK ==================== */}
      {subTab === 'inventory' && (
        <div className="p-5 bg-white rounded-2xl border border-slate-200 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-base text-slate-900">
                Pharmacy Medicine List &amp; Live Stock Control
              </h3>
              <p className="text-xs text-slate-500">
                Unit prices in BD Taka (৳). Dispensing automatically reduces remaining inventory.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={medSearch}
                onChange={(e) => setMedSearch(e.target.value)}
                placeholder="Search medicine or generic..."
                className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              />
              <button
                onClick={() => setShowAddMedModal(true)}
                className="px-3.5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Medicine</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 uppercase text-[10px]">
                  <th className="py-2.5 px-3">Medicine &amp; Generic</th>
                  <th className="py-2.5 px-3">Category / Mfg</th>
                  <th className="py-2.5 px-3">Unit Price (BDT)</th>
                  <th className="py-2.5 px-3">Available Stock</th>
                  <th className="py-2.5 px-3">Expiry</th>
                  <th className="py-2.5 px-3 text-right">Restock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMedicines.map((m) => {
                  const low = m.stockQty <= m.reorderLevel;
                  return (
                    <tr key={m.id} className="hover:bg-slate-50">
                      <td className="py-3 px-3">
                        <span className="font-bold text-slate-900 block">{m.name}</span>
                        <span className="text-[11px] text-slate-500">{m.genericName}</span>
                      </td>
                      <td className="py-3 px-3">
                        <span className="font-semibold text-slate-700 block">
                          {m.category}
                        </span>
                        <span className="text-[11px] text-slate-400">{m.manufacturer}</span>
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-slate-900">
                        ৳{m.unitPrice}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`px-2 py-0.5 rounded font-mono font-bold text-[11px] ${
                            low
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {m.stockQty} units {low ? '(LOW)' : ''}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-500">{m.expiryDate}</td>
                      <td className="py-3 px-3 text-right">
                        <button
                          onClick={() => restockMedicine(m.id, 50)}
                          className="px-2.5 py-1 rounded bg-slate-100 hover:bg-teal-100 text-slate-800 font-bold text-[11px] cursor-pointer"
                        >
                          +50 Units
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== TAB 4: PHARMACY SALES RECORD ==================== */}
      {subTab === 'sales' && (
        <div className="p-5 bg-white rounded-2xl border border-slate-200 space-y-4">
          <h3 className="font-bold text-base text-slate-900">
            Pharmacy Sales &amp; Dispense Ledger ({pharmacySales.length})
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 uppercase text-[10px]">
                  <th className="py-2.5 px-3">Sale #</th>
                  <th className="py-2.5 px-3">Patient &amp; Doctor</th>
                  <th className="py-2.5 px-3">Medicines Dispensed</th>
                  <th className="py-2.5 px-3">Med Total</th>
                  <th className="py-2.5 px-3">Combined Total</th>
                  <th className="py-2.5 px-3">Channel</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pharmacySales.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="py-3 px-3 font-mono font-bold text-teal-800">
                      {s.saleNumber}
                      <span className="block text-[10px] text-slate-400 font-normal">
                        {s.dispensedAt} {s.rxCode ? `• ${s.rxCode}` : ''}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span className="font-bold text-slate-900 block">
                        {s.patientName}
                        {s.tokenNumber ? ` (Token #${s.tokenNumber})` : ''}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {s.doctorName}
                        {s.patientPhone ? ` • ${s.patientPhone}` : ''}
                      </span>
                      {s.verifiedMethod && (
                        <span className="text-[10px] text-emerald-700 font-semibold block">
                          {s.verifiedMethod}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-slate-600">
                      {s.items.map((it) => `${it.medicineName} (${it.quantity}x)`).join(', ')}
                    </td>
                    <td className="py-3 px-3 font-mono font-bold">
                      ৳{s.medicineTotal.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 font-mono font-extrabold text-slate-900">
                      ৳{s.grandTotal.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 font-semibold text-teal-800">
                      {s.paymentMethod || 'Pending Settlement'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== CHECKOUT MODAL: bKash / Nagad / Card / Cash On (BDT) ==================== */}
      {payingInvoice && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 border border-slate-200 space-y-4">
            <div className="flex justify-between items-start pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-extrabold text-base text-slate-900">
                  Unified BDT Checkout &amp; Receipt Settlement
                </h3>
                <p className="text-xs text-slate-500">
                  Invoice: {payingInvoice.invoiceNumber} • Patient: {payingInvoice.patientName}
                </p>
              </div>
              <button
                onClick={() => setPayingInvoice(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Unified Cost Breakdown (Dr + Lab + Medicine) */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-600">Doctor Consultation Fee</span>
                <span className="font-mono font-bold">
                  ৳{payingInvoice.doctorFee.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Diagnostic / Lab Fee</span>
                <span className="font-mono font-bold">
                  ৳{payingInvoice.labFee.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Pharmacy Medicine Fee</span>
                <span className="font-mono font-bold">
                  ৳{payingInvoice.medicineFee.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200 text-sm font-extrabold text-slate-900">
                <span>Total Payable (BDT)</span>
                <span className="font-mono text-teal-800">
                  ৳{payingInvoice.totalAmount.toLocaleString()}
                </span>
              </div>
            </div>

            {/* 4 BD Payment Method Selector */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">
                Select Payment Method
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                {(
                  [
                    { id: 'bKash', label: 'bKash (বিকাশ)', icon: Smartphone },
                    { id: 'Nagad', label: 'Nagad (নগদ)', icon: Smartphone },
                    { id: 'Card', label: 'Card', icon: CreditCard },
                    { id: 'Cash On', label: 'Cash On', icon: Wallet }
                  ] as const
                ).map((ch) => {
                  const Icon = ch.icon;
                  const active = paymentChannel === ch.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => setPaymentChannel(ch.id)}
                      className={`p-2.5 rounded-xl border font-bold flex flex-col items-center gap-1 cursor-pointer ${
                        active
                          ? 'border-teal-700 bg-teal-50 text-teal-900'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{ch.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <form onSubmit={handleSettlePayment} className="space-y-3 text-xs">
              {(paymentChannel === 'bKash' || paymentChannel === 'Nagad') && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      {paymentChannel} Mobile Number
                    </label>
                    <input
                      type="text"
                      required
                      value={mfsPhone}
                      onChange={(e) => setMfsPhone(e.target.value)}
                      className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded font-mono"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      Transaction ID (TrxID)
                    </label>
                    <input
                      type="text"
                      required
                      value={mfsTrxId}
                      onChange={(e) => setMfsTrxId(e.target.value)}
                      className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded font-mono uppercase"
                    />
                  </div>
                </div>
              )}

              {paymentChannel === 'Card' && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      Card Last 4 Digits
                    </label>
                    <input
                      type="text"
                      maxLength={4}
                      required
                      value={cardLast4}
                      onChange={(e) => setCardLast4(e.target.value)}
                      className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded font-mono"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      Cardholder Name
                    </label>
                    <input
                      type="text"
                      required
                      value={cardHolder}
                      onChange={(e) => setCardHolder(e.target.value)}
                      className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded"
                    />
                  </div>
                </div>
              )}

              {paymentChannel === 'Cash On' && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900">
                  Cash payment of <strong>৳{payingInvoice.totalAmount.toLocaleString()}</strong> received directly at Pharmacy Billing Counter.
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPayingInvoice(null)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="px-5 py-2.5 bg-teal-700 hover:bg-teal-800 text-white font-bold rounded-xl flex items-center gap-1.5 cursor-pointer"
                >
                  <span>
                    {isProcessing
                      ? 'Confirming...'
                      : `Confirm ${paymentChannel} Payment (৳${payingInvoice.totalAmount.toLocaleString()})`}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== FULL PAYMENT RECEIPT PRINT MODAL ==================== */}
      {receiptInvoice && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 border border-slate-200 max-h-[92vh] overflow-y-auto space-y-4">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <h4 className="font-extrabold text-base text-slate-900">
                  MediPulse Medical Center &amp; Pharmacy
                </h4>
                <p className="text-xs text-slate-500 font-mono">
                  Official BDT Receipt • #{receiptInvoice.invoiceNumber}
                </p>
              </div>
              <span className="px-2.5 py-1 rounded bg-emerald-100 text-emerald-800 font-extrabold text-[10px] uppercase">
                PAID • {receiptInvoice.paymentMethod || 'Counter'}
              </span>
            </div>

            <div className="text-xs space-y-1.5 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div className="flex justify-between">
                <span className="text-slate-500">Patient Name:</span>
                <span className="font-bold text-slate-900">{receiptInvoice.patientName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Physician:</span>
                <span className="font-semibold text-slate-800">
                  {receiptInvoice.doctorName || 'Consultant'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Payment Channel:</span>
                <span className="font-bold text-teal-800">
                  {receiptInvoice.paymentMethod}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Transaction ID:</span>
                <span className="font-mono font-bold text-slate-800">
                  {receiptInvoice.transactionId || 'N/A'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Date &amp; Time:</span>
                <span className="font-mono text-slate-700">
                  {receiptInvoice.paidAt
                    ? new Date(receiptInvoice.paidAt).toLocaleString()
                    : receiptInvoice.date}
                </span>
              </div>
            </div>

            <div className="border-t border-b border-slate-200 py-3 space-y-2 text-xs">
              <span className="font-bold uppercase text-[10px] text-slate-400 tracking-wider block">
                Itemized Doctor + Lab + Pharmacy Summary
              </span>
              {receiptInvoice.services.map((s, idx) => (
                <div key={idx} className="flex justify-between text-slate-700 gap-3">
                  <span>{s.description}</span>
                  <span className="font-mono font-bold shrink-0">
                    ৳{s.amount.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex justify-between items-center text-base font-extrabold text-slate-900">
              <span>Net Amount Paid (BDT)</span>
              <span className="font-mono text-xl text-emerald-700">
                ৳{receiptInvoice.totalAmount.toLocaleString()}.00
              </span>
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-slate-100 no-print">
              <button
                onClick={() => setReceiptInvoice(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Close
              </button>
              <button
                onClick={() => handleDownloadPdfReceipt(receiptInvoice)}
                className="px-4 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download PDF</span>
              </button>
              <button
                onClick={() => window.print()}
                className="px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Full Payment Receipt</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Medicine Modal */}
      {showAddMedModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-slate-200 space-y-4">
            <h3 className="font-bold text-base text-slate-900">Add Medicine to Pharmacy Stock</h3>
            <form onSubmit={handleAddMedicineSubmit} className="space-y-3 text-xs">
              <div>
                <label className="font-bold block mb-1">Brand &amp; Strength</label>
                <input
                  type="text"
                  required
                  value={medName}
                  onChange={(e) => setMedName(e.target.value)}
                  placeholder="e.g. Seclo 20mg"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">Generic Name</label>
                <input
                  type="text"
                  value={medGeneric}
                  onChange={(e) => setMedGeneric(e.target.value)}
                  placeholder="e.g. Omeprazole 20mg"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold block mb-1">Unit Price (৳)</label>
                  <input
                    type="number"
                    min="1"
                    value={medPrice}
                    onChange={(e) => setMedPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Initial Stock Qty</label>
                  <input
                    type="number"
                    min="1"
                    value={medStock}
                    onChange={(e) => setMedStock(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold block mb-1">Category</label>
                  <input
                    type="text"
                    value={medCat}
                    onChange={(e) => setMedCat(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Manufacturer</label>
                  <input
                    type="text"
                    value={medMfg}
                    onChange={(e) => setMedMfg(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddMedModal(false)}
                  className="px-4 py-2 text-slate-600 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-teal-700 text-white font-bold rounded-lg cursor-pointer"
                >
                  Save Medicine
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Custom Unified Counter Bill Modal */}
      {showCustomBillModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-slate-200 space-y-4">
            <h3 className="font-bold text-base text-slate-900">
              Create Unified Counter Bill (Doctor + Lab + Pharmacy)
            </h3>
            <form onSubmit={handleCreateCustomBillSubmit} className="space-y-3 text-xs">
              <div>
                <label className="font-bold block mb-1">Patient Name</label>
                <input
                  type="text"
                  required
                  value={cbPatientName}
                  onChange={(e) => setCbPatientName(e.target.value)}
                  placeholder="e.g. Hasan Mahmud"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold block mb-1">Phone</label>
                  <input
                    type="text"
                    value={cbPhone}
                    onChange={(e) => setCbPhone(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Doctor</label>
                  <select
                    value={cbDoctorName}
                    onChange={(e) => {
                      const d = doctors.find((doc) => doc.name === e.target.value);
                      setCbDoctorName(e.target.value);
                      if (d) setCbDocFee(d.consultationFee);
                    }}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    {doctors.map((d) => (
                      <option key={d.id} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold block mb-1">Doctor Fee (৳)</label>
                  <input
                    type="number"
                    min="0"
                    value={cbDocFee}
                    onChange={(e) => setCbDocFee(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Lab Test Fee (৳)</label>
                  <input
                    type="number"
                    min="0"
                    value={cbLabFee}
                    onChange={(e) => setCbLabFee(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="font-bold block mb-1">Medicine</label>
                  <select
                    value={cbMedId}
                    onChange={(e) => setCbMedId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    {medicines.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} (৳{m.unitPrice})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-bold block mb-1">Qty</label>
                  <input
                    type="number"
                    min="0"
                    value={cbMedQty}
                    onChange={(e) => setCbMedQty(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCustomBillModal(false)}
                  className="px-4 py-2 text-slate-600 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-teal-700 text-white font-bold rounded-lg cursor-pointer"
                >
                  Generate &amp; Checkout
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL: MANDATORY 2-FACTOR PATIENT SAFETY VERIFICATION GATE ==================== */}
      {verifyingConsult && (() => {
        const meta = resolveRxMeta(verifyingConsult);
        const collisionGroup = sameNameCollisionMap.get(meta.normalizedName) || [];
        const hasCollision = collisionGroup.length > 1;
        const canSubmit =
          matchesConsultationToken(verifyingConsult, verifyCodeInput) &&
          confirmDemographicsChecked &&
          confirmAllergyMedChecked;

        return (
          <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl max-w-xl w-full p-6 border border-slate-200 max-h-[92vh] overflow-y-auto space-y-4 text-xs">
              <div className="flex items-start justify-between border-b border-slate-100 pb-3">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-teal-700 block">
                    5-Rights Pharmacy Safety Gate • Mandatory Identity Lock
                  </span>
                  <h3 className="font-extrabold text-base text-slate-900 mt-0.5">
                    Verify Patient Before Dispensing Medicine
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setVerifyingConsult(null)}
                  className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {hasCollision && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 flex items-start gap-2.5">
                  <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-extrabold block uppercase text-[11px]">
                      CRITICAL SAME-NAME COLLISION WARNING ({collisionGroup.length} Patients Named "{meta.name}")
                    </span>
                    <p className="mt-0.5">
                      Another patient named <strong>{meta.name}</strong> is in queue! Make sure the person standing at the counter is{' '}
                      <strong>
                        Age {meta.age || '—'}y ({meta.gender || '—'}), Phone ending {meta.phoneLast4 || 'N/A'}, Token #{meta.tokenNumber ?? '—'}
                      </strong>{' '}
                      and NOT the other patient.
                    </p>
                  </div>
                </div>
              )}

              {/* Selected Patient Snapshot */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Patient Name</span>
                  <span className="font-extrabold text-sm text-slate-900">{meta.name}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Age / Sex / Blood</span>
                  <span className="font-bold text-slate-900">
                    {meta.age || '—'}y • {meta.gender || '—'} • {meta.bloodGroup || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Phone Number</span>
                  <span className="font-mono font-bold text-slate-900">{meta.phone}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Token / Rx ID</span>
                  <span className="font-mono font-extrabold text-teal-800">
                    #{meta.tokenNumber ?? '—'} • {meta.rxCode}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Doctor &amp; Time</span>
                  <span className="font-semibold text-slate-800">
                    {verifyingConsult.doctorName} ({meta.signedTime})
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Known Allergies</span>
                  <span
                    className={`font-bold ${
                      meta.allergies.length > 0 ? 'text-rose-700' : 'text-emerald-700'
                    }`}
                  >
                    {meta.allergies.length > 0 ? meta.allergies.join(', ') : 'None Reported'}
                  </span>
                </div>
              </div>

              {/* Medicines Being Dispensed */}
              <div className="p-3.5 rounded-xl bg-teal-50/50 border border-teal-200 space-y-1.5">
                <span className="font-bold uppercase text-[10px] text-teal-800 block">
                  Medicines Linked ONLY to {meta.rxCode} (Token #{meta.tokenNumber ?? '—'}):
                </span>
                {verifyingConsult.prescriptions.map((rx, i) => (
                  <div key={i} className="flex items-center justify-between text-slate-800 font-semibold">
                    <span>
                      • {rx.medicineName} ({rx.dosage}) — {rx.frequency}
                    </span>
                    <span className="font-mono font-bold">{rx.quantity || 10} units</span>
                  </div>
                ))}
              </div>

              {verifyError && (
                <div className="p-3.5 rounded-xl bg-rose-50 border-2 border-rose-300 text-rose-900 space-y-2.5">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                    <span className="font-bold">{verifyError.msg}</span>
                  </div>
                  {verifyError.matchedOtherConsult && (
                    <button
                      type="button"
                      onClick={() => {
                        const target = verifyError.matchedOtherConsult!;
                        setVerifyingConsult(target);
                        setVerifyError(null);
                        setConfirmDemographicsChecked(false);
                        setConfirmAllergyMedChecked(false);
                      }}
                      className="w-full py-2 px-3 rounded-lg bg-rose-700 hover:bg-rose-800 text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                      <span>
                        Switch Safely to Matching Patient Rx (Token #
                        {resolveRxMeta(verifyError.matchedOtherConsult).tokenNumber ?? '—'} • Age{' '}
                        {resolveRxMeta(verifyError.matchedOtherConsult).age || '—'}y)
                      </span>
                    </button>
                  )}
                </div>
              )}

              <form onSubmit={handleConfirmVerifiedDispense} className="space-y-3">
                <div>
                  <label className="font-bold text-slate-800 flex items-center gap-1.5 mb-1">
                    <KeyRound className="w-3.5 h-3.5 text-teal-700" />
                    <span>
                      Ask Patient &amp; Enter Token #, Dispense PIN, Rx Code, OR Phone Last-4 Digits:
                    </span>
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      autoFocus
                      required
                      value={verifyCodeInput}
                      onChange={(e) => {
                        setVerifyCodeInput(e.target.value);
                        setVerifyError(null);
                      }}
                      placeholder={`e.g. ${meta.tokenNumber ?? '14'} or ${meta.phoneLast4 || '0111'} or PIN ${meta.dispensePin}`}
                      className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono text-sm font-bold focus:outline-hidden focus:border-teal-700"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
                    <Hash className="w-3 h-3" />
                    <span>
                      Try entering the other same-name patient's Token/Phone to test automatic Wrong-Patient blocking! (Slip PIN:{' '}
                      <strong className="font-mono text-teal-800">{meta.dispensePin}</strong>)
                    </span>
                  </p>
                </div>

                <div className="space-y-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <label className="flex items-start gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={confirmDemographicsChecked}
                      onChange={(e) => setConfirmDemographicsChecked(e.target.checked)}
                      className="mt-0.5 rounded text-teal-700"
                    />
                    <span className="text-slate-700 font-medium">
                      <strong>Right Patient Confirmed:</strong> Verified patient age (
                      <strong>{meta.age || '—'} yrs</strong>), gender (<strong>{meta.gender || '—'}</strong>), and mobile (
                      <strong className="font-mono">{meta.phone}</strong>) physically at counter.
                    </span>
                  </label>
                  <label className="flex items-start gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={confirmAllergyMedChecked}
                      onChange={(e) => setConfirmAllergyMedChecked(e.target.checked)}
                      className="mt-0.5 rounded text-teal-700"
                    />
                    <span className="text-slate-700 font-medium">
                      <strong>Right Medicine &amp; Allergy Check:</strong> Verified drugs &amp; dosages match{' '}
                      <strong>{verifyingConsult.doctorName}</strong>'s Rx and do not conflict with{' '}
                      <strong>{meta.allergies.length > 0 ? meta.allergies.join(', ') : 'None'}</strong>.
                    </span>
                  </label>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setVerifyingConsult(null)}
                    className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className={`px-5 py-2.5 rounded-xl font-bold text-white flex items-center gap-1.5 cursor-pointer ${
                      canSubmit
                        ? 'bg-emerald-600 hover:bg-emerald-700'
                        : 'bg-slate-800 hover:bg-slate-900'
                    }`}
                  >
                    <UserCheck className="w-4 h-4" />
                    <span>Verify &amp; Dispense Medicine</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* ==================== MODAL: SIDE-BY-SIDE SAME-NAME RX COMPARISON ==================== */}
      {comparingName && (() => {
        const group = sameNameCollisionMap.get(comparingName) || [];
        return (
          <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl max-w-4xl w-full p-6 border border-slate-200 max-h-[92vh] overflow-y-auto space-y-4 text-xs">
              <div className="flex items-start justify-between border-b border-slate-200 pb-3">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-amber-700 block">
                    Same-Name Clinical Disambiguation View
                  </span>
                  <h3 className="font-extrabold text-lg text-slate-900">
                    Side-by-Side Comparison: "{group[0]?.patientName}" ({group.length} Distinct Patients)
                  </h3>
                  <p className="text-slate-500">
                    Compare checkup timestamps (to the second), Age, Vitals, Allergies, and Prescribed Medicines before dispensing.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setComparingName(null)}
                  className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {group.map((item) => {
                  const m = resolveRxMeta(item);
                  return (
                    <div
                      key={item.id}
                      className="p-4 rounded-2xl border-2 border-slate-200 bg-slate-50/70 flex flex-col justify-between space-y-3"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="px-2.5 py-1 rounded-lg bg-slate-900 text-teal-400 font-mono font-extrabold">
                            TOKEN #{m.tokenNumber ?? '—'} • {m.rxCode}
                          </span>
                          <span className="font-mono font-bold text-slate-700">
                            {m.signedTime}
                          </span>
                        </div>

                        <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1">
                          <div className="flex justify-between">
                            <span className="text-slate-500">Age &amp; Gender:</span>
                            <strong className="text-slate-900">
                              {m.age || '—'} yrs • {m.gender || '—'} ({m.bloodGroup || '—'})
                            </strong>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500">Mobile Phone:</span>
                            <strong className="font-mono text-teal-800">{m.phone}</strong>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500">Tracking / PIN:</span>
                            <strong className="font-mono text-slate-900">
                              {m.trackingCode} / PIN {m.dispensePin}
                            </strong>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500">Doctor:</span>
                            <strong className="text-slate-900">{item.doctorName}</strong>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500">Vitals:</span>
                            <strong className="font-mono text-slate-900">
                              BP {item.vitals.bloodPressure} • HR {item.vitals.heartRate} • Wt {item.vitals.weightKg}kg
                            </strong>
                          </div>
                        </div>

                        <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-900">
                          <strong>Known Allergies:</strong>{' '}
                          {m.allergies.length > 0 ? m.allergies.join(', ') : 'None reported'}
                        </div>

                        <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1">
                          <span className="font-bold text-slate-900 block">
                            Diagnosis: {item.diagnosis}
                          </span>
                          <p className="text-[11px] text-slate-500">{item.clinicalNotes}</p>
                        </div>

                        <div className="p-3 rounded-xl bg-teal-50 border border-teal-200 space-y-1">
                          <span className="text-[10px] font-extrabold uppercase text-teal-800 block">
                            Prescribed Medicines for THIS Patient Only:
                          </span>
                          {item.prescriptions.map((rx, idx) => (
                            <div key={idx} className="font-bold text-slate-900">
                              • {rx.medicineName} ({rx.dosage}) — {rx.quantity || 10} units
                            </div>
                          ))}
                        </div>
                      </div>

                      {!item.dispensed ? (
                        <button
                          type="button"
                          onClick={() => {
                            setComparingName(null);
                            openVerificationGate(item);
                          }}
                          className="w-full py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <ShieldCheck className="w-4 h-4" />
                          <span>Verify &amp; Dispense Token #{m.tokenNumber ?? '—'}</span>
                        </button>
                      ) : (
                        <span className="w-full py-2 rounded-xl bg-emerald-100 text-emerald-800 font-bold text-center block">
                          Already Verified &amp; Dispensed
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
