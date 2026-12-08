import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  Copy,
  Database,
  Download,
  Lock,
  LogOut,
  PhoneCall,
  RefreshCw,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import {
  AuditLogEntry,
  BusinessRecord,
  CATEGORIES,
  CITIES,
  CallLogEntry,
  CallOutcome,
  CheckoutSession,
  CitySlug,
  ClaimDispute,
  CommissionLedgerEntry,
  CorrectionRequest,
  SalespersonProfile,
  TERRITORIES,
  formatPence,
  getTerritoriesForCity,
} from '../shared/types.ts';

interface ProspectRow extends BusinessRecord {
  claimToken: string | null;
  claimStatus: string | null;
  archetype: string | null;
  callCount: number;
  lastCallOutcome: string | null;
  followUpDate: string | null;
}

interface StaffOverview {
  funnel: Record<string, number>;
  bySalesperson: Array<SalespersonProfile & { calls: number; linksSent: number; paidSales: number; commissionPence: number }>;
  byTerritory: Array<{ slug: string; name: string; launchStatus: string; total: number; claimed: number; paid: number }>;
  byCategory: Array<{ slug: string; name: string; total: number; paid: number }>;
  commissions: CommissionLedgerEntry[];
  recentCheckouts: CheckoutSession[];
  recentCalls: CallLogEntry[];
  disputes: ClaimDispute[];
  corrections: CorrectionRequest[];
  auditLogs: AuditLogEntry[];
}

