'use client';

import { useState, useRef, useEffect } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import { authedFetch } from '@/lib/authed-fetch';
import { Header } from '@/components/Header';
import { DesignFooter } from '@/components/design/Footer';
import { Upload, FileText, CheckCircle, AlertCircle, Zap, ArrowRight, Lock, X, LogIn, Eye, EyeOff } from 'lucide-react';
import Link from 'next/link';
import { useScrollToResults } from '@/lib/hooks/useScrollToResults';

// WEBSITE page (per site/app split decision): marketing Header + Footer stay.
// Body is gold-on-black via scoped token remap on <main> (no <style> JSX block => no hydration risk).
// Buttons use inline styles, NOT .btn-primary/.btn-ghost (globals.css double-definition fights inline overrides).

const CIQ_DARK = {
  '--bg': '#0A0A08',
  '--bg-elevated': '#15130E',
  '--border': '#2A2620',
  '--accent': '#C9A24B',
  '--emerald': '#4FBF87',
  '--text': '#EDEAE3',
  '--text-muted': '#A8A296',
  '--text-dim': '#6E685C',
  background: '#0A0A08',
} as React.CSSProperties;

const GOLD_BTN: React.CSSProperties = {
  background: 'linear-gradient(180deg, #E4C169, #C9A24B)',
  color: '#141105',
  fontWeight: 600,
  border: 'none',
  borderRadius: 14,
  padding: '13px 18px',
  cursor: 'pointer',
};

const GHOST_BTN: React.CSSProperties = {
  background: 'var(--bg-elevated)',
  color: 'var(--text-muted)',
  fontWeight: 500,
  border: '1px solid var(--border)',
  borderRadius: 14,
  padding: '12px 16px',
  cursor: 'pointer',
};

const BANKS = [
  { id: 'HDFC',  name: 'HDFC Bank',        color: '#004C8F', pwdHint: 'First 4 letters of name + DOB DDMM -> e.g. GOVE0305' },
  { id: 'Axis',  name: 'Axis Bank',         color: '#97144D', pwdHint: 'PAN card number -> e.g. ABCDE1234F' },
  { id: 'AmEx',  name: 'American Express',  color: '#006FCF', pwdHint: 'Date of birth DDMMYYYY -> e.g. 03051985' },
  { id: 'ICICI', name: 'ICICI Bank',        color: '#F58220', pwdHint: 'Date of birth DDMMYYYY -> e.g. 03051985' },
  { id: 'SBI',   name: 'SBI Card',          color: '#2C4C9C', pwdHint: 'Date of birth DDMMYYYY -> e.g. 03051985' },
  { id: 'Kotak', name: 'Kotak Bank',        color: '#EF3E23', pwdHint: 'Date of birth DDMMYYYY -> e.g. 03051985' },
  { id: 'IDFC',  name: 'IDFC FIRST Bank',   color: '#9B0C2C', pwdHint: 'Registered mobile number' },
  { id: 'Yes',   name: 'YES Bank',          color: '#0C2461', pwdHint: 'Date of birth DDMMYYYY -> e.g. 03051985' },
  { id: 'RBL',   name: 'RBL Bank',          color: '#1D4ED8', pwdHint: 'Date of birth DDMMYYYY -> e.g. 03051985' },
  { id: 'IndusInd', name: 'IndusInd Bank',  color: '#312E81', pwdHint: 'Date of birth DDMMYYYY -> e.g. 03051985' },
  { id: 'SC',    name: 'Standard Chartered',color: '#0473EA', pwdHint: 'Date of birth DDMMYYYY -> e.g. 03051985' },
  { id: 'AU',    name: 'AU Small Finance',  color: '#7C2D12', pwdHint: 'Date of birth DDMMYYYY -> e.g. 03051985' },
];

