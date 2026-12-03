import React, { useState, useEffect } from 'react';
import { 
  initAuth, googleSignIn, logout, getAccessToken 
} from '../services/googleAuth';
import { 
  listDriveFiles, uploadDriveFile, deleteDriveFile, DriveFile 
} from '../services/googleDriveService';
import { openGooglePicker } from '../services/googlePickerService';
import { User } from 'firebase/auth';
import { 
  HardDrive, Search, Upload, Trash2, ExternalLink, 
  RefreshCw, CheckCircle2, AlertTriangle, FileText, 
  Image as ImageIcon, Folder, LogOut,
  Layers, Lock
} from 'lucide-react';

export const GoogleDriveHub: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [needsAuth, setNeedsAuth] = useState(true);

  // File explorer state
  const [files, setFiles] = useState<DriveFile[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Picker picked files state
  const [pickedFiles, setPickedFiles] = useState<google.picker.PickerDoc[]>([]);

  // Upload modal state
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadTitle, setUploadTitle] = useState('Patient_Clinical_Summary_INV2026.txt');
  const [uploadContent, setUploadContent] = useState(
    'MEDIPULSE CLINICAL REPORT\nPatient: Alexander Rivera\nAttending: Dr. Marcus Vance\nDiagnosis: Stage 1 Essential Hypertension\nDate: 2026-10-29\nPrescription: Lisinopril 10mg Once Daily'
  );
  const [isUploading, setIsUploading] = useState(false);

  // Destructive delete confirmation modal state (MANDATORY per skill)
  const [fileToDelete, setFileToDelete] = useState<DriveFile | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Initialize auth state
  useEffect(() => {
    const unsubscribe = initAuth(
      (authUser, authToken) => {
        setUser(authUser);
        setToken(authToken);
        setNeedsAuth(false);
        fetchFiles(authToken);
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
        fetchFiles(result.accessToken);
      } else {
        setErrorMessage('Google sign-in popup was closed before finishing. Please try again.');
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Google sign-in could not be completed. Please try again.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setToken(null);
    setFiles([]);
    setPickedFiles([]);
    setNeedsAuth(true);
  };

  const fetchFiles = async (accessTokenToUse?: string) => {
    const activeToken = accessTokenToUse || token || (await getAccessToken());
    if (!activeToken) return;

    setLoadingFiles(true);
    setErrorMessage(null);
    try {
      const result = await listDriveFiles(activeToken, searchQuery);
      setFiles(result);
    } catch (err: any) {
      console.error('Error fetching Drive files:', err);
      setErrorMessage(err.message || 'Unable to list Google Drive files');
    } finally {
      setLoadingFiles(false);
    }
  };

  // Launch Google Picker
  const handleLaunchPicker = async (viewType: 'all' | 'images' | 'pdf' = 'all') => {
    const activeToken = token || (await getAccessToken());
    if (!activeToken) {
      setErrorMessage('Please sign in with Google first to access Google Picker.');
      return;
    }

    setErrorMessage(null);
    try {
      await openGooglePicker({
        accessToken: activeToken,
        viewType,
        title: viewType === 'images' ? 'Pick Clinical Images & Scans' : viewType === 'pdf' ? 'Pick Medical PDF Reports' : 'Select Hospital Records from Google Drive',
        onPicked: (docs) => {
          setPickedFiles(prev => [...docs, ...prev]);
          setSuccessMessage(`Attached ${docs.length} file(s) via Google Picker: "${docs.map(d => d.name).join(', ')}"`);
          setTimeout(() => setSuccessMessage(null), 5000);
        },
        onCancel: () => {
          // User closed picker without selection
        }
      });
    } catch (err: any) {
      console.error('Picker error:', err);
      setErrorMessage(err.message || 'Failed to open Google Picker');
    }
  };

  // Upload clinical document
  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    const activeToken = token || (await getAccessToken());
    if (!activeToken || !uploadTitle) return;

    setIsUploading(true);
    setErrorMessage(null);
    try {
      const newFile = await uploadDriveFile(
        activeToken,
        uploadTitle,
        uploadContent,
        'text/plain',
        'Clinical document generated by MediPulse Hospital Management System'
      );
      setSuccessMessage(`Successfully uploaded "${newFile.name}" to Google Drive!`);
      setShowUploadModal(false);
      fetchFiles(activeToken);
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: any) {
      console.error('Upload error:', err);
      setErrorMessage(err.message || 'Failed to upload document to Google Drive');
    } finally {
      setIsUploading(false);
    }
  };

  // Delete file with explicit confirmation (MANDATORY per skill)
  const confirmDeleteFile = async () => {
    if (!fileToDelete) return;
    const activeToken = token || (await getAccessToken());
    if (!activeToken) return;

    setIsDeleting(true);
    setErrorMessage(null);
    try {
      await deleteDriveFile(activeToken, fileToDelete.id);
      setSuccessMessage(`File "${fileToDelete.name}" was successfully deleted from Google Drive.`);
      setFileToDelete(null);
      fetchFiles(activeToken);
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: any) {
      console.error('Delete error:', err);
      setErrorMessage(err.message || 'Failed to delete file from Google Drive');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="p-6 bg-linear-to-r from-blue-900 via-teal-950 to-slate-900 text-white rounded-2xl shadow-md border border-blue-800/40 relative overflow-hidden">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-semibold mb-2 border border-blue-500/30">
              <HardDrive className="w-3.5 h-3.5" />
              <span>Google Workspace Cloud Storage</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Google Drive & Google Picker Integration Hub
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              Seamlessly browse, attach, search, and upload clinical diagnostic files, medical scans, and reports directly to Google Drive.
            </p>
          </div>

          {/* User Account / Sign In Status */}
          <div className="flex items-center gap-3 shrink-0">
            {user ? (
              <div className="flex items-center gap-3 bg-white/10 p-2.5 rounded-xl border border-white/10 backdrop-blur-xs">
                {user.photoURL ? (
                  <img src={user.photoURL} alt={user.displayName || 'User'} className="w-9 h-9 rounded-full border border-teal-400" />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-teal-600 flex items-center justify-center font-bold text-white text-xs">
                    {user.email?.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="text-left text-xs">
                  <span className="font-bold block truncate max-w-36 text-white">{user.displayName || 'Google User'}</span>
                  <span className="text-[10px] text-teal-300 truncate block max-w-36">{user.email}</span>
                </div>
                <button
                  onClick={handleLogout}
                  title="Disconnect Google Account"
                  className="p-1.5 text-slate-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors ml-1"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              /* Official Google Sign-in button per skill specification */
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
            <span className="font-bold">Google API Notice: </span>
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

      {/* Actions Bar: Picker Launchers & Upload Controls */}
      <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* Google Picker Action Buttons */}
          <button
            onClick={() => handleLaunchPicker('all')}
            disabled={needsAuth}
            className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-2 shadow-xs transition-colors cursor-pointer"
          >
            <Folder className="w-3.5 h-3.5" />
            <span>Launch Google Picker</span>
          </button>

          <button
            onClick={() => handleLaunchPicker('images')}
            disabled={needsAuth}
            className="px-3 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 disabled:opacity-50 text-sky-800 border border-sky-200 font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <ImageIcon className="w-3.5 h-3.5 text-sky-600" />
            <span>Pick Scans / Images</span>
          </button>

          <button
            onClick={() => handleLaunchPicker('pdf')}
            disabled={needsAuth}
            className="px-3 py-2 rounded-xl bg-teal-50 hover:bg-teal-100 disabled:opacity-50 text-teal-800 border border-teal-200 font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-teal-600" />
            <span>Pick Lab PDFs</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {/* Upload new document button */}
          <button
            onClick={() => setShowUploadModal(true)}
            disabled={needsAuth}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload Clinical Note</span>
          </button>
        </div>
      </div>

      {/* Google Picker Picked Files Banner (If any files were selected via Picker) */}
      {pickedFiles.length > 0 && (
        <div className="p-5 bg-blue-50/70 rounded-2xl border border-blue-200 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-blue-900 flex items-center gap-2">
              <Folder className="w-4 h-4 text-blue-600" />
              Attached via Google Picker ({pickedFiles.length} items)
            </h3>
            <button
              onClick={() => setPickedFiles([])}
              className="text-xs text-blue-600 hover:text-blue-800 font-semibold"
            >
              Clear Attachments
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {pickedFiles.map((doc, idx) => (
              <div key={idx} className="p-3 bg-white rounded-xl border border-blue-200 text-xs shadow-2xs flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className="font-bold text-slate-900 block truncate">{doc.name}</span>
                  <span className="text-[10px] text-slate-500 font-mono block truncate">{doc.mimeType}</span>
                </div>
                {doc.url && (
                  <a
                    href={doc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg shrink-0"
                    title="Open in Google Drive"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Google Drive Live File Explorer Table */}
      <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 mb-4">
          <div>
            <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-teal-600" />
              My Google Drive Files
            </h3>
            <p className="text-xs text-slate-500">Live files retrieved from your authorized Google Drive storage</p>
          </div>

          {/* Search & Refresh */}
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search Drive files..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && fetchFiles()}
                disabled={needsAuth}
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:border-teal-500 disabled:opacity-50"
              />
            </div>

            <button
              onClick={() => fetchFiles()}
              disabled={needsAuth || loadingFiles}
              className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors disabled:opacity-50"
              title="Refresh Files"
            >
              <RefreshCw className={`w-4 h-4 ${loadingFiles ? 'animate-spin text-teal-600' : ''}`} />
            </button>
          </div>
        </div>

        {/* Content State */}
        {needsAuth ? (
          <div className="text-center py-12 px-4 space-y-3">
            <Lock className="w-12 h-12 text-slate-400 mx-auto opacity-50" />
            <h4 className="font-bold text-slate-800 text-sm">Google Drive Authentication Required</h4>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Please sign in with your Google Account using the button above to view your Google Drive files and launch Google Picker.
            </p>
            <div className="pt-2">
              <button
                onClick={handleLogin}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors"
              >
                Sign in with Google
              </button>
            </div>
          </div>
        ) : loadingFiles ? (
          <div className="text-center py-12 text-slate-500 text-xs">
            <RefreshCw className="w-8 h-8 text-teal-600 animate-spin mx-auto mb-2" />
            <span>Loading files from Google Drive...</span>
          </div>
        ) : files.length === 0 ? (
          <div className="text-center py-10 text-slate-400 text-xs">
            <Folder className="w-12 h-12 text-slate-300 mx-auto mb-2" />
            <p className="font-semibold text-slate-700">No Drive Files Found</p>
            <p className="text-slate-400">Click "Upload Clinical Note" to add your first document.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 uppercase text-[10px] font-semibold">
                  <th className="py-2.5 px-3">File Name</th>
                  <th className="py-2.5 px-3">Type</th>
                  <th className="py-2.5 px-3">Size</th>
                  <th className="py-2.5 px-3">Last Modified</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {files.map((file) => {
                  const isImage = file.mimeType.startsWith('image/');
                  const isPdf = file.mimeType === 'application/pdf';
                  const isDoc = file.mimeType.includes('document') || file.mimeType.includes('text');

                  return (
                    <tr key={file.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500 shrink-0">
                            {isImage ? <ImageIcon className="w-4 h-4 text-sky-600" /> :
                             isPdf ? <FileText className="w-4 h-4 text-rose-600" /> :
                             isDoc ? <FileText className="w-4 h-4 text-blue-600" /> :
                             <Folder className="w-4 h-4 text-amber-600" />}
                          </div>
                          <span className="font-bold text-slate-900 truncate max-w-xs">{file.name}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-500 font-mono text-[11px] truncate max-w-44">
                        {file.mimeType.replace('application/', '').replace('vnd.google-apps.', '')}
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-500 text-[11px]">
                        {file.size ? `${(Number(file.size) / 1024).toFixed(1)} KB` : '—'}
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-500 text-[11px]">
                        {file.modifiedTime ? new Date(file.modifiedTime).toLocaleDateString() : '—'}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {file.webViewLink && (
                            <a
                              href={file.webViewLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1 text-teal-700 bg-teal-50 hover:bg-teal-100 rounded text-[11px] font-semibold flex items-center gap-1 border border-teal-200"
                            >
                              <span>Open</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                          <button
                            onClick={() => setFileToDelete(file)}
                            className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                            title="Delete file from Google Drive"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Upload File Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900 mb-1">Upload Clinical Note to Google Drive</h3>
            <p className="text-xs text-slate-500 mb-4">Saves the consultation text securely into your authorized Drive root.</p>

            <form onSubmit={handleUpload} className="space-y-3.5 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">File Name</label>
                <input
                  type="text"
                  required
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono text-slate-800"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Document Content</label>
                <textarea
                  rows={6}
                  required
                  value={uploadContent}
                  onChange={(e) => setUploadContent(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono text-xs text-slate-800"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUploading}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold rounded-lg shadow-xs"
                >
                  {isUploading ? 'Uploading to Drive...' : 'Save to Drive'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Mandatory Destructive Operation Confirmation Dialog (Per Skill Requirements) */}
      {fileToDelete && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 text-xs">
            <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center mb-3">
              <AlertTriangle className="w-5 h-5" />
            </div>

            <h3 className="text-base font-extrabold text-slate-900 mb-1">
              Delete File from Google Drive?
            </h3>
            <p className="text-slate-600 leading-relaxed mb-3">
              Are you sure you want to permanently delete <strong className="text-slate-900 font-mono">"{fileToDelete.name}"</strong> from your Google Drive? This action cannot be undone.
            </p>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-slate-500 mb-4 font-mono text-[11px]">
              <div>ID: {fileToDelete.id}</div>
              <div>Type: {fileToDelete.mimeType}</div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setFileToDelete(null)}
                className="px-4 py-2 font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteFile}
                disabled={isDeleting}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-extrabold rounded-lg shadow-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? 'Deleting...' : 'Confirm & Delete File'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
