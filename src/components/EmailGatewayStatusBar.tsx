import React, { useEffect, useState } from 'react';
import { Mail, CheckCircle2, AlertTriangle, Loader2 } from 'lucide-react';
import { getAccessToken, googleSignIn, initAuth } from '../services/googleAuth';

interface GatewayStatus {
  configured: boolean;
  provider: string;
  mode: string;
  sender?: string;
  detectedEnvFile?: string;
}

export const EmailGatewayStatusBar: React.FC = () => {
  const [serverStatus, setServerStatus] = useState<GatewayStatus | null>(null);
  const [gmailUserEmail, setGmailUserEmail] = useState<string | null>(null);
  const [gmailReady, setGmailReady] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [connectError, setConnectError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    fetch('/api/email-gateway/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data) setServerStatus(data);
      })
      .catch(() => {});

    void getAccessToken().then((tok) => {
      if (active && tok) setGmailReady(true);
    });

    const unsub = initAuth(
      (user, tok) => {
        if (active && tok) {
          setGmailReady(true);
          setGmailUserEmail(user.email || null);
        }
      },
      () => {
        if (active) {
          setGmailReady(false);
          setGmailUserEmail(null);
        }
      }
    );

    return () => {
      active = false;
      unsub();
    };
  }, []);

  const handleConnectGmail = async () => {
    setConnecting(true);
    setConnectError(null);
    try {
      const res = await googleSignIn();
      if (res?.accessToken) {
        setGmailReady(true);
        setGmailUserEmail(res.user?.email || null);
      } else {
        setConnectError('Google sign-in popup was closed before completing. Click the button again to connect Gmail.');
      }
    } catch (err: any) {
      setConnectError(err?.message || 'Google sign-in could not be completed.');
    } finally {
      setConnecting(false);
    }
  };

  if (serverStatus?.configured) {
    return (
      <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>
            <strong>Real Email Gateway Active:</strong> {serverStatus.mode}
            {serverStatus.detectedEnvFile && serverStatus.detectedEnvFile !== 'none'
              ? ` (Loaded from ${serverStatus.detectedEnvFile})`
              : ''}
          </span>
        </div>
        <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">
          Auto-Send Ready
        </span>
      </div>
    );
  }

  if (gmailReady) {
    return (
      <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>
            <strong>Real Email Active via Gmail OAuth</strong>
            {gmailUserEmail ? ` (${gmailUserEmail})` : ''} — Confirming any appointment will send a real email automatically.
          </span>
        </div>
        <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">
          Gmail Connected
        </span>
      </div>
    );
  }

  return (
    <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="font-bold">
            Real Email Not Configured on Server ({serverStatus?.detectedEnvFile === 'none' ? 'No .env file detected' : 'Preview Mode'})
          </p>
          <p className="text-[11px] text-amber-900 leading-relaxed">
            Connect your Gmail account in 1 click to send real confirmation emails right now, or on your local PC ensure the file is named <code className="px-1 bg-amber-100 rounded font-mono">.env</code> (not <code className="px-1 bg-amber-100 rounded font-mono">.cnv</code> or <code className="px-1 bg-amber-100 rounded font-mono">.env.txt</code>) with <code className="px-1 bg-amber-100 rounded font-mono">SMTP_EMAIL</code> &amp; <code className="px-1 bg-amber-100 rounded font-mono">SMTP_APP_PASSWORD</code>.
          </p>
          {connectError && (
            <p className="text-[11px] font-semibold text-rose-700 pt-0.5">{connectError}</p>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={handleConnectGmail}
        disabled={connecting}
        className="px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white font-bold text-[11px] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
      >
        {connecting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Mail className="w-3.5 h-3.5" />}
        <span>{connecting ? 'Connecting...' : 'Connect Gmail to Send Real Mail'}</span>
      </button>
    </div>
  );
};