export default function UploadStatementPage() {
  const [selectedBank, setSelectedBank] = useState<typeof BANKS[0] | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [statementImportId, setStatementImportId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [needsPassword, setNeedsPassword] = useState(false);
  const [pwdHint, setPwdHint] = useState('');
  const [pdfPassword, setPdfPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [savedCount, setSavedCount] = useState(0);
  const [manualPoints, setManualPoints] = useState('');
  const [savingPoints, setSavingPoints] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const { ref: resultsRef, scrollToResults } = useScrollToResults();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sb = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL || '',
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
    );
    sb.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        setUserId(user.id);
        authedFetch('/api/user-cards')
          .then(r => r.json())
          .then(d => setSavedCount(d.cards?.length || 0));
      }
    });
  }, []);

  const handleFile = (f: File) => {
    if (f.size > 10 * 1024 * 1024) { setError('File too large -- max 10MB'); return; }
    setFile(f); setError(''); setResult(null); setStatementImportId(null); setNeedsPassword(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault(); setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  };

  const handleParse = async () => {
    if (!file) return;
    setLoading(true); setError('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('bank', selectedBank?.id || 'Unknown');
      // Identity travels via the bearer token (authedFetch); the server ignores
      // any userId in the body. Anonymous uploads are parsed but not saved.
      // Locked PDFs are unlocked server-side, in memory, with this password.
      if (pdfPassword.trim()) formData.append('password', pdfPassword.trim());

      const res = await authedFetch('/api/parse-statement', { method: 'POST', body: formData });
      const data = await res.json();

      if (data.needsPassword) {
        // Stay on the form; reveal/spotlight the password field with the bank's hint.
        setNeedsPassword(true);
        setPwdHint(data.hint || selectedBank?.pwdHint || '');
        setError(data.error || 'This PDF is locked — enter its password to unlock it.');
      } else if (!res.ok || data.error) {
        setError(data.error || 'Failed to parse statement');
      } else {
        setResult(data.data);
        setStatementImportId(data.statementImportId ?? null);
        if (data.statementImportId) setSavedCount(c => c + 1);
        scrollToResults();
      }
    } catch (e: any) { setError(e.message); }
    setLoading(false);
  };

  const handleSaveManualPoints = async () => {
    const val = Number(manualPoints);
    if (savingPoints || !manualPoints.trim() || !Number.isSafeInteger(val) || val < 0) return;
    if (!userId || !result?.card_name?.trim()) return;
    setSavingPoints(true);
    setError('');
    try {
      const sb = createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL || '',
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
      );
      const bank = result.bank || selectedBank?.id;
      const cardName = result.card_name.trim();
      const last4 = /^\d{4}$/.test(result.card_last4) ? result.card_last4 : null;
      let match = sb.from('statement_imports').select('id').eq('user_id', userId).eq('bank', bank);
      match = last4 ? match.eq('card_last4', last4) : match.is('card_last4', null).eq('card_name', cardName);
      const existing = await match.order('imported_at', { ascending: false }).limit(1);
      if (existing.error) throw existing.error;
      const existingId = existing.data[0]?.id;
      const values = {
        bank,
        card_name: cardName,
        points_balance: val,
        points_currency: result.points_currency || 'Reward Points',
        confidence: 'manual',
        self_entered: true,
        imported_at: new Date().toISOString(),
      };
      const write = existingId
        ? sb.from('statement_imports').update(values).eq('id', existingId).eq('user_id', userId)
        : sb.from('statement_imports').insert({ ...values, user_id: userId, card_last4: last4 });
      const saved = await write.select('id').single();
      if (saved.error || !saved.data?.id) throw new Error('Balance save failed');
      setStatementImportId(saved.data.id);
      if (!existingId) setSavedCount(c => c + 1);
      setResult({ ...result, points_balance: val, confidence: 'manual' });
      setManualPoints('');
    } catch {
      setError('The balance could not be saved. Please retry.');
    } finally {
      setSavingPoints(false);
    }
  };

  const resetForAnother = () => {
    setResult(null); setFile(null);
    setStatementImportId(null);
    setNeedsPassword(false); setError('');
    setSelectedBank(null); setManualPoints('');
    setPdfPassword(''); setShowPwd(false);
  };

  return (
    <main className="min-h-screen" style={{ overflowX: 'hidden', ...CIQ_DARK }}>
      <Header />
      <section className="pt-28 pb-20 px-4 sm:px-6">
        <div className="max-w-2xl mx-auto">

          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border mb-6" style={{ background: 'color-mix(in srgb, var(--accent) 10%, transparent)', borderColor: 'color-mix(in srgb, var(--accent) 25%, transparent)' }}>
            <Zap className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
            <span className="text-[11px] font-mono uppercase tracking-widest" style={{ color: 'var(--accent)' }}>AI reads your points in 3 seconds</span>
          </div>

          <h1 className="font-display text-4xl sm:text-5xl mb-3 leading-tight" style={{ color: 'var(--text)' }}>
            Upload your <em className="not-italic" style={{ color: 'var(--accent)' }}>statement</em>
          </h1>
          <p className="text-lg mb-4" style={{ color: 'var(--text-muted)' }}>
            Download your monthly PDF from your bank app. Upload here. Points saved to your account -- never upload again.
          </p>

          {!userId && (
            <div className="rounded-xl p-4 mb-6 flex items-start gap-3" style={{ background: 'color-mix(in srgb, var(--accent) 8%, transparent)', border: '1px solid color-mix(in srgb, var(--accent) 25%, transparent)' }}>
              <LogIn className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--accent)' }} />
              <div>
                <p className="text-sm font-medium mb-1" style={{ color: 'var(--text)' }}>Sign in to save your points</p>
                <p className="text-xs mb-2" style={{ color: 'var(--text-muted)' }}>You can upload without signing in but points won&apos;t be saved to your dashboard.</p>
                <Link href="/login" className="text-xs font-medium" style={{ color: 'var(--accent)' }}>Sign in with Google &rarr;</Link>
              </div>
            </div>
          )}

          {userId && savedCount > 0 && !result && (
            <div className="rounded-xl p-3 mb-5 flex items-center justify-between" style={{ background: 'color-mix(in srgb, var(--emerald) 8%, transparent)', border: '1px solid color-mix(in srgb, var(--emerald) 20%, transparent)' }}>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4" style={{ color: 'var(--emerald)' }} />
                <span className="text-sm" style={{ color: 'var(--text)' }}>{savedCount} card{savedCount !== 1 ? 's' : ''} already saved to your dashboard</span>
              </div>
              <Link href="/dashboard" className="text-xs" style={{ color: 'var(--accent)' }}>My Wallet &rarr;</Link>
            </div>
          )}

          {!result && (
            <div className="space-y-5">
              <div>
                <label className="text-xs font-mono uppercase tracking-widest mb-3 block" style={{ color: 'var(--text-dim)' }}>
                  1. Select your bank
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {BANKS.map(bank => (
                    <button key={bank.id} onClick={() => setSelectedBank(bank)}
                      className="flex items-center gap-2.5 p-3 rounded-xl border text-left transition-all"
                      style={{ borderColor: selectedBank?.id === bank.id ? bank.color : 'var(--border)', background: selectedBank?.id === bank.id ? `${bank.color}26` : 'var(--bg-elevated)' }}>
                      <div className="w-8 h-8 rounded flex items-center justify-center text-white text-[10px] font-bold shrink-0" style={{ background: bank.color }}>
                        {bank.id.slice(0, 2)}
                      </div>
                      <span className="text-xs font-medium truncate" style={{ color: 'var(--text)' }}>{bank.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-mono uppercase tracking-widest mb-3 block" style={{ color: 'var(--text-dim)' }}>
                  2. Upload PDF statement
                </label>
                <div onDragOver={e => { e.preventDefault(); setDragging(true); }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => fileRef.current?.click()}
                  className="rounded-2xl border-2 border-dashed p-8 text-center cursor-pointer transition-all"
                  style={{ borderColor: dragging ? 'var(--accent)' : file ? 'var(--emerald)' : 'var(--border)', background: 'var(--bg-elevated)' }}>
                  <input ref={fileRef} type="file" accept=".pdf,application/pdf" className="hidden"
                    onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])} />
                  {file ? (
                    <div className="flex items-center justify-center gap-3">
                      <FileText className="w-5 h-5" style={{ color: 'var(--emerald)' }} />
                      <div className="text-left">
                        <div className="font-medium text-sm truncate max-w-xs" style={{ color: 'var(--text)' }}>{file.name}</div>
                        <div className="text-xs" style={{ color: 'var(--text-dim)' }}>{(file.size / 1024).toFixed(0)} KB</div>
                      </div>
                      <button onClick={e => { e.stopPropagation(); setFile(null); }}>
                        <X className="w-4 h-4" style={{ color: 'var(--text-dim)' }} />
                      </button>
                    </div>
                  ) : (
                    <div>
                      <Upload className="w-6 h-6 mx-auto mb-3" style={{ color: 'var(--text-dim)' }} />
                      <p className="text-sm font-medium mb-1" style={{ color: 'var(--text)' }}>Drop PDF here or tap to browse</p>
                      <p className="text-xs" style={{ color: 'var(--text-dim)' }}>PDF up to 10MB . Locked PDFs are fine — add the password below</p>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="text-xs font-mono uppercase tracking-widest mb-3 block" style={{ color: 'var(--text-dim)' }}>
                  3. PDF password <span style={{ textTransform: 'none', letterSpacing: 0, color: 'var(--text-dim)' }}>— only if your statement is locked</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPwd ? 'text' : 'password'}
                    value={pdfPassword}
                    maxLength={256}
                    onChange={e => setPdfPassword(e.target.value)}
                    autoComplete="off"
                    placeholder={selectedBank ? `e.g. ${selectedBank.pwdHint}` : 'The password your bank set on the PDF'}
                    className="w-full rounded-xl text-sm"
                    style={{ background: 'var(--bg-elevated)', border: `1px solid ${needsPassword ? 'var(--accent)' : 'var(--border)'}`, color: 'var(--text)', padding: '12px 46px 12px 14px' }}
                  />
                  <button type="button" onClick={() => setShowPwd(s => !s)}
                    aria-label={showPwd ? 'Hide password' : 'Show password'}
                    style={{ position: 'absolute', right: 0, top: 0, height: '100%', width: 46, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-dim)' }}>
                    {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {needsPassword && (
                  <p className="text-xs mt-2" style={{ color: 'var(--accent)' }}>
                    {selectedBank?.name || 'Your bank'} format: {pwdHint || selectedBank?.pwdHint}
                  </p>
                )}
                <p className="text-xs mt-2" style={{ color: 'var(--text-dim)' }}>
                  Used once to unlock the PDF in memory. Never saved, never leaves CreditIQ.
                </p>
              </div>

              {error && (
                <div className="rounded-xl p-3 text-sm flex items-center gap-2" style={{ background: 'color-mix(in srgb, #ef4444 10%, transparent)', color: '#ef8a80', border: '1px solid color-mix(in srgb, #ef4444 30%, transparent)' }}>
                  <AlertCircle className="w-4 h-4 shrink-0" /> {error}
                </div>
              )}

              <button onClick={handleParse} disabled={!file || loading}
                className="w-full text-base flex items-center justify-center gap-2"
                style={{ ...GOLD_BTN, opacity: !file || loading ? 0.55 : 1 }}>
                <Zap className="w-5 h-5" />
                {loading ? 'Reading your statement...' : needsPassword ? 'Unlock & extract my points' : 'Extract my points'}
              </button>

              <div className="rounded-xl p-4 border flex items-start gap-3" style={{ borderColor: 'var(--border)', background: 'var(--bg-elevated)' }}>
                <Lock className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--emerald)' }} />
                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  <strong style={{ color: 'var(--text)' }}>Your data is private.</strong> PDF is processed and immediately discarded. Only points balance is saved to your account.
                </p>
              </div>
            </div>
          )}

          {result && (
            <div ref={resultsRef} className="space-y-4" style={{ scrollMarginTop: 76 }}>
              <div className="rounded-2xl p-6 border" style={{ borderColor: 'color-mix(in srgb, var(--emerald) 30%, transparent)', background: 'color-mix(in srgb, var(--emerald) 6%, transparent)' }}>
                <div className="flex items-center gap-3 mb-5">
                  <CheckCircle className="w-6 h-6" style={{ color: 'var(--emerald)' }} />
                  <div>
                    <div className="font-medium" style={{ color: 'var(--text)' }}>
                      {result.customer_name ? `${result.customer_name}'s ` : ''}{result.bank || selectedBank?.name}
                      {statementImportId && <span className="text-xs ml-2 px-2 py-0.5 rounded-full" style={{ background: 'color-mix(in srgb, var(--emerald) 15%, transparent)', color: 'var(--emerald)' }}>Saved</span>}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--text-dim)' }}>
                      {result.card_name}{result.card_last4 ? ` . ${result.card_last4}` : ''} . {result.confidence} confidence
                    </div>
                  </div>
                </div>

                {result.points_balance != null ? (
                  <div className="p-4 rounded-xl" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
                    <div className="text-[10px] font-mono uppercase tracking-widest mb-1" style={{ color: 'var(--text-dim)' }}>
                      {result.points_currency || 'Reward Points'} balance
                    </div>
                    <div className="font-display text-4xl tabular" style={{ color: 'var(--accent)' }}>
                      {result.points_balance.toLocaleString('en-IN')}
                    </div>
                    {result.points_expiry && <div className="text-xs mt-1" style={{ color: 'var(--text-dim)' }}>Expires: {result.points_expiry}</div>}
                  </div>
                ) : (
                  <div className="p-4 rounded-xl" style={{ background: 'color-mix(in srgb, var(--accent) 6%, transparent)', border: '1px solid color-mix(in srgb, var(--accent) 25%, transparent)' }}>
                    <div className="text-[10px] font-mono uppercase tracking-widest mb-2" style={{ color: 'var(--text-dim)' }}>
                      Closing balance not found
                    </div>
                    <p className="text-xs mb-3" style={{ color: 'var(--text-muted)' }}>
                      Check your bank app or net banking for your current {result.points_currency || 'reward points'} balance.
                    </p>
                    {userId && result.card_name?.trim() && <div className="flex gap-2">
                      <input
                        type="number"
                        placeholder="e.g. 12500"
                        value={manualPoints}
                        onChange={e => setManualPoints(e.target.value)}
                        className="flex-1 px-3 py-2 rounded-xl text-sm border"
                        style={{ background: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--text)' }}
                      />
                      <button
                        onClick={handleSaveManualPoints}
                        disabled={savingPoints || !manualPoints.trim() || !Number.isSafeInteger(Number(manualPoints)) || Number(manualPoints) < 0}
                        className="text-sm px-4"
                        style={{ ...GOLD_BTN, padding: '10px 16px', opacity: !manualPoints || parseInt(manualPoints) <= 0 ? 0.5 : 1 }}
                      >
                        {savingPoints ? 'Saving…' : 'Save'}
                      </button>
                    </div>}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button onClick={resetForAnother} className="text-sm flex items-center justify-center gap-1.5" style={GHOST_BTN}>
                  <Upload className="w-4 h-4" /> Add another card
                </button>
                <Link href="/dashboard" className="text-sm flex items-center justify-center gap-1.5" style={{ ...GHOST_BTN, textDecoration: 'none', boxSizing: 'border-box' }}>
                  My Wallet <ArrowRight className="w-4 h-4" />
                </Link>
                {statementImportId && <Link href={`/optimize?statement=${encodeURIComponent(statementImportId)}`}
                  className="text-sm flex items-center justify-center gap-1.5"
                  style={{ ...GOLD_BTN, textDecoration: 'none', boxSizing: 'border-box' }}>
                  <Zap className="w-4 h-4" /> Optimize points
                </Link>}
              </div>

              {userId && !statementImportId && !result.card_name?.trim() && (
                <p className="text-sm" style={{ color: 'var(--text-muted)' }}>We couldn’t identify the card on this statement. Add the card in My Wallet to use the points optimiser.</p>
              )}

              {!userId && (
                <div className="rounded-xl p-4 border text-center" style={{ borderColor: 'color-mix(in srgb, var(--accent) 25%, transparent)', background: 'color-mix(in srgb, var(--accent) 6%, transparent)' }}>
                  <p className="text-sm mb-2" style={{ color: 'var(--text)' }}>Sign in to save these points to your dashboard</p>
                  <Link href="/login?next=%2Fupload-statement" className="text-sm inline-flex items-center gap-1.5" style={{ ...GOLD_BTN, textDecoration: 'none', boxSizing: 'border-box' }}>
                    <LogIn className="w-4 h-4" /> Sign in with Google
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
      <DesignFooter />
    </main>
  );
}
