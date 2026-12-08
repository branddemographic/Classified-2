import React, { useEffect, useState } from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2, Lock, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { BusinessRecord, CITIES, TerritorySlug, getTerritoriesForCity } from '../shared/types.ts';

interface ClaimApiResponse {
  claim: {
    token: string;
    status: 'pending' | 'opened' | 'completed' | 'expired' | 'disputed';
    expiresAt: string;
    createdAt: string;
  };
  business: BusinessRecord & { assignedSalespersonName?: string };
  hasPreview: boolean;
  previewReservationExpiresAt: string | null;
}

export function ClaimPage({ token }: { token: string }) {
  const { navigate, setOwnerSession } = useApp();
  const [loading, setLoading] = useState(true);
  const [errorState, setErrorState] = useState<{ code: string; message: string; businessName?: string } | null>(null);
  const [data, setData] = useState<ClaimApiResponse | null>(null);

  // Verification & Edit form
  const [ownerName, setOwnerName] = useState('');
  const [verificationMethod, setVerificationMethod] = useState<'telephone' | 'email'>('telephone');
  const [verifiedContact, setVerifiedContact] = useState('');
  const [authorityConfirmed, setAuthorityConfirmed] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);

  const [telephone, setTelephone] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [publicEmail, setPublicEmail] = useState('');
  const [line1, setLine1] = useState('');
  const [postcode, setPostcode] = useState('');
  const [serviceAreas, setServiceAreas] = useState<TerritorySlug[]>([]);
  const [description, setDescription] = useState('');
  const [dashboardPassword, setDashboardPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [disputeMode, setDisputeMode] = useState(false);
  const [disputeReason, setDisputeReason] = useState('');
  const [disputeLoggedId, setDisputeLoggedId] = useState<string | null>(null);
  const [claimedSuccess, setClaimedSuccess] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorState(null);
    fetch(`/api/claim/${encodeURIComponent(token)}`)
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw { code: body.errorCode || 'ERROR', message: body.error || 'Invalid claim link', businessName: body.businessName };
        }
        return body as ClaimApiResponse;
      })
      .then((d) => {
        if (!active) return;
        setData(d);
        setTelephone(d.business.telephone);
        setWhatsappNumber(d.business.whatsappNumber);
        setPublicEmail(d.business.publicEmail || '');
        setLine1(d.business.operatingAddress.line1);
        setPostcode(d.business.operatingAddress.postcode);
        setServiceAreas(d.business.serviceAreas);
        setDescription(d.business.description || '');
        setVerifiedContact(d.business.telephone);
        if (d.business.status !== 'unclaimed' && d.claim.status === 'completed') {
          setDisputeMode(true);
        }
      })
      .catch((err) => {
        if (!active) return;
        setErrorState({
          code: err?.code || 'ERROR',
          message: err?.message || 'Unable to load claim link.',
          businessName: err?.businessName,
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  const toggleServiceArea = (slug: TerritorySlug) => {
    setServiceAreas((prev) =>
      prev.includes(slug) ? (prev.length > 1 ? prev.filter((s) => s !== slug) : prev) : [...prev, slug]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data) return;
    setSubmitError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/claim/${encodeURIComponent(token)}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ownerName,
          verificationMethod,
          verifiedContact,
          authorityConfirmed,
          termsAccepted,
          dashboardEmail: publicEmail,
          dashboardPassword,
          disputeReason,
          edits: {
            telephone,
            whatsappNumber,
            publicEmail,
            line1,
            postcode,
            serviceAreas,
            description,
          },
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.status === 409 && body.errorCode === 'ALREADY_CLAIMED') {
        setDisputeLoggedId(body.disputeId);
        return;
      }
      if (!res.ok) {
        throw new Error(body.error || 'Verification failed');
      }
      if (body.ownerToken) {
        setOwnerSession({
          token: body.ownerToken,
          businessId: body.business.id,
          ownerName: ownerName.trim(),
        });
      }
      setClaimedSuccess(true);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to complete verification');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-[780px] mx-auto px-4 sm:px-6 py-12">
        <div className="h-64 bg-white border border-slate-200 rounded-lg animate-pulse" />
      </div>
    );
  }

  if (errorState) {
    return (
      <div className="max-w-[680px] mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-slate-200 rounded-lg p-8">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h1 className="text-xl font-bold text-slate-900">
                {errorState.code === 'EXPIRED' ? 'Claim Link Expired' : 'Invalid Claim Link'}
              </h1>
              <p className="mt-2 text-sm text-slate-600">{errorState.message}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/london/harrow')}
                  className="px-4 py-2 bg-[#0F3D91] text-white text-xs font-medium rounded-md cursor-pointer"
                >
                  Browse Directory
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/contact')}
                  className="px-4 py-2 border border-slate-300 text-slate-800 text-xs font-medium rounded-md cursor-pointer"
                >
                  Request New Link
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!data) return null;

  if (disputeLoggedId) {
    return (
      <div className="max-w-[680px] mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-amber-300 rounded-lg p-8">
          <h1 className="text-xl font-bold text-slate-900">Disputed Ownership Logged</h1>
          <p className="mt-2 text-sm text-slate-700">
            {data.business.name} has already been claimed. Your dispute ticket (<span className="font-mono">{disputeLoggedId}</span>) has been recorded for manual verification by our support team.
          </p>
          <button
            type="button"
            onClick={() => navigate(`/business/${data.business.slug}`)}
            className="mt-6 px-4 py-2 bg-slate-900 text-white text-xs font-medium rounded-md cursor-pointer"
          >
            Return to Public Profile
          </button>
        </div>
      </div>
    );
  }

  if (claimedSuccess) {
    return (
      <div className="max-w-[720px] mx-auto px-4 sm:px-6 py-14">
        <div className="bg-white border border-slate-200 rounded-lg p-8 space-y-5">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                Profile Claimed: {data.business.name}
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Your directory profile is now claimed and updated. No fees have been charged for claiming your basic listing.
              </p>
            </div>
          </div>

          {data.hasPreview && (
            <div className="p-5 bg-[#F8F9FA] border border-slate-200 rounded-lg">
              <div className="text-sm font-semibold text-slate-900">
                Your private website preview is ready to inspect
              </div>
              <p className="mt-1 text-xs text-slate-600">
                View the finished mobile-ready website we prepared for {data.business.name}. Nothing is published until you review the agreement and activate a plan.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => navigate(`/preview/${data.claim.token}`)}
                  className="px-5 py-2.5 bg-[#0F3D91] hover:bg-[#0B2E6E] text-white text-sm font-medium rounded-md inline-flex items-center gap-2 cursor-pointer"
                >
                  <span>Inspect Prepared Website Preview</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/dashboard')}
                  className="px-5 py-2.5 bg-white border border-slate-300 text-slate-800 text-sm font-medium rounded-md cursor-pointer"
                >
                  Open Customer Dashboard
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[840px] mx-auto px-4 sm:px-6 py-10">
      <div className="mb-6">
        <div className="flex items-center gap-2 text-xs text-slate-500 mb-2">
          <Lock className="w-3.5 h-3.5" />
          <span>Secure SiteWorks Claim Link · Expires {new Date(data.claim.expiresAt).toLocaleDateString('en-GB')}</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          Claim &amp; Verify {data.business.name}
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          {data.business.assignedSalespersonName
            ? `Prepared with ${data.business.assignedSalespersonName} from SiteWorks. `
            : ''}
          Verify your business details free of charge, then inspect the private website preview prepared for your company.
        </p>
      </div>

      {disputeMode && (
        <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-950">
          <div className="font-semibold">This profile is already claimed</div>
          <p className="mt-1 text-xs">
            If you are the rightful owner and believe this was claimed in error, submitting this form will raise a formal ownership dispute ticket for review.
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8 space-y-6">
        {submitError && (
          <div className="p-3 bg-red-50 border border-red-200 rounded text-xs text-red-700">
            {submitError}
          </div>
        )}

        {/* Section 1: Identity & Verification */}
        <div className="space-y-4">
          <h2 className="text-base font-semibold text-slate-900 border-b border-slate-200 pb-2">
            01. Owner Authority &amp; Contact Verification
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Full Name of Owner / Director</label>
              <input
                type="text"
                required
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="e.g. David Henderson"
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Verification Channel</label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setVerificationMethod('telephone');
                    setVerifiedContact(telephone);
                  }}
                  className={`flex-1 py-2 text-xs font-medium rounded-md border cursor-pointer ${
                    verificationMethod === 'telephone'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  Business Phone
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setVerificationMethod('email');
                    setVerifiedContact(publicEmail);
                  }}
                  className={`flex-1 py-2 text-xs font-medium rounded-md border cursor-pointer ${
                    verificationMethod === 'email'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  Business Email
                </button>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {verificationMethod === 'telephone' ? 'Confirm Business Telephone Number' : 'Confirm Business Email Address'}
            </label>
            <input
              type={verificationMethod === 'email' ? 'email' : 'text'}
              required
              value={verifiedContact}
              onChange={(e) => setVerifiedContact(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm font-mono"
            />
          </div>

          {disputeMode && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Reason for Ownership Dispute</label>
              <textarea
                rows={2}
                required
                value={disputeReason}
                onChange={(e) => setDisputeReason(e.target.value)}
                placeholder="Provide Companies House details or evidence of ownership..."
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
              />
            </div>
          )}
        </div>

        {/* Section 2: Review & Edit Profile Details */}
        <div className="space-y-4">
          <h2 className="text-base font-semibold text-slate-900 border-b border-slate-200 pb-2">
            02. Review Operating Details &amp; Service Areas
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Public Telephone</label>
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
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Public Business Email</label>
              <input
                type="email"
                value={publicEmail}
                onChange={(e) => setPublicEmail(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Operating Street Address</label>
              <input
                type="text"
                value={line1}
                onChange={(e) => setLine1(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Postcode</label>
              <input
                type="text"
                value={postcode}
                onChange={(e) => setPostcode(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm font-mono uppercase"
              />
            </div>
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
                          className={`px-2 py-1 rounded border text-xs flex items-center gap-1.5 cursor-pointer ${
                            checked ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-300'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleServiceArea(t.slug)}
                            className="sr-only"
                          />
                          <span className="truncate">{t.name}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Business Summary (Optional)</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Factual overview of your trade services and qualifications..."
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Create Dashboard Password (Optional — allows returning sign-in via {publicEmail || 'your email'})
            </label>
            <input
              type="password"
              value={dashboardPassword}
              onChange={(e) => setDashboardPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
            />
          </div>
        </div>

        {/* Section 3: Confirmations */}
        <div className="space-y-3 pt-2 border-t border-slate-200">
          <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={authorityConfirmed}
              onChange={(e) => setAuthorityConfirmed(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              I confirm that I am an owner, director, or authorised representative of {data.business.name}.
            </span>
          </label>
          <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={termsAccepted}
              onChange={(e) => setTermsAccepted(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              I accept the free SiteWorks Local Profile Terms. Claiming this listing does not obligate me to purchase a paid website plan.
            </span>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <span className="text-xs text-slate-500 inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-slate-400" />
            <span>Audit trail records all verified edits</span>
          </span>
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 bg-[#0F3D91] hover:bg-[#0B2E6E] text-white text-sm font-medium rounded-md cursor-pointer disabled:opacity-60"
          >
            {submitting ? 'Verifying...' : disputeMode ? 'Submit Ownership Dispute' : 'Verify & Claim Profile'}
          </button>
        </div>
      </form>
    </div>
  );
}
