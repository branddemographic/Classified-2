import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  CreditCard,
  FileText,
  FolderPlus,
  Globe,
  Inbox,
  LogOut,
  MessageSquare,
  Settings,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import {
  AgreementRecord,
  BusinessAsset,
  BusinessRecord,
  ContentUpdateRequest,
  InvoiceRecord,
  LeadEnquiry,
  CITIES,
  PACKAGES,
  SiteGenerationConfig,
  SubscriptionRecord,
  TerritorySlug,
  formatPence,
  getTerritoriesForCity,
} from '../shared/types.ts';

interface DashboardPayload {
  business: BusinessRecord;
  siteConfig: SiteGenerationConfig | null;
  subscription: SubscriptionRecord | null;
  invoices: InvoiceRecord[];
  agreements: AgreementRecord[];
  enquiries: LeadEnquiry[];
  contentRequests: ContentUpdateRequest[];
  assets: BusinessAsset[];
  analytics: {
    profileViews: number;
    previewViews: number;
    callClicks: number;
    whatsappClicks: number;
    enquiriesCount: number;
  };
  claimToken: string | null;
}

export function CustomerDashboardPage() {
  const { navigate, ownerToken, setOwnerSession } = useApp();
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'profile' | 'leads' | 'billing' | 'updates'>('overview');

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);

  // Profile editing state
  const [telephone, setTelephone] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [publicEmail, setPublicEmail] = useState('');
  const [liveDomain, setLiveDomain] = useState('');
  const [description, setDescription] = useState('');
  const [serviceAreas, setServiceAreas] = useState<TerritorySlug[]>([]);
  const [profileSaved, setProfileSaved] = useState(false);

  // Content update & asset state
  const [reqTitle, setReqTitle] = useState('');
  const [reqDetails, setReqDetails] = useState('');
  const [assetKind, setAssetKind] = useState<'logo' | 'photo' | 'document'>('photo');
  const [assetName, setAssetName] = useState('');
  const [assetCaption, setAssetCaption] = useState('');
  const [cancelReason, setCancelReason] = useState('');

  const loadDashboard = useCallback(async () => {
    if (!ownerToken) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/dashboard', {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || 'Could not load dashboard');
      setData(body);
      setTelephone(body.business.telephone);
      setWhatsappNumber(body.business.whatsappNumber);
      setPublicEmail(body.business.publicEmail || '');
      setLiveDomain(body.business.liveDomain || '');
      setDescription(body.business.description || '');
      setServiceAreas(body.business.serviceAreas);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard');
    } finally {
      setLoading(false);
    }
  }, [ownerToken]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleOwnerLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    const res = await fetch('/api/auth/owner-login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: loginEmail, password: loginPassword }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      setLoginError(body.error || 'Sign-in failed');
      return;
    }
    setOwnerSession({
      token: body.token,
      businessId: body.businessId,
      ownerName: body.ownerName,
    });
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ownerToken) return;
    setProfileSaved(false);
    const res = await fetch('/api/dashboard/profile', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({
        telephone,
        whatsappNumber,
        publicEmail,
        liveDomain,
        description,
        serviceAreas,
      }),
    });
    if (res.ok) {
      setProfileSaved(true);
      loadDashboard();
    }
  };

  const handleSubmitContentRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ownerToken || !reqTitle.trim() || !reqDetails.trim()) return;
    const res = await fetch('/api/dashboard/content-request', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({ title: reqTitle, details: reqDetails }),
    });
    if (res.ok) {
      setReqTitle('');
      setReqDetails('');
      loadDashboard();
    }
  };

  const handleAddAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ownerToken || !assetName.trim()) return;
    const res = await fetch('/api/dashboard/assets', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({ kind: assetKind, filename: assetName, caption: assetCaption }),
    });
    if (res.ok) {
      setAssetName('');
      setAssetCaption('');
      loadDashboard();
    }
  };

  const handleUpgradeToLeads = async () => {
    if (!ownerToken) return;
    const res = await fetch('/api/dashboard/upgrade', {
      method: 'POST',
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    if (res.ok) loadDashboard();
  };

  const handleCancelSubscription = async () => {
    if (!ownerToken) return;
    const res = await fetch('/api/dashboard/cancel', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({ reason: cancelReason || 'Owner cancellation request' }),
    });
    if (res.ok) {
      setCancelReason('');
      loadDashboard();
    }
  };

  const handleEnquiryStatus = async (enquiryId: string, status: LeadEnquiry['status']) => {
    if (!ownerToken) return;
    await fetch(`/api/dashboard/enquiries/${encodeURIComponent(enquiryId)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({ status }),
    });
    loadDashboard();
  };

  if (!ownerToken) {
    return (
      <div className="max-w-[480px] mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-slate-200 rounded-lg p-7 space-y-5">
          <div>
            <div className="text-xs text-slate-500">SiteWorks Business</div>
            <h1 className="text-2xl font-bold text-slate-900 mt-1">Owner Dashboard Sign In</h1>
            <p className="text-xs text-slate-600 mt-1.5">
              Sign in with the email and password created when claiming your business profile, or open your secure SiteWorks claim link to claim a business first.
            </p>
          </div>

          {loginError && (
            <div className="p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">
              {loginError}
            </div>
          )}

          <form onSubmit={handleOwnerLogin} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Business Email</label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="enquiries@yourbusiness.co.uk"
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Password</label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 bg-[#0F3D91] hover:bg-[#0B2E6E] text-white text-sm font-medium rounded-md cursor-pointer"
            >
              Sign In to Business Dashboard
            </button>
          </form>

          <div className="pt-4 border-t border-slate-200 text-xs text-slate-600 flex items-center justify-between">
            <span>Haven’t claimed your profile?</span>
            <button
              type="button"
              onClick={() => navigate('/claim/sw-harrow-plumber-01')}
              className="font-medium text-[#0F3D91] hover:underline cursor-pointer"
            >
              Try Harrow Claim Flow
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (loading && !data) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12">
        <div className="h-72 bg-white border border-slate-200 rounded-lg animate-pulse" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-[700px] mx-auto px-4 sm:px-6 py-16 text-center">
        <p className="text-sm text-red-700">{error || 'Unable to load business workspace.'}</p>
      </div>
    );
  }

  const { business, siteConfig, subscription, invoices, agreements, enquiries, contentRequests, assets, analytics, claimToken } = data;

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-8">
      {/* Top Workspace Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 mb-6">
        <div>
          <div className="text-xs text-slate-500">
            SiteWorks Business · Tenant ID <span className="font-mono">{business.id}</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mt-0.5">{business.name}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {business.websiteStatus === 'live' ? (
            <button
              type="button"
              onClick={() => navigate(`/site/${business.slug}`)}
              className="px-3.5 py-2 bg-[#0F3D91] text-white text-xs font-medium rounded-md inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Open Live Website</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          ) : claimToken ? (
            <button
              type="button"
              onClick={() => navigate(`/preview/${claimToken}`)}
              className="px-3.5 py-2 bg-[#0F3D91] text-white text-xs font-medium rounded-md inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Inspect &amp; Activate Website Preview</span>
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => setOwnerSession(null)}
            className="px-3.5 py-2 border border-slate-300 bg-white text-slate-700 text-xs font-medium rounded-md inline-flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Workspace Grid: Sidebar + Viewport */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="lg:col-span-3 space-y-1">
          {[
            { id: 'overview', label: 'Overview & Analytics', icon: Globe },
            { id: 'profile', label: 'Profile & Service Areas', icon: Settings },
            { id: 'leads', label: `Leads & Enquiries (${enquiries.length})`, icon: Inbox },
            { id: 'billing', label: 'Billing & Agreements', icon: CreditCard },
            { id: 'updates', label: 'Content Updates & Assets', icon: FolderPlus },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`w-full px-3.5 py-2.5 rounded-md text-left text-sm font-medium flex items-center gap-2.5 cursor-pointer transition-colors ${
                  active ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </aside>

        <main className="lg:col-span-9 space-y-6">
          {activeTab === 'overview' && (
            <>
              {/* Status Summary Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white border border-slate-200 rounded-lg p-4">
                  <div className="text-xs text-slate-500">Directory Profile Status</div>
                  <div className="mt-1 text-base font-bold text-slate-900 capitalize inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                    <span>{business.status}</span>
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-lg p-4">
                  <div className="text-xs text-slate-500">Website Status</div>
                  <div className="mt-1 text-base font-bold text-slate-900">
                    {business.websiteStatus === 'live'
                      ? 'Live & Published'
                      : business.websiteStatus === 'preview_ready'
                        ? 'Private Preview Ready'
                        : 'Suspended / Inactive'}
                  </div>
                  {business.liveDomain && (
                    <div className="mt-0.5 text-xs font-mono text-[#0F3D91] truncate">{business.liveDomain}</div>
                  )}
                </div>
                <div className="bg-white border border-slate-200 rounded-lg p-4">
                  <div className="text-xs text-slate-500">Active Plan</div>
                  <div className="mt-1 text-base font-bold text-slate-900 capitalize">
                    {subscription ? PACKAGES[subscription.packageId].name : 'Free Directory Profile'}
                  </div>
                  {subscription && (
                    <div className="mt-0.5 text-xs font-mono tabular-nums text-slate-600">
                      {formatPence(subscription.monthlyFeePence)}/mo + VAT · Status: {subscription.status}
                    </div>
                  )}
                </div>
              </div>

              {/* Recorded Event Analytics */}
              <div className="bg-white border border-slate-200 rounded-lg p-6">
                <h2 className="text-base font-semibold text-slate-900 mb-4">
                  Recorded Activity (Live Event Counters)
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                  {[
                    { label: 'Profile Views', val: analytics.profileViews },
                    { label: 'Preview Views', val: analytics.previewViews },
                    { label: 'Call Clicks', val: analytics.callClicks },
                    { label: 'WhatsApp Clicks', val: analytics.whatsappClicks },
                    { label: 'Enquiries', val: analytics.enquiriesCount },
                  ].map((stat) => (
                    <div key={stat.label} className="p-3 bg-[#F8F9FA] border border-slate-200 rounded-md">
                      <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">{stat.val}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{stat.label}</div>
                    </div>
                  ))}
                </div>
              </div>

              {siteConfig && (
                <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      Website Build Configuration ({siteConfig.versionId})
                    </div>
                    <div className="text-xs text-slate-600 mt-1">
                      Archetype: {siteConfig.archetype} · Animation: {siteConfig.animationPersonality}
                    </div>
                  </div>
                  {claimToken && (
                    <button
                      type="button"
                      onClick={() => navigate(`/preview/${claimToken}`)}
                      className="px-4 py-2 border border-slate-300 text-xs font-medium rounded-md text-slate-800 hover:bg-slate-50 cursor-pointer"
                    >
                      {business.websiteStatus === 'live' ? 'Open Editor Preview' : 'Preview & Activate'}
                    </button>
                  )}
                </div>
              )}
            </>
          )}

          {activeTab === 'profile' && (
            <form onSubmit={handleSaveProfile} className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900">Business Profile &amp; Domain Settings</h2>
                {profileSaved && <span className="text-xs text-emerald-700 font-medium">Changes saved</span>}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Telephone</label>
                  <input
                    type="text"
                    value={telephone}
                    onChange={(e) => setTelephone(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">WhatsApp Number</label>
                  <input
                    type="text"
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Public Contact Email</label>
                  <input
                    type="email"
                    value={publicEmail}
                    onChange={(e) => setPublicEmail(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Custom Domain Connection</label>
                  <input
                    type="text"
                    value={liveDomain}
                    onChange={(e) => setLiveDomain(e.target.value)}
                    placeholder="https://yourcompany.co.uk"
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Business Description</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-2">Service Areas Covered</label>
                <div className="space-y-3">
                  {CITIES.map((city) => (
                    <div key={city.slug} className="border border-slate-200 rounded-md p-2.5 bg-slate-50/50">
                      <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                        {city.name}
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                        {getTerritoriesForCity(city.slug).map((t) => {
                          const checked = serviceAreas.includes(t.slug);
                          return (
                            <label
                              key={t.slug}
                              className={`px-2 py-1 rounded border text-xs cursor-pointer truncate ${
                                checked ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-300'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  setServiceAreas((prev) =>
                                    prev.includes(t.slug)
                                      ? prev.length > 1 ? prev.filter((x) => x !== t.slug) : prev
                                      : [...prev, t.slug]
                                  )
                                }
                                className="sr-only"
                              />
                              {t.name}
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <button
                type="submit"
                className="px-5 py-2 bg-[#0F3D91] text-white text-xs font-medium rounded-md cursor-pointer"
              >
                Save Verified Profile Changes
              </button>
            </form>
          )}

          {activeTab === 'leads' && (
            <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Lead &amp; Enquiry Inbox</h2>
                  <p className="text-xs text-slate-500">
                    {business.packageTier === 'leads'
                      ? 'SiteWorks Leads active: call tracking & missed-call text-back enabled.'
                      : 'Directory and website contact-form enquiries appear here.'}
                  </p>
                </div>
                {business.packageTier === 'sites' && (
                  <button
                    type="button"
                    onClick={handleUpgradeToLeads}
                    className="px-3.5 py-1.5 bg-slate-900 text-white text-xs font-medium rounded-md inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Upgrade to Leads (£99/mo)</span>
                  </button>
                )}
              </div>

              {enquiries.length === 0 ? (
                <div className="p-8 bg-[#F8F9FA] border border-slate-200 rounded-md text-center text-sm text-slate-600">
                  No homeowner enquiries recorded yet. Enquiries submitted on your public profile or website appear here immediately.
                </div>
              ) : (
                <div className="divide-y divide-slate-200 border border-slate-200 rounded-md">
                  {enquiries.map((enq) => (
                    <div key={enq.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold text-slate-900">
                          {enq.customerName} · <span className="font-mono text-xs">{enq.customerPhone}</span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1">{enq.message}</p>
                        <div className="text-[11px] text-slate-400 mt-1">
                          Source: {enq.source} · {enq.postcode || 'No postcode'} · {new Date(enq.createdAt).toLocaleString('en-GB')}
                        </div>
                      </div>
                      <select
                        value={enq.status}
                        onChange={(e) => handleEnquiryStatus(enq.id, e.target.value as LeadEnquiry['status'])}
                        className="px-2.5 py-1.5 border border-slate-300 rounded text-xs bg-white capitalize"
                      >
                        <option value="new">New</option>
                        <option value="contacted">Contacted</option>
                        <option value="quoted">Quoted</option>
                        <option value="closed">Closed</option>
                      </select>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'billing' && (
            <div className="space-y-6">
              {/* Subscription & Upgrade */}
              <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                <h2 className="text-base font-semibold text-slate-900">Subscription Management</h2>
                {subscription ? (
                  <div className="space-y-4">
                    <div className="p-4 bg-[#F8F9FA] border border-slate-200 rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <div className="text-sm font-semibold text-slate-900">
                          {PACKAGES[subscription.packageId].name}
                        </div>
                        <div className="text-xs text-slate-600 mt-0.5 font-mono tabular-nums">
                          {formatPence(subscription.monthlyFeePence)}/month + VAT · Status: {subscription.status} · Next bill:{' '}
                          {new Date(subscription.nextBillingAt).toLocaleDateString('en-GB')}
                        </div>
                      </div>
                      {subscription.status === 'active' && subscription.packageId !== 'leads' && (
                        <button
                          type="button"
                          onClick={handleUpgradeToLeads}
                          className="px-4 py-2 bg-[#0F3D91] text-white text-xs font-medium rounded-md cursor-pointer"
                        >
                          Upgrade to SiteWorks Leads
                        </button>
                      )}
                    </div>

                    {subscription.status === 'active' && (
                      <div className="pt-3 border-t border-slate-200 flex flex-col sm:flex-row gap-3">
                        <input
                          type="text"
                          value={cancelReason}
                          onChange={(e) => setCancelReason(e.target.value)}
                          placeholder="Reason for cancellation (optional)"
                          className="flex-1 px-3 py-2 border border-slate-300 rounded-md text-xs"
                        />
                        <button
                          type="button"
                          onClick={handleCancelSubscription}
                          className="px-4 py-2 border border-red-300 text-red-700 hover:bg-red-50 text-xs font-medium rounded-md cursor-pointer"
                        >
                          Request Cancellation
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-slate-600">
                    You are currently on the Free Directory Profile. Inspect your website preview to activate SiteWorks Sites or Leads.
                  </p>
                )}
              </div>

              {/* Signed Agreements */}
              <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-3">
                <h2 className="text-base font-semibold text-slate-900">Signed Electronic Agreements</h2>
                {agreements.length === 0 ? (
                  <p className="text-xs text-slate-500">No paid service agreements signed yet.</p>
                ) : (
                  agreements.map((agr) => (
                    <div key={agr.id} className="p-3.5 border border-slate-200 rounded-md text-xs space-y-1">
                      <div className="flex items-center justify-between font-semibold text-slate-900">
                        <span className="inline-flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5 text-[#0F3D91]" />
                          <span>Agreement {agr.version} — {agr.signatoryName}</span>
                        </span>
                        <span className="font-mono text-slate-500">{new Date(agr.acceptedAt).toLocaleString('en-GB')}</span>
                      </div>
                      <p className="text-slate-600">{agr.termsSummary}</p>
                    </div>
                  ))
                )}
              </div>

              {/* Invoices & Receipts */}
              <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-3">
                <h2 className="text-base font-semibold text-slate-900">Invoices &amp; Receipts</h2>
                {invoices.length === 0 ? (
                  <p className="text-xs text-slate-500">No invoices issued yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-200 text-slate-500">
                        <tr>
                          <th className="py-2 pr-4">Receipt</th>
                          <th className="py-2 pr-4">Description</th>
                          <th className="py-2 pr-4 text-right">Total (incl. VAT)</th>
                          <th className="py-2">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {invoices.map((inv) => (
                          <tr key={inv.id}>
                            <td className="py-2.5 pr-4 font-mono">{inv.receiptNumber}</td>
                            <td className="py-2.5 pr-4">{inv.description}</td>
                            <td className="py-2.5 pr-4 text-right font-mono tabular-nums">{formatPence(inv.totalPence)}</td>
                            <td className="py-2.5 capitalize">{inv.status}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'updates' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                <h2 className="text-base font-semibold text-slate-900">Request Website Content Update</h2>
                <p className="text-xs text-slate-600">Two routine updates per month are included on Sites; priority updates on Leads.</p>
                <form onSubmit={handleSubmitContentRequest} className="space-y-3">
                  <input
                    type="text"
                    required
                    value={reqTitle}
                    onChange={(e) => setReqTitle(e.target.value)}
                    placeholder="e.g. Add Gas Safe number to header"
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-xs"
                  />
                  <textarea
                    rows={3}
                    required
                    value={reqDetails}
                    onChange={(e) => setReqDetails(e.target.value)}
                    placeholder="Specify exact text or service changes..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-xs"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#0F3D91] text-white text-xs font-medium rounded-md cursor-pointer"
                  >
                    Submit Update Request
                  </button>
                </form>
                <div className="pt-3 border-t border-slate-200 space-y-2">
                  {contentRequests.map((r) => (
                    <div key={r.id} className="text-xs p-2.5 bg-[#F8F9FA] border border-slate-200 rounded">
                      <div className="font-medium text-slate-900">{r.title}</div>
                      <div className="text-slate-500 mt-0.5 capitalize">{r.status} · {new Date(r.createdAt).toLocaleDateString('en-GB')}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                <h2 className="text-base font-semibold text-slate-900">Upload Logo, Photos &amp; Certificates</h2>
                <form onSubmit={handleAddAsset} className="space-y-3">
                  <select
                    value={assetKind}
                    onChange={(e) => setAssetKind(e.target.value as 'logo' | 'photo' | 'document')}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-xs bg-white"
                  >
                    <option value="photo">Completed Work Photograph</option>
                    <option value="logo">Company Logo</option>
                    <option value="document">Insurance / Trade Certificate</option>
                  </select>
                  <input
                    type="text"
                    required
                    value={assetName}
                    onChange={(e) => setAssetName(e.target.value)}
                    placeholder="Filename (e.g. harrow-boiler-install.jpg)"
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-xs"
                  />
                  <input
                    type="text"
                    value={assetCaption}
                    onChange={(e) => setAssetCaption(e.target.value)}
                    placeholder="Caption or note"
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-xs"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-slate-900 text-white text-xs font-medium rounded-md cursor-pointer"
                  >
                    Register Asset
                  </button>
                </form>
                <div className="pt-3 border-t border-slate-200 space-y-2">
                  {assets.map((a) => (
                    <div key={a.id} className="text-xs p-2.5 bg-[#F8F9FA] border border-slate-200 rounded flex justify-between">
                      <span className="font-medium text-slate-900">{a.filename}</span>
                      <span className="text-slate-500 capitalize">{a.kind}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
