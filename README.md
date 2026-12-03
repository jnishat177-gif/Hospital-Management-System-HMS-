# MediPulse - Hospital Management System (HMS)

A complete, production-grade Hospital Management System built with **React 19, TypeScript, Tailwind CSS v4, Node.js, Express, and Google Workspace (Drive, Picker, Gmail)**.

## How to Run Locally in VS Code (Visual Studio Code)

> 🇧🇩 **বাংলায় বিস্তারিত গাইড:** প্রজেক্টের রুট ফোল্ডারে থাকা `VSCODE_RUN_GUIDE.md` ফাইলটি দেখুন।

### 1. Prerequisites
- **Node.js** (v18 LTS, v20 LTS, or v22 LTS) -> Download from [nodejs.org](https://nodejs.org)
- **VS Code** (Visual Studio Code)

### 2. Installation
Open the extracted project folder in VS Code, open the terminal (`Ctrl + ~`), and run:

```bash
# Clean install with zero peer-dependency conflicts
npm install
```

### 3. Start the Full-Stack Dev Server (Express + Vite)
```bash
npm run dev
```

Open your browser and navigate to: **`http://localhost:3000/`**

*(Works identically on Windows CMD, PowerShell, macOS, and Linux)*

### 4. Connect MongoDB (Optional for Live Persistent Database)
Create a `.env` file in the root folder (copy `.env.example`) and add your connection URI:
```env
# Local MongoDB Compass:
MONGODB_URI="mongodb://127.0.0.1:27017/medipulse_hms"
# Or Online MongoDB Atlas:
# MONGODB_URI="mongodb+srv://<user>:<password>@cluster0.mongodb.net/medipulse_hms?retryWrites=true&w=majority"
```
When `MONGODB_URI` is set, `server.ts` + `src/db/mongo.ts` automatically connects via **Mongoose**, seeds all 13 HMS collections (`staff`, `doctors`, `departments`, `patients`, `appointments`, `queue`, `medicines`, `consultations`, `invoices`, `audit_logs`, etc.), and syncs live in both directions. If left blank, it runs cleanly in In-Memory mode.

### 5. Build & Run Production Mode
```bash
npm run build
npm start
```

---

## Staff Login & Doctor Credentials

- **Admin (`ADM-101`)**: `admin@medipulse.org` / Password: `admin@2026`
- **Doctors (12 Specialists)**: Each doctor logs in strictly to their own patient workspace using an individual password formatted as `<firstname>doc<121-132>` (e.g., `marcusdoc121`, `sophiadoc122`, ..., `samiradoc132`).
- **Strict Isolation + Admin Reassignment**: One doctor cannot inspect or accept another doctor's patients unless an Admin explicitly reassigns an appointment to an available doctor.
- **Finish Desk -> Staff Portal**: Every role desk includes a quick switch/return option back to the unified Staff Portal.

---

## Included Features & Modules

1. **Admin Dashboard**: Real-time hospital metrics, bed capacity tracking, doctor roster, live per-doctor patient counters, and Admin-only patient reassignment.
2. **Doctor Clinical Workspace**: Strict per-doctor patient queue, clinical vitals recorder, diagnosis notes, dynamic prescription builder (Rx), lab orders, and Google Picker attachments.
3. **Reception & Triage Desk**: Rapid walk-in patient intake, triage priority assignment (Red, Yellow, Green), queue advancement, and token calling.
4. **Patient Portal**: Doctor catalog with department filtering, real-time appointment booking with slot-conflict prevention, and health records.
5. **Billing & Pharmacy**: Itemized hospital invoicing, insurance co-pay tracking, and prescription fulfillment.
6. **Google Drive, Picker & Gmail Integration**: Optional cloud medical records vault and clinical email dispatch.
