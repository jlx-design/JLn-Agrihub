import { useEffect, useRef, useState } from 'react';
import { MailCheck, ShieldCheck } from 'lucide-react';
import { useSession } from '../lib/session';
import { guard } from '../lib/guard';
import { Button, ErrorBox, Input } from '../components/ui';

// Second step for the administrator: a one-time code sent to the admin's email.
export default function AdminVerify() {
  const { refresh, user } = useSession();
  const [stage, setStage] = useState('idle'); // idle | sent
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const [wait, setWait] = useState(0);
  const started = useRef(false);

  useEffect(() => {
    if (wait <= 0) return undefined;
    const id = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  const send = async () => {
    setBusy(true); setErr(null);
    const r = await guard('otp_send', {}, true);
    setBusy(false);
    if (r.ok) { setStage('sent'); setWait(45); } else setErr(r.data.error || 'Could not send the code.');
  };

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    send();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const verify = async (e) => {
    e.preventDefault();
    if (!code.trim()) return;
    setBusy(true); setErr(null);
    const r = await guard('otp_verify', { code }, true);
    if (r.ok) { await refresh(); setBusy(false); return; }
    setBusy(false);
    setErr(r.data.error || 'That code is not right.');
  };

  const masked = (user?.email || '').replace(/^(.).*(@.*)$/, '$1•••$2');

  return (
    <div className="max-w-sm mx-auto px-5 py-14">
      <div className="h-14 w-14 rounded-2xl bg-leaf-50 text-leaf-600 flex items-center justify-center mx-auto">
        {stage === 'sent' ? <MailCheck className="h-7 w-7" /> : <ShieldCheck className="h-7 w-7" />}
      </div>
      <h1 className="t-h1 text-forest-900 text-center mt-5">Admin verification</h1>
      <p className="t-small text-muted text-center mt-2">
        {stage === 'sent' ? <>We sent a code to <b>{masked}</b>. Enter it below to open the admin panel.</> : 'Sending a code to your email…'}
      </p>
      <form onSubmit={verify} className="mt-6 space-y-4" noValidate>
        <Input value={code} onChange={(e) => setCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 10))} inputMode="numeric" autoComplete="one-time-code" placeholder="Code" className="text-center tracking-[0.4em] text-lg" />
        <ErrorBox error={err} />
        <Button type="submit" size="lg" className="w-full" loading={busy} disabled={!code}>Verify</Button>
        <button type="button" onClick={send} disabled={busy || wait > 0} className="w-full text-sm font-semibold text-leaf-600 disabled:text-muted">
          {wait > 0 ? 'Send a new code in ' + wait + 's' : 'Send a new code'}
        </button>
      </form>
    </div>
  );
}
