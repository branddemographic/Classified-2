import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  Sliders,
  X,
} from 'lucide-react';
import { ModularWebsiteView } from '../components/ModularWebsiteView.tsx';
import { useApp } from '../context/AppContext.tsx';
import {
  ARCHETYPES,
  COLOUR_SYSTEMS,
  TYPOGRAPHY_PAIRINGS,
} from '../shared/siteGenerator.ts';
import {
  BusinessRecord,
  PACKAGES,
  PackagePricing,
  PaidPackageId,
  SiteGenerationConfig,
  formatPence,
} from '../shared/types.ts';

interface PreviewApiData {
  business: BusinessRecord;
  siteConfig: SiteGenerationConfig;
  packages: PackagePricing[];
  claimStatus: string | null;
  claimToken: string | null;
  salespersonId: string;
  previewViews: number;
}

export function PreviewAndCheckoutPage({
  token,
  liveSlug,
}: {
  token?: string;
  liveSlug?: string;
}) {
  const { navigate, ownerToken, staffToken, setOwnerSession } = useApp();
  const [data, setData] = useState<PreviewApiData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Design customizer drawer
  const [showCustomizer, setShowCustomizer] = useState(false);
  const [customNotice, setCustomNotice] = useState<string | null>(null);

  // Checkout modal
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [selectedPackage, setSelectedPackage] = useState<PaidPackageId>('sites');
  const [checkoutSessionId, setCheckoutSessionId] = useState<string | null>(null);
  const [signatoryName, setSignatoryName] = useState('');
  const [authorityConfirmed, setAuthorityConfirmed] = useState(false);
  const [sandboxOutcome, setSandboxOutcome] = useState<'succeed' | 'fail' | 'abandon'>('succeed');
  const [processingPayment, setProcessingPayment] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [checkoutResult, setCheckoutResult] = useState<{
    status: 'paid' | 'failed' | 'abandoned';
    receiptNumber?: string;
    totalPence?: number;
    failureReason?: string;
    webhookVerified?: boolean;
  } | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    const authToken = ownerToken || staffToken;
    const headers: Record<string, string> = authToken
      ? { Authorization: `Bearer ${authToken}` }
      : {};

    const url = liveSlug
      ? `/api/site/${encodeURIComponent(liveSlug)}`
      : `/api/preview/${encodeURIComponent(token || '')}`;

    fetch(url, { headers })
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(body.error || 'Preview unavailable');
        return body;
      })
      .then((d) => {
        if (!active) return;
        setData(d);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load preview');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token, liveSlug, ownerToken, staffToken]);

  const handleUpdateConfig = async (patch: Partial<SiteGenerationConfig>) => {
    if (!data || !token) return;
    setCustomNotice(null);
    const authToken = ownerToken || staffToken;
    const res = await fetch(`/api/preview/${encodeURIComponent(token)}/configure`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      },
      body: JSON.stringify(patch),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      setCustomNotice(body.error || 'Could not update configuration');
      return;
    }
    setData({ ...data, siteConfig: body.siteConfig });
    setCustomNotice(`Saved ${body.siteConfig.versionId}`);
  };

  const openCheckoutForPackage = async (pkgId: PaidPackageId) => {
    if (!data) return;
    setSelectedPackage(pkgId);
    setCheckoutError(null);
    setCheckoutResult(null);
    setCheckoutOpen(true);

    const res = await fetch('/api/checkout/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        businessId: data.business.id,
        claimToken: data.claimToken,
        packageId: pkgId,
      }),
    });
    const body = await res.json().catch(() => ({}));
    if (res.ok && body.session) {
      setCheckoutSessionId(body.session.id);
    } else {
      setCheckoutError(body.error || 'Could not start checkout session.');
    }
  };

  const handleCompleteCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutSessionId) return;
    setCheckoutError(null);
    setProcessingPayment(true);
    try {
      const res = await fetch(`/api/checkout/${encodeURIComponent(checkoutSessionId)}/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          outcome: sandboxOutcome,
          signatoryName,
          authorityConfirmed,
          cardLast4: sandboxOutcome === 'fail' ? '0002' : '4242',
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok && sandboxOutcome === 'succeed') {
        throw new Error(body.error || 'Checkout error');
      }
      if (body.ownerToken && data) {
        setOwnerSession({
          token: body.ownerToken,
          businessId: data.business.id,
          ownerName: signatoryName.trim() || data.business.name,
        });
      }
      setCheckoutResult({
        status: body.checkout?.status || sandboxOutcome,
        receiptNumber: body.invoice?.receiptNumber,
        totalPence: body.invoice?.totalPence,
        failureReason: body.checkout?.failureReason,
        webhookVerified: body.webhookSignatureVerified,
      });
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : 'Unable to complete payment');
    } finally {
      setProcessingPayment(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12">
        <div className="h-96 bg-white border border-slate-200 rounded-lg animate-pulse" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-[720px] mx-auto px-4 sm:px-6 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Website Preview Unavailable</h1>
        <p className="mt-2 text-sm text-slate-600">{error || 'This preview could not be loaded.'}</p>
        <button
          type="button"
          onClick={() => navigate('/locations')}
          className="mt-5 px-4 py-2 bg-[#0F3D91] text-white text-xs font-medium rounded-md cursor-pointer"
        >
          Browse Locations
        </button>
      </div>
    );
  }

  // Live published customer site view (/site/:slug)
  if (liveSlug) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6">
        <ModularWebsiteView business={data.business} siteConfig={data.siteConfig} isPreview={false} />
      </div>
    );
  }

  const pkg = PACKAGES[selectedPackage];
  const subtotalPence = pkg.setupFeePence + pkg.monthlyFeePence;
  const vatPence = Math.round(subtotalPence * 0.2);
  const totalDueNowPence = subtotalPence + vatPence;

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Preview Commercial Control Strip */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
            <span className="font-medium text-amber-800">Private Preview</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 font-mono tabular-nums">
              <Clock className="w-3.5 h-3.5" />
              <span>Reserved until {new Date(data.siteConfig.reservationExpiresAt).toLocaleDateString('en-GB')}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">Recorded preview views: {data.previewViews}</span>
          </div>
          <h1 className="mt-1 text-xl font-bold text-slate-900">
            Prepared Website for {data.business.name}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowCustomizer((v) => !v)}
            className="px-3.5 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-medium rounded-md inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>{showCustomizer ? 'Hide Layout Controls' : 'Adjust Layout & Palette'}</span>
          </button>
          <button
            type="button"
            onClick={() => openCheckoutForPackage('sites')}
            className="px-4 py-2 bg-[#0F3D91] hover:bg-[#0B2E6E] text-white text-xs font-medium rounded-md cursor-pointer"
          >
            Activate SiteWorks Sites (£149 + £59/mo)
          </button>
          <button
            type="button"
            onClick={() => openCheckoutForPackage('leads')}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium rounded-md cursor-pointer"
          >
            Activate SiteWorks Leads (£199 + £99/mo)
          </button>
        </div>
      </div>

      {/* Modular Design Controls Drawer */}
      {showCustomizer && (
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm font-semibold text-slate-900">
              Modular Site Generator Controls (Reproducible Configuration)
            </div>
            {customNotice && (
              <span className="text-xs font-mono text-[#0F3D91]">{customNotice}</span>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Page Archetype (12)</label>
              <select
                value={data.siteConfig.archetype}
                onChange={(e) => handleUpdateConfig({ archetype: e.target.value as SiteGenerationConfig['archetype'] })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-xs bg-white"
              >
                {ARCHETYPES.map((a) => (
                  <option key={a.id} value={a.id}>{a.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Colour System (12)</label>
              <select
                value={data.siteConfig.colourSystem}
                onChange={(e) => handleUpdateConfig({ colourSystem: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-xs bg-white"
              >
                {COLOUR_SYSTEMS.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Typography Pairing (10)</label>
              <select
                value={data.siteConfig.typographyPairing}
                onChange={(e) => handleUpdateConfig({ typographyPairing: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-xs bg-white"
              >
                {TYPOGRAPHY_PAIRINGS.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Animation Profile (4)</label>
              <select
                value={data.siteConfig.animationPersonality}
                onChange={(e) => handleUpdateConfig({ animationPersonality: e.target.value as SiteGenerationConfig['animationPersonality'] })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-xs bg-white capitalize"
              >
                {['restrained', 'polished', 'dynamic', 'cinematic'].map((anim) => (
                  <option key={anim} value={anim}>{anim}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Rendered Private Website Preview */}
      <ModularWebsiteView business={data.business} siteConfig={data.siteConfig} isPreview />

      {/* Package Comparison Strip Below Preview */}
      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Ready to Launch {data.business.name}?</h2>
            <p className="text-sm text-slate-600 mt-1">
              Select a package to review the service agreement and launch your website on your own domain. Prices exclude VAT.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openCheckoutForPackage('fallback_sites')}
            className="text-xs font-medium text-[#0F3D91] hover:underline cursor-pointer"
          >
            Prefer £0 setup? View 12-month £79/mo option
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {(['sites', 'leads'] as const).map((pid) => {
            const p = PACKAGES[pid];
            return (
              <div key={pid} className="p-5 border border-slate-200 rounded-lg flex flex-col justify-between">
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-lg font-bold text-slate-900">{p.name}</h3>
                    <span className="font-mono tabular-nums text-sm font-semibold text-slate-900">
                      {formatPence(p.setupFeePence)} setup + {formatPence(p.monthlyFeePence)}/mo
                    </span>
                  </div>
                  <ul className="mt-4 space-y-2 text-xs text-slate-700">
                    {p.includes.map((inc) => (
                      <li key={inc} className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-[#0F3D91] shrink-0 mt-0.5" />
                        <span>{inc}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => openCheckoutForPackage(pid)}
                  className="mt-5 w-full py-2.5 bg-[#0F3D91] hover:bg-[#0B2E6E] text-white text-xs font-medium rounded-md cursor-pointer"
                >
                  Choose {p.name}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Checkout & Electronic Agreement Modal */}
      {checkoutOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-lg max-w-xl w-full p-6 sm:p-7 space-y-5 my-8">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <div className="text-xs text-slate-500">SiteWorks Commercial Activation</div>
                <h2 className="text-xl font-bold text-slate-900">{pkg.name}</h2>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutOpen(false)}
                aria-label="Close checkout"
                className="p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {checkoutResult ? (
              <div className="space-y-4">
                {checkoutResult.status === 'paid' ? (
                  <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-lg space-y-2">
                    <div className="flex items-center gap-2 text-emerald-900 font-bold text-base">
                      <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                      <span>Payment Cleared &amp; Website Activated</span>
                    </div>
                    <p className="text-xs text-emerald-900">
                      Receipt <span className="font-mono">{checkoutResult.receiptNumber}</span> · Total paid{' '}
                      <span className="font-mono tabular-nums">{formatPence(checkoutResult.totalPence || 0)}</span> (incl. VAT).
                      Salesperson commission and signed agreement have been recorded.
                    </p>
                    <div className="pt-3 flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setCheckoutOpen(false);
                          navigate('/dashboard');
                        }}
                        className="px-4 py-2 bg-[#0F3D91] text-white text-xs font-medium rounded-md cursor-pointer"
                      >
                        Open Customer Dashboard
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCheckoutOpen(false);
                          navigate(`/site/${data.business.slug}`);
                        }}
                        className="px-4 py-2 bg-white border border-slate-300 text-slate-800 text-xs font-medium rounded-md cursor-pointer"
                      >
                        View Live Website
                      </button>
                    </div>
                  </div>
                ) : checkoutResult.status === 'failed' ? (
                  <div className="p-5 bg-red-50 border border-red-200 rounded-lg space-y-2">
                    <div className="flex items-center gap-2 text-red-900 font-bold text-sm">
                      <AlertCircle className="w-5 h-5 text-red-700" />
                      <span>Payment Authorisation Failed</span>
                    </div>
                    <p className="text-xs text-red-800">{checkoutResult.failureReason}</p>
                    <p className="text-xs text-red-700">
                      Website remains unpublished and no commission was recorded. Retry with valid card authorisation.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setCheckoutResult(null);
                        setSandboxOutcome('succeed');
                      }}
                      className="mt-2 px-4 py-2 bg-slate-900 text-white text-xs font-medium rounded-md cursor-pointer"
                    >
                      Retry Payment
                    </button>
                  </div>
                ) : (
                  <div className="p-5 bg-amber-50 border border-amber-200 rounded-lg space-y-2">
                    <div className="font-semibold text-amber-950 text-sm">Checkout Abandoned</div>
                    <p className="text-xs text-amber-900">
                      Your private preview remains reserved until {new Date(data.siteConfig.reservationExpiresAt).toLocaleDateString('en-GB')}. Sales follow-up event recorded.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <form onSubmit={handleCompleteCheckout} className="space-y-4">
                {checkoutError && (
                  <div className="p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">
                    {checkoutError}
                  </div>
                )}

                {/* Package Switcher */}
                <div className="grid grid-cols-3 gap-2">
                  {(['sites', 'leads', 'fallback_sites'] as PaidPackageId[]).map((pid) => (
                    <button
                      key={pid}
                      type="button"
                      onClick={() => openCheckoutForPackage(pid)}
                      className={`p-2.5 rounded border text-left text-xs cursor-pointer ${
                        selectedPackage === pid
                          ? 'border-[#0F3D91] bg-blue-50/50 text-slate-900'
                          : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      <div className="font-semibold truncate">{pid === 'fallback_sites' ? '£0 Setup (12m)' : PACKAGES[pid].name}</div>
                      <div className="font-mono tabular-nums mt-0.5">
                        {formatPence(PACKAGES[pid].setupFeePence)} + {formatPence(PACKAGES[pid].monthlyFeePence)}/mo
                      </div>
                    </button>
                  ))}
                </div>

                {/* Price Breakdown with VAT */}
                <div className="p-4 bg-[#F8F9FA] border border-slate-200 rounded-md space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Setup Fee</span>
                    <span className="font-mono tabular-nums">{formatPence(pkg.setupFeePence)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Month 1 Subscription</span>
                    <span className="font-mono tabular-nums">{formatPence(pkg.monthlyFeePence)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">UK VAT (20%)</span>
                    <span className="font-mono tabular-nums">{formatPence(vatPence)}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-slate-200 font-bold text-slate-900 text-sm">
                    <span>Total Due Today (incl. VAT)</span>
                    <span className="font-mono tabular-nums">{formatPence(totalDueNowPence)}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 pt-1">
                    Thereafter {formatPence(pkg.monthlyFeePence)}/month + VAT. {pkg.cancellationSummary}
                  </div>
                </div>

                {/* Electronic Agreement Acceptance */}
                <div className="p-4 border border-slate-200 rounded-md space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                    <FileText className="w-4 h-4 text-[#0F3D91]" />
                    <span>Electronic Service Agreement (Version 2026.1-UK)</span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    By signing below, {data.business.name} authorises SiteWorks London Ltd to publish the approved website, connect a custom domain, and collect the initial fee plus recurring monthly payments. 14-day refund policy applies to standard monthly plans.
                  </p>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Authorised Signatory Name</label>
                    <input
                      type="text"
                      required={sandboxOutcome !== 'abandon'}
                      value={signatoryName}
                      onChange={(e) => setSignatoryName(e.target.value)}
                      placeholder="Full legal name"
                      className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
                    />
                  </div>
                  <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={authorityConfirmed}
                      onChange={(e) => setAuthorityConfirmed(e.target.checked)}
                      className="mt-0.5"
                    />
                    <span>
                      I accept the SiteWorks Service Agreement and authorise recurring monthly billing.
                    </span>
                  </label>
                </div>

                {/* Payment Provider Sandbox Simulation */}
                <div className="p-4 border border-slate-200 rounded-md space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                    <CreditCard className="w-4 h-4 text-slate-600" />
                    <span>Hosted Payment Sandbox (No raw card data stored by SiteWorks)</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    {[
                      { id: 'succeed', label: 'Card 4242 (Succeed)' },
                      { id: 'fail', label: 'Card 0002 (Decline)' },
                      { id: 'abandon', label: 'Abandon Checkout' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSandboxOutcome(opt.id as 'succeed' | 'fail' | 'abandon')}
                        className={`py-2 px-2 rounded border text-center cursor-pointer ${
                          sandboxOutcome === opt.id
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-700 border-slate-300'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={processingPayment}
                  className="w-full py-2.5 bg-[#0F3D91] hover:bg-[#0B2E6E] text-white text-sm font-medium rounded-md cursor-pointer disabled:opacity-60"
                >
                  {processingPayment
                    ? 'Processing...'
                    : sandboxOutcome === 'abandon'
                      ? 'Simulate Abandoned Checkout'
                      : `Accept Agreement & Pay ${formatPence(totalDueNowPence)}`}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
