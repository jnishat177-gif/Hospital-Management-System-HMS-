# 🚀 MediPulse Hospital Management System (HMS)
## VS Code-এ প্রজেক্ট রান করার সম্পূর্ণ নির্দেশিকা (Step-by-Step Guide)

এই প্রজেক্টটি আপনার কম্পিউটারে Visual Studio Code (VS Code)-এ সঠিকভাবে রান করার জন্য নিচের ধাপগুলো অনুসরণ করুন।

---

### 📌 ধাপ ১: পূর্বশর্ত (Prerequisites Check)
প্রজেক্ট রান করার জন্য আপনার কম্পিউটারে **Node.js** ইনস্টল থাকতে হবে।
1. আপনার কম্পিউটারের **Terminal** বা **Command Prompt (CMD)** খুলুন।
2. নিচের কমান্ড দুটি লিখে এন্টার দিন:
   ```bash
   node -v
   npm -v
   ```
3. যদি কোনো ভার্সন নম্বর দেখায় (যেমন: `v18.x.x` বা `v20.x.x` বা `v22.x.x`), তবে Node.js ইনস্টল আছে।
4. ⚠️ **যদি কোনো ভার্সন না দেখায়:**
   - অফিসিয়াল ওয়েবসাইট [https://nodejs.org](https://nodejs.org) থেকে **LTS Version** ডাউনলোড করে ইনস্টল করুন।
   - ইনস্টল শেষে VS Code বন্ধ করে আবার ওপেন করুন।

---

### 📌 ধাপ ২: VS Code-এ প্রজেক্ট ওপেন করা
1. **VS Code** ওপেন করুন।
2. উপরে মেনু থেকে **File -> Open Folder...** সিলেক্ট করুন।
3. প্রজেক্টের ফোল্ডারটি (যেখানে `package.json` ফাইলটি রয়েছে) সিলেক্ট করে **Select Folder** বাটনে ক্লিক করুন।
4. নিশ্চিত হোন বাম পাশের ফাইল তালিকায় `package.json`, `src`, `public`, `index.html` ফাইলগুলো দেখতে পাচ্ছেন।

---

### 📌 ধাপ ৩: VS Code Terminal ওপেন করা
1. কীবোর্ডে চাপুন: `Ctrl + ~` (অথবা `Ctrl + Backtick`)
   *(অথবা উপরের মেনু থেকে **Terminal -> New Terminal** সিলেক্ট করুন)*
2. টার্মিনালে নিশ্চিত করুন আপনি সঠিক ফোল্ডারে আছেন।

---

### 📌 ধাপ ৪: ডিপেনডেন্সি ইনস্টল করা (Install Packages)
টার্মিনালে নিচের কমান্ডটি লিখে এন্টার দিন (এখন আলাদা করে `--legacy-peer-deps` লাগবে না):
```bash
npm install
```
*(এটি প্রজেক্টের প্রয়োজনীয় সব লাইব্রেরি যেমন React 19, Tailwind CSS, Vite 6, TypeScript 5.8, Express ইত্যাদি ডাউনলোড করবে।)*

> 💡 **নোট:** আগে থেকে পুরনো বা অর্ধেক ইনস্টল হওয়া `node_modules` বা `package-lock.json` থাকলে সেগুলো ডিলিট করে নতুন ZIP থেকে পরিষ্কারভাবে `npm install` চালান:
> ```bash
> npm cache clean --force
> npm install
> ```

---

### 📌 ধাপ ৫: MongoDB কানেক্ট করা (ডাটাবেস লাইভ দেখানোর জন্য)
প্রজেক্টের রুটে থাকা `.env.example` ফাইলটি কপি করে `.env` নামে সেভ করুন এবং আপনার MongoDB লিংক দিন:
```env
# পিসিতে Local MongoDB Compass থাকলে:
MONGODB_URI="mongodb://127.0.0.1:27017/medipulse_hms"

# অথবা অনলাইন MongoDB Atlas ব্যবহার করলে:
# MONGODB_URI="mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/medipulse_hms?retryWrites=true&w=majority"
```
*(লিংক না দিলেও প্রজেক্ট ইন-মেমোরি মোডে চলবে, আর `.env`-এ লিংক দিলে চালু হওয়ার সাথে সাথেই MongoDB-তে ১৩টি কালেকশন অটো-তৈরি ও সিঙ্ক হবে!)*

---

### 📌 ধাপ ৬: প্রজেক্ট রান করা (Start Development Server)
ইনস্টলেশন শেষ হলে টার্মিনালে নিচের কমান্ডটি দিন:
```bash
npm run dev
```

কিছুক্ষণের মধ্যে টার্মিনালে এরকম আউটপুট দেখতে পাবেন:
```text
[MongoDB] Connected successfully to database: "medipulse_hms"
MediPulse HMS Full-Stack Server Ready!
  ➜  Local:    http://localhost:3000/
  ➜  Network:  http://0.0.0.0:3000/
  ➜  Database: MongoDB Connected (medipulse_hms)
```

---

### 📌 ধাপ ৬: ব্রাউজারে দেখা
1. কীবোর্ডের `Ctrl` বাটন চেপে ধরে টার্মিনালের `http://localhost:3000/` লিংকের ওপর মাউস দিয়ে ক্লিক করুন।
2. অথবা আপনার যেকোনো ব্রাউজার (Chrome / Edge / Brave / Firefox) ওপেন করে অ্যাড্রেসবারে লিখুন:
   ```text
   http://localhost:3000
   ```
3. চমৎকার! সম্পূর্ণ **MediPulse Hospital Management System (Frontend + Express API Backend)** আপনার কম্পিউটারে চালু হয়ে যাবে!

*(অফলাইনে বা প্রোডাকশন মোডে চালাতে চাইলে প্রথমে `npm run build` এবং এরপর `npm start` দিন।)*

---

### 🛑 সার্ভার বন্ধ করার নিয়ম
কাজ শেষে প্রজেক্ট বন্ধ করতে চাইলে VS Code টার্মিনালে ক্লিক করে কীবোর্ডে চাপুন:
`Ctrl + C`
এরপর `Y` লিখে এন্টার দিন।

---

## ⚠️ সচরাচর হওয়া সমস্যা ও সমাধান (Troubleshooting)

### সমস্যা ১: PowerShell Script Execution Error (Windows-এ সবচেয়ে কমন)
**সমস্যা:** `npm run dev` দিলে যদি এমন লাল লেখা আসে:
> *File C:\...\npm.ps1 cannot be loaded because running scripts is disabled on this system.*

**সহজ সমাধান (১ সেকেন্ডে):**
VS Code টার্মিনালের ডানপাশের ড্রপডাউন (প্লাস চিহ্নের পাশে ছোট তীর চিহ্ন) থেকে **Command Prompt (CMD)** অথবা **Git Bash** সিলেক্ট করে সেখানে কমান্ড দিন।

**বিকল্প সমাধান (PowerShell-এ ঠিক করতে চাইলে):**
টার্মিনালে নিচের কমান্ডটি দিয়ে এন্টার দিন:
```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```
এরপর আবার `npm run dev` দিন।

---

### সমস্যা ২: Port 3000 already in use
**সমস্যা:** যদি দেখায় `Port 3000 is already in use`।
**সমাধান:**
কম্পিউটারে আগের কোনো প্রোসেস পোর্ট ৩০০০ ব্যবহার করছে। টার্মিনালে লিখুন:
```bash
npx kill-port 3000
npm run dev
```

---

### সমস্যা ৩: 'node', 'npm', বা 'tsx' is not recognized
**সমস্যা:** `node` বা `npm` কমান্ড কাজ করছে না অথবা `tsx not found` দেখায়।
**সমাধান:**
1. [nodejs.org](https://nodejs.org) থেকে **Node.js v20+ LTS** ইনস্টল করে VS Code রিস্টার্ট দিন।
2. প্রজেক্ট ফোল্ডারের ভেতর (`package.json` যেই ফোল্ডারে আছে) অবশ্যই আগে `npm install` রান করুন।

---

## 🎯 প্রজেক্টের প্রধান ফিচারসমূহ
- **Public Hospital Website:** ডাক্তার ডিরেক্টরি, অ্যাপয়েন্টমেন্ট বুকিং ও লাইভ স্ট্যাটাস চেক।
- **Staff Portal & Individual Logins:** Admin, Reception, Pharmacy এবং ১২+ ডাক্তারের নিজস্ব নাম ও আলাদা পাসওয়ার্ড (`marcusdoc121`, `sophiadoc122`, ...) দিয়ে লগইন।
- **Doctor Dashboard & Strict Isolation:** প্রতিটি ডাক্তার শুধু নিজের পেশেন্ট দেখতে ও একসেপ্ট করতে পারেন; **Hospital Doctors** ট্যাবে কোন ডাক্তারের কাছে পেশেন্ট আছে তা দেখা যায়।
- **Admin Dashboard & Free-Doctor Reassignment:** শুধুমাত্র অ্যাডমিন ফ্রি ডাক্তারের কাছে পেশেন্ট রি-অ্যাসাইন করতে পারেন।
- **Pharmacy & Unified BDT Billing:** বাংলাদশি টাকা (`৳`) ইনভয়েস, bKash/Nagad/Card/Cash পেমেন্ট ও প্রিন্ট রসিদ।