export function SalesCrmPage() {
  const { navigate, staffToken, activeSalesperson, setStaffSession } = useApp();

  // Staff auth state
  const [requiresInitialSetup, setRequiresInitialSetup] = useState(false);
  const [salespeople, setSalespeople] = useState<SalespersonProfile[]>([]);
  const [selectedSpId, setSelectedSpId] = useState('sp_oliver');
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  // CRM Workspace state
  const [tab, setTab] = useState<'prospects' | 'analytics' | 'scripts' | 'compliance'>('prospects');
  const [city, setCity] = useState<string>('london');
  const [territory, setTerritory] = useState('harrow');
  const [category, setCategory] = useState('all');
  const [q, setQ] = useState('');
  const [prospects, setProspects] = useState<ProspectRow[]>([]);
  const [overview, setOverview] = useState<StaffOverview | null>(null);

  // Selected prospect call & claim drawer
  const [activeProspect, setActiveProspect] = useState<ProspectRow | null>(null);
  const [callOutcome, setCallOutcome] = useState<CallOutcome>('answered_interested');
  const [callNotes, setCallNotes] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [generatedLinkData, setGeneratedLinkData] = useState<{
    claimPath: string;
    previewPath: string;
    fullClaimUrl: string;
    whatsappTemplate: string;
    archetype: string;
  } | null>(null);
  const [copiedMsg, setCopiedMsg] = useState(false);

  // Scraper dry-run output
  const [dryRunReport, setDryRunReport] = useState<{
    processed: number;
    validReady: Array<{ normalizedName: string; territory: string; category: string; postcode: string; provenanceNote: string }>;
    duplicatesDetected: Array<{ candidateName: string; matchedBusinessId: string; matchReason: string }>;
    exceptions: Array<{ candidateName: string; issue: string }>;
  } | null>(null);

  useEffect(() => {
    fetch('/api/staff/auth-status')
      .then((r) => r.json())
      .then((d) => {
        setRequiresInitialSetup(Boolean(d.requiresInitialSetup));
        setSalespeople(d.salespeople || []);
      })
      .catch(() => {});
  }, []);

  const loadData = useCallback(async () => {
    if (!staffToken) return;
    const headers = { Authorization: `Bearer ${staffToken}` };
    const params = new URLSearchParams({ city, territory, category });
    if (q.trim()) params.set('q', q.trim());

    const [pRes, oRes] = await Promise.all([
      fetch(`/api/staff/prospects?${params.toString()}`, { headers }),
      fetch('/api/staff/overview', { headers }),
    ]);
    if (pRes.ok) {
      const pBody = await pRes.json();
      setProspects(pBody.items || []);
    }
    if (oRes.ok) {
      const oBody = await oRes.json();
      setOverview(oBody);
    }
  }, [staffToken, city, territory, category, q]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleStaffAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const endpoint = requiresInitialSetup ? '/api/staff/bootstrap' : '/api/staff/login';
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode, salespersonId: selectedSpId }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      setAuthError(body.error || 'Authentication failed');
      return;
    }
    setRequiresInitialSetup(false);
    setStaffSession({
      token: body.token,
      activeSalesperson: body.activeSalesperson,
    });
  };

  const handleLogCall = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffToken || !activeProspect) return;
    const res = await fetch(`/api/staff/prospects/${encodeURIComponent(activeProspect.id)}/call`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${staffToken}`,
      },
      body: JSON.stringify({
        outcome: callOutcome,
        notes: callNotes,
        followUpDate: followUpDate || null,
        salespersonId: activeSalesperson?.id,
      }),
    });
    if (res.ok) {
      setCallNotes('');
      setFollowUpDate('');
      loadData();
    }
  };

  const handleSendClaim = async (biz: ProspectRow) => {
    if (!staffToken) return;
    setActiveProspect(biz);
    setCopiedMsg(false);
    const res = await fetch(`/api/staff/prospects/${encodeURIComponent(biz.id)}/send-claim`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${staffToken}`,
      },
      body: JSON.stringify({ salespersonId: activeSalesperson?.id }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      setGeneratedLinkData(null);
      setAuthError(body.error || 'Could not generate claim link');
      return;
    }
    setAuthError(null);
    setGeneratedLinkData(body);
    loadData();
  };

  const handleRefund = async (checkoutId: string) => {
    if (!staffToken) return;
    await fetch(`/api/staff/transactions/${encodeURIComponent(checkoutId)}/refund`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${staffToken}`,
      },
      body: JSON.stringify({ reason: 'Sandbox refund & commission reversal verification' }),
    });
    loadData();
  };

  const handleRunDryRun = async () => {
    if (!staffToken) return;
    const res = await fetch('/api/staff/import-dry-run', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${staffToken}`,
      },
      body: JSON.stringify({}),
    });
    const body = await res.json().catch(() => ({}));
    if (res.ok) setDryRunReport(body.report);
  };

  const handleDownloadCsv = async () => {
    if (!staffToken) return;
    const res = await fetch('/api/staff/commissions/export', {
      headers: { Authorization: `Bearer ${staffToken}` },
    });
    if (!res.ok) return;
    const text = await res.text();
    const blob = new Blob([text], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'siteworks-commissions.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!staffToken) {
    return (
      <div className="max-w-[480px] mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-slate-200 rounded-lg p-7 space-y-5">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs text-slate-500">
              <Lock className="w-3.5 h-3.5" />
              <span>SiteWorks Internal Sales &amp; Operations</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 mt-1">
              {requiresInitialSetup ? 'Set Initial Staff Passcode' : 'Staff Console Sign In'}
            </h1>
            <p className="text-xs text-slate-600 mt-1.5">
              {requiresInitialSetup
                ? 'First-run setup: create a staff passcode (6+ characters) to protect the Sales CRM, commission ledger, and refund tools.'
                : 'Enter your staff passcode and select your caller profile.'}
            </p>
          </div>

          {authError && (
            <div className="p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">
              {authError}
            </div>
          )}

          <form onSubmit={handleStaffAuth} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Active Salesperson</label>
              <select
                value={selectedSpId}
                onChange={(e) => setSelectedSpId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm bg-white"
              >
                {salespeople.map((sp) => (
                  <option key={sp.id} value={sp.id}>{sp.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {requiresInitialSetup ? 'Create Passcode (min 6 characters)' : 'Staff Passcode'}
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-md cursor-pointer"
            >
              {requiresInitialSetup ? 'Save Passcode & Open Sales CRM' : 'Sign In to Sales CRM'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <div className="text-xs text-slate-500">
            SiteWorks Sales CRM · Active Caller: <span className="font-medium text-slate-900">{activeSalesperson?.name}</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mt-0.5">
            UK Prospecting &amp; Location Launch Console
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadData}
            className="px-3 py-2 border border-slate-300 bg-white text-xs font-medium rounded-md inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => setStaffSession(null)}
            className="px-3 py-2 border border-slate-300 bg-white text-xs font-medium rounded-md inline-flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-lg w-fit">
        {[
          { id: 'prospects', label: 'Prospect Queue & Claim Links' },
          { id: 'analytics', label: 'Funnel & Commission Ledger' },
          { id: 'scripts', label: 'Call Scripts & Objections' },
          { id: 'compliance', label: 'Scraper Adapter, Disputes & Audit' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as typeof tab)}
            className={`px-3.5 py-2 text-xs font-medium rounded-md cursor-pointer transition-colors ${
              tab === item.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {authError && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-800">
          {authError}
        </div>
      )}

      {tab === 'prospects' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Prospect Table */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <select
                value={city}
                onChange={(e) => {
                  const nextCity = e.target.value;
                  setCity(nextCity);
                  if (nextCity === 'all') {
                    setTerritory('all');
                  } else {
                    const subs = getTerritoriesForCity(nextCity as CitySlug);
                    setTerritory(subs[0]?.slug || 'all');
                  }
                }}
                className="px-3 py-2 border border-slate-300 rounded-md text-xs bg-white"
              >
                <option value="all">All UK Cities</option>
                {CITIES.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name} ({c.launchStatus})
                  </option>
                ))}
              </select>
              <select
                value={territory}
                onChange={(e) => setTerritory(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-md text-xs bg-white"
              >
                <option value="all">All Sub-Areas</option>
                {(city !== 'all' ? getTerritoriesForCity(city as CitySlug) : TERRITORIES).map((t) => (
                  <option key={t.slug} value={t.slug}>
                    {t.name} ({t.launchStatus})
                  </option>
                ))}
              </select>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-md text-xs bg-white"
              >
                <option value="all">All Categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>{c.name}</option>
                ))}
              </select>
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Filter name / postcode"
                className="px-3 py-2 border border-slate-300 rounded-md text-xs"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2 pr-3">Business</th>
                    <th className="py-2 pr-3">Phone</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {prospects.map((biz) => (
                    <tr key={biz.id} className={activeProspect?.id === biz.id ? 'bg-blue-50/40' : 'hover:bg-slate-50'}>
                      <td className="py-2.5 pr-3">
                        <div className="font-semibold text-slate-900">{biz.name}</div>
                        <div className="text-[11px] text-slate-500 capitalize">
                          {biz.category} · {biz.operatingAddress.postcode}
                          {biz.archetype ? ` · ${biz.archetype}` : ''}
                        </div>
                      </td>
                      <td className="py-2.5 pr-3 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {biz.telephone}
                      </td>
                      <td className="py-2.5 pr-3 whitespace-nowrap">
                        {biz.suppressionStatus !== 'none' ? (
                          <span className="text-red-700 font-medium uppercase">{biz.suppressionStatus}</span>
                        ) : (
                          <span className="capitalize text-slate-700">
                            {biz.status} · {biz.packageTier}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleSendClaim(biz)}
                          className="px-2.5 py-1.5 bg-[#0F3D91] hover:bg-[#0B2E6E] text-white rounded text-[11px] font-medium cursor-pointer"
                        >
                          Claim Link &amp; Call
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right Call & WhatsApp Claim Workspace */}
          <div className="lg:col-span-5 space-y-5">
            {activeProspect ? (
              <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-5">
                <div>
                  <div className="text-xs text-slate-500">Selected Prospect</div>
                  <h2 className="text-lg font-bold text-slate-900">{activeProspect.name}</h2>
                  <div className="text-xs font-mono tabular-nums text-slate-600 mt-0.5">
                    {activeProspect.telephone} · {activeProspect.operatingAddress.line1}, {activeProspect.operatingAddress.postcode}
                  </div>
                </div>

                {generatedLinkData && (
                  <div className="p-4 bg-[#F8F9FA] border border-slate-200 rounded-md space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-900 inline-flex items-center gap-1.5">
                        <Send className="w-3.5 h-3.5 text-[#0F3D91]" />
                        <span>Secure Claim Link Ready</span>
                      </span>
                      <span className="font-mono text-slate-500">{generatedLinkData.archetype}</span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => navigate(generatedLinkData.claimPath)}
                        className="px-3 py-1.5 bg-[#0F3D91] text-white text-xs font-medium rounded inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span>Open Owner Claim Flow</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate(generatedLinkData.previewPath)}
                        className="px-3 py-1.5 border border-slate-300 bg-white text-slate-800 text-xs font-medium rounded inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span>Open Website Preview</span>
                      </button>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
                        <span>WhatsApp Message Template</span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(generatedLinkData.whatsappTemplate);
                            setCopiedMsg(true);
                          }}
                          className="text-[#0F3D91] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                          <span>{copiedMsg ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                      <pre className="p-2.5 bg-white border border-slate-200 rounded text-[11px] text-slate-700 whitespace-pre-wrap font-sans">
                        {generatedLinkData.whatsappTemplate}
                      </pre>
                    </div>
                  </div>
                )}

                <form onSubmit={handleLogCall} className="space-y-3 pt-2 border-t border-slate-200">
                  <div className="text-xs font-semibold text-slate-900 inline-flex items-center gap-1.5">
                    <PhoneCall className="w-3.5 h-3.5 text-slate-600" />
                    <span>Log Call Attempt</span>
                  </div>
                  <select
                    value={callOutcome}
                    onChange={(e) => setCallOutcome(e.target.value as CallOutcome)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-xs bg-white"
                  >
                    <option value="answered_interested">Answered — Interested</option>
                    <option value="claim_link_sent">Claim Link Sent via WhatsApp</option>
                    <option value="callback_booked">Callback Booked</option>
                    <option value="no_answer">No Answer</option>
                    <option value="gatekeeper">Gatekeeper</option>
                    <option value="not_interested">Not Interested</option>
                    <option value="tps_suppressed">Mark TPS / Opt-Out Suppressed</option>
                    <option value="won">Paid &amp; Won</option>
                  </select>
                  <input
                    type="date"
                    value={followUpDate}
                    onChange={(e) => setFollowUpDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-xs"
                  />
                  <textarea
                    rows={2}
                    value={callNotes}
                    onChange={(e) => setCallNotes(e.target.value)}
                    placeholder="Call summary, objections raised, decision-maker name..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-xs"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-slate-900 text-white text-xs font-medium rounded-md cursor-pointer"
                  >
                    Save Call Outcome
                  </button>
                </form>
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-sm text-slate-600">
                Select any prospect on the left and click <strong>Claim Link &amp; Call</strong> to prepare their WhatsApp link, inspect their prebuilt preview, or log a call outcome.
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'analytics' && overview && (
        <div className="space-y-6">
          {/* Funnel Counters */}
          <div className="bg-white border border-slate-200 rounded-lg p-6">
            <h2 className="text-base font-semibold text-slate-900 mb-4">
              Recorded Commercial Funnel (Real Event Totals)
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
              {[
                { label: 'Total Prospects', val: overview.funnel.totalProspects },
                { label: 'Previews Prepared', val: overview.funnel.previewsPrepared },
                { label: 'Claim Links Sent', val: overview.funnel.claimLinksSent },
                { label: 'Claims Completed', val: overview.funnel.claimsCompleted },
                { label: 'Paid Conversions', val: overview.funnel.checkoutsPaid },
              ].map((m) => (
                <div key={m.label} className="p-3.5 bg-[#F8F9FA] border border-slate-200 rounded-md">
                  <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">{m.val}</div>
                  <div className="text-xs text-slate-500 mt-0.5">{m.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Salesperson Commission Summary + CSV */}
          <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-slate-900">
                Salesperson Attribution &amp; Commission Ledger
              </h2>
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="px-3.5 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium rounded-md inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Commission CSV</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {overview.bySalesperson.map((sp) => (
                <div key={sp.id} className="p-4 border border-slate-200 rounded-md">
                  <div className="text-sm font-semibold text-slate-900">{sp.name}</div>
                  <div className="mt-2 grid grid-cols-3 gap-2 text-xs font-mono tabular-nums">
                    <div>
                      <div className="text-slate-900 font-bold">{sp.calls}</div>
                      <div className="text-[11px] text-slate-500 font-sans">Calls</div>
                    </div>
                    <div>
                      <div className="text-slate-900 font-bold">{sp.paidSales}</div>
                      <div className="text-[11px] text-slate-500 font-sans">Paid</div>
                    </div>
                    <div>
                      <div className="text-slate-900 font-bold">{formatPence(sp.commissionPence)}</div>
                      <div className="text-[11px] text-slate-500 font-sans">Comm.</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Commission Ledger Table + Refund Trigger */}
            {overview.commissions.length === 0 ? (
              <p className="text-xs text-slate-500 pt-2">
                No paid commissions recorded yet. Complete a sandbox checkout from a preview link to test attribution.
              </p>
            ) : (
              <div className="overflow-x-auto pt-2">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="py-2 pr-3">Business</th>
                      <th className="py-2 pr-3">Salesperson</th>
                      <th className="py-2 pr-3">Package</th>
                      <th className="py-2 pr-3 text-right">Commission</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2 text-right">Refund Test</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {overview.commissions.map((c) => (
                      <tr key={c.id}>
                        <td className="py-2.5 pr-3 font-medium text-slate-900">{c.businessName}</td>
                        <td className="py-2.5 pr-3">{c.salespersonName}</td>
                        <td className="py-2.5 pr-3 capitalize">{c.packageId}</td>
                        <td className="py-2.5 pr-3 text-right font-mono tabular-nums">{formatPence(c.amountPence)}</td>
                        <td className="py-2.5 pr-3 capitalize">{c.status.replace('_', ' ')}</td>
                        <td className="py-2.5 text-right">
                          {c.status !== 'reversed' ? (
                            <button
                              type="button"
                              onClick={() => handleRefund(c.checkoutId)}
                              className="px-2.5 py-1 border border-red-300 text-red-700 rounded text-[11px] hover:bg-red-50 cursor-pointer"
                            >
                              Refund &amp; Reverse
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-400">Reversed</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'scripts' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">Opening &amp; Website Close Script</h2>
            <div className="space-y-3 text-sm text-slate-700 leading-relaxed">
              <p>
                <strong>Opening:</strong> “Hi, is that [Name]? It is {activeSalesperson?.name || '[Agent]'} from SiteWorks. We are launching our local-business platform across [Sub-Area / City] and have created a free profile for [Business Name] in the [Category] section. Your profile is currently unclaimed, so I am calling to let you verify the details before launch. We also noticed you did not have a strong company website connected, so rather than pitching an imaginary design, our team built the working preview already. I can WhatsApp your secure claim link now—can you open it while I am on the phone?”
              </p>
              <p>
                <strong>Website Close:</strong> “The first section is your SiteWorks profile. You can keep that basic listing free. Beneath it is the private website we prepared for your business. We can launch it on your own domain for £149 and £59 per month, or £199 and £99 per month with Featured directory placement, call tracking, and missed-call text-back. Which version suits the business better?”
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">Objection Responses</h2>
            <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
              <div>
                <div className="font-semibold text-slate-900">“We get enough work through referrals.”</div>
                <p>Referred customers still search for the business before calling. The website makes the recommendation feel credible and gives them a direct route to contact you.</p>
              </div>
              <div>
                <div className="font-semibold text-slate-900">“I already use Facebook, Instagram or Checkatrade.”</div>
                <p>Keep using them. SiteWorks gives you an online property centred on your own business rather than a profile controlled by another platform.</p>
              </div>
              <div>
                <div className="font-semibold text-slate-900">“It is too expensive.”</div>
                <p>Which part is the concern: the setup payment or the ongoing service? If it is the setup payment, we have a £0-upfront option at £79 per month on a genuine 12-month agreement.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'compliance' && (
        <div className="space-y-6">
          {/* Scraper Adapter Dry-Run */}
          <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900 inline-flex items-center gap-2">
                  <Database className="w-4 h-4 text-[#0F3D91]" />
                  <span>Scraper-to-Database Adapter (Dry-Run Validation)</span>
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Tests normalization, deduplication against canonical records, suppression checks, stripping third-party copy, and exception reporting without guessing.
                </p>
              </div>
              <button
                type="button"
                onClick={handleRunDryRun}
                className="px-4 py-2 bg-[#0F3D91] text-white text-xs font-medium rounded-md cursor-pointer"
              >
                Run Sample Import Dry-Run
              </button>
            </div>

            {dryRunReport && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-md text-xs space-y-2">
                  <div className="font-semibold text-emerald-900 inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Valid &amp; Ready ({dryRunReport.validReady.length})</span>
                  </div>
                  {dryRunReport.validReady.map((r) => (
                    <div key={r.normalizedName} className="text-emerald-950">
                      <div className="font-medium">{r.normalizedName} ({r.postcode})</div>
                      <div className="text-[11px] text-emerald-800">{r.provenanceNote}</div>
                    </div>
                  ))}
                </div>
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-md text-xs space-y-2">
                  <div className="font-semibold text-amber-900 inline-flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4" />
                    <span>Duplicates Blocked ({dryRunReport.duplicatesDetected.length})</span>
                  </div>
                  {dryRunReport.duplicatesDetected.map((d) => (
                    <div key={d.candidateName} className="text-amber-950">
                      <div className="font-medium">{d.candidateName}</div>
                      <div className="text-[11px] text-amber-800">{d.matchReason}</div>
                    </div>
                  ))}
                </div>
                <div className="p-4 bg-red-50 border border-red-200 rounded-md text-xs space-y-2">
                  <div className="font-semibold text-red-900">Exceptions ({dryRunReport.exceptions.length})</div>
                  {dryRunReport.exceptions.map((ex) => (
                    <div key={ex.candidateName} className="text-red-950">
                      <div className="font-medium">{ex.candidateName}</div>
                      <div className="text-[11px] text-red-800">{ex.issue}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Audit Log */}
          {overview && (
            <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-3">
              <h2 className="text-base font-semibold text-slate-900">Security &amp; Compliance Audit Trail</h2>
              {overview.auditLogs.length === 0 ? (
                <p className="text-xs text-slate-500">No audit mutations recorded yet.</p>
              ) : (
                <div className="divide-y divide-slate-100 text-xs">
                  {overview.auditLogs.slice(0, 12).map((log) => (
                    <div key={log.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-mono text-slate-900">{log.action}</span> ·{' '}
                        <span className="text-slate-600">{log.entityType} ({log.entityId})</span>
                      </div>
                      <span className="font-mono text-slate-400">
                        {log.actorRole} · {new Date(log.timestamp).toLocaleString('en-GB')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
