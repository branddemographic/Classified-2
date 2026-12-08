import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Flag,
  Globe,
  MapPin,
  MessageSquare,
  Phone,
  ShieldAlert,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { BusinessRecord, CATEGORIES, TERRITORIES, getCityForTerritory } from '../shared/types.ts';

type PublicBusiness = Omit<
  BusinessRecord,
  'assignedSalespersonId' | 'ownerUserId' | 'ownerName' | 'siteConfigId' | 'suppressionStatus'
>;

export function BusinessProfilePage({ slug }: { slug: string }) {
  const { navigate } = useApp();
  const [business, setBusiness] = useState<PublicBusiness | null>(null);
  const [views, setViews] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Enquiry form
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [postcode, setPostcode] = useState('');
  const [message, setMessage] = useState('');
  const [enquirySent, setEnquirySent] = useState(false);
  const [enquiryError, setEnquiryError] = useState<string | null>(null);

  // Correction / Removal form
  const [showCorrection, setShowCorrection] = useState(false);
  const [corrType, setCorrType] = useState<'correction' | 'removal'>('correction');
  const [corrName, setCorrName] = useState('');
  const [corrEmail, setCorrEmail] = useState('');
  const [corrDetails, setCorrDetails] = useState('');
  const [corrSent, setCorrSent] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetch(`/api/directory/business/${encodeURIComponent(slug)}`)
      .then(async (res) => {
        if (!res.ok) {
          const d = await res.json().catch(() => ({}));
          throw new Error(d.error || 'Business profile not found');
        }
        return res.json();
      })
      .then((d) => {
        if (!active) return;
        setBusiness(d.business);
        setViews(d.recordedProfileViews || 0);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load profile');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const trackClick = (type: 'call' | 'whatsapp') => {
    if (!business) return;
    fetch(`/api/directory/business/${encodeURIComponent(business.slug)}/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type }),
    }).catch(() => {});
  };

  const handleEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!business) return;
    setEnquiryError(null);
    if (!customerName.trim() || !customerPhone.trim() || !message.trim()) {
      setEnquiryError('Please enter your name, telephone, and details of the work.');
      return;
    }
    const res = await fetch(`/api/directory/business/${encodeURIComponent(business.slug)}/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'enquiry',
        customerName,
        customerPhone,
        postcode,
        message,
        source: 'directory',
      }),
    });
    if (res.ok) {
      setEnquirySent(true);
      setCustomerName('');
      setCustomerPhone('');
      setPostcode('');
      setMessage('');
    } else {
      const d = await res.json().catch(() => ({}));
      setEnquiryError(d.error || 'Could not submit enquiry.');
    }
  };

  const handleCorrection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!business || !corrName.trim() || !corrEmail.trim() || !corrDetails.trim()) return;
    const res = await fetch('/api/directory/correction', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        businessId: business.id,
        requestType: corrType,
        submitterName: corrName,
        submitterEmail: corrEmail,
        details: corrDetails,
      }),
    });
    if (res.ok) {
      setCorrSent(true);
      setCorrDetails('');
    }
  };

  if (loading) {
    return (
      <div className="max-w-[1000px] mx-auto px-4 sm:px-6 py-12">
        <div className="h-48 bg-white border border-slate-200 rounded-lg animate-pulse" />
      </div>
    );
  }

  if (error || !business) {
    return (
      <div className="max-w-[800px] mx-auto px-4 sm:px-6 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Profile Unavailable</h1>
        <p className="mt-2 text-sm text-slate-600">{error || 'This listing could not be found.'}</p>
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

  const areaMeta = TERRITORIES.find((t) => t.slug === business.primaryTerritory);
  const cityMeta = getCityForTerritory(business.primaryTerritory);
  const citySlug = business.citySlug || cityMeta?.slug || 'london';
  const catMeta = CATEGORIES.find((c) => c.slug === business.category);
  const mapsDirectionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${business.operatingAddress.line1}, ${business.operatingAddress.town}, ${business.operatingAddress.postcode}, UK`
  )}`;

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-10">
      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-6">
        <button type="button" onClick={() => navigate('/locations')} className="hover:text-slate-900 cursor-pointer">
          Locations
        </button>
        <span aria-hidden="true">/</span>
        <button type="button" onClick={() => navigate(`/${citySlug}`)} className="hover:text-slate-900 cursor-pointer">
          {cityMeta?.name || 'London'}
        </button>
        <span aria-hidden="true">/</span>
        <button
          type="button"
          onClick={() => navigate(`/${citySlug}/${business.primaryTerritory}`)}
          className="hover:text-slate-900 cursor-pointer"
        >
          {areaMeta?.name || business.primaryTerritory}
        </button>
        <span aria-hidden="true">/</span>
        <button
          type="button"
          onClick={() => navigate(`/${citySlug}/${business.primaryTerritory}/${business.category}`)}
          className="hover:text-slate-900 cursor-pointer"
        >
          {catMeta?.name || business.category}
        </button>
        <span aria-hidden="true">/</span>
        <span className="text-slate-900 font-medium">{business.name}</span>
      </div>

      {/* Unclaimed Disclaimer */}
      {business.status === 'unclaimed' && (
        <div className="mb-6 p-4 bg-white border border-slate-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3 text-sm text-slate-700">
            <ShieldAlert className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" />
            <div>
              <span className="font-medium text-slate-900">Unclaimed directory profile.</span>{' '}
              This listing was compiled from public trade records ({business.provenance.source}) and does not imply that {business.name} is a customer, partner, or endorser of SiteWorks.
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/contact')}
            className="px-4 py-2 border border-slate-300 bg-[#F8F9FA] hover:bg-slate-100 text-xs font-medium text-slate-900 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            Owner? Request Claim Link
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Profile Column */}
        <div className="lg:col-span-7 space-y-6">
          <section className="bg-white border border-slate-200 rounded-lg p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 mb-3">
              <span>
                {catMeta?.singular} · {areaMeta?.name} · {business.operatingAddress.postcode}
              </span>
              {business.featured ? (
                <span className="font-semibold text-[#0F3D91]">Featured placement</span>
              ) : business.status === 'verified' ? (
                <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Verified SiteWorks business</span>
                </span>
              ) : business.status === 'claimed' ? (
                <span className="text-slate-800 font-medium">Claimed profile</span>
              ) : (
                <span>Unclaimed profile</span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              {business.name}
            </h1>

            {business.description && (
              <p className="mt-3 text-sm text-slate-700 leading-relaxed">{business.description}</p>
            )}

            {/* Direct Actions */}
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href={`tel:${business.telephone.replace(/\s+/g, '')}`}
                onClick={() => trackClick('call')}
                className="px-4 py-2.5 bg-[#0F3D91] hover:bg-[#0B2E6E] text-white text-xs font-medium rounded-md inline-flex items-center gap-2"
              >
                <Phone className="w-3.5 h-3.5" />
                <span className="font-mono tabular-nums">{business.telephone}</span>
              </a>

              <a
                href={`https://wa.me/${business.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackClick('whatsapp')}
                className="px-4 py-2.5 bg-white border border-slate-300 hover:border-slate-400 text-slate-800 text-xs font-medium rounded-md inline-flex items-center gap-2"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </a>

              {business.websiteStatus === 'live' ? (
                <button
                  type="button"
                  onClick={() => navigate(`/site/${business.slug}`)}
                  className="px-4 py-2.5 bg-white border border-slate-300 hover:border-[#0F3D91] text-[#0F3D91] text-xs font-medium rounded-md inline-flex items-center gap-2 cursor-pointer"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>Visit Official Website</span>
                </button>
              ) : business.officialWebsite ? (
                <a
                  href={business.officialWebsite}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2.5 bg-white border border-slate-300 hover:border-slate-400 text-slate-800 text-xs font-medium rounded-md inline-flex items-center gap-2"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>Website</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              ) : null}

              <a
                href={mapsDirectionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 bg-white border border-slate-300 hover:border-slate-400 text-slate-700 text-xs font-medium rounded-md inline-flex items-center gap-2"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Directions</span>
              </a>
            </div>
          </section>

          {/* Address vs Service Areas + Trade Scope */}
          <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <div className="text-xs font-medium text-slate-500 mb-1">Operating Address</div>
                <div className="text-sm text-slate-900 font-medium">{business.operatingAddress.line1}</div>
                <div className="text-sm text-slate-700">
                  {business.operatingAddress.town}, {business.operatingAddress.postcode}
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-slate-500 mb-1">London Service Areas Covered</div>
                <div className="text-sm text-slate-900">
                  {business.serviceAreas
                    .map((slugItem) => TERRITORIES.find((t) => t.slug === slugItem)?.name || slugItem)
                    .join(' · ')}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200">
              <div className="text-xs font-medium text-slate-500 mb-2">Listed Trade Capabilities</div>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-slate-700">
                {business.servicesOffered.map((s) => (
                  <li key={s} className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
              <span>
                Source: {business.provenance.source} · Retrieved{' '}
                {new Date(business.provenance.retrievedAt).toLocaleDateString('en-GB')}
                {business.companyNumber ? ` · Co. No. ${business.companyNumber}` : ''}
              </span>
              <span className="font-mono tabular-nums">
                Recorded profile views: {views}
              </span>
            </div>
          </section>

          {/* Correction & Removal Controls */}
          <section className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="flex items-center justify-between gap-4">
              <div className="text-xs text-slate-600">
                Notice outdated contact details or wish to suppress this listing?
              </div>
              <button
                type="button"
                onClick={() => setShowCorrection((v) => !v)}
                className="text-xs font-medium text-slate-800 hover:text-[#0F3D91] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>{showCorrection ? 'Hide Form' : 'Suggest Correction or Removal'}</span>
              </button>
            </div>

            {showCorrection && (
              <form onSubmit={handleCorrection} className="mt-4 pt-4 border-t border-slate-200 space-y-3">
                {corrSent ? (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded text-xs text-emerald-900">
                    Your request has been logged in the SiteWorks compliance queue.
                  </div>
                ) : (
                  <>
                    <div className="flex gap-3 text-xs">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="radio"
                          checked={corrType === 'correction'}
                          onChange={() => setCorrType('correction')}
                        />
                        <span>Suggest factual correction</span>
                      </label>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="radio"
                          checked={corrType === 'removal'}
                          onChange={() => setCorrType('removal')}
                        />
                        <span>Request profile removal / opt-out</span>
                      </label>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        required
                        value={corrName}
                        onChange={(e) => setCorrName(e.target.value)}
                        placeholder="Your name"
                        className="px-3 py-2 border border-slate-300 rounded text-xs"
                      />
                      <input
                        type="email"
                        required
                        value={corrEmail}
                        onChange={(e) => setCorrEmail(e.target.value)}
                        placeholder="Business or contact email"
                        className="px-3 py-2 border border-slate-300 rounded text-xs"
                      />
                    </div>
                    <textarea
                      rows={2}
                      required
                      value={corrDetails}
                      onChange={(e) => setCorrDetails(e.target.value)}
                      placeholder="Specify the fields to update or reason for removal..."
                      className="w-full px-3 py-2 border border-slate-300 rounded text-xs"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 bg-slate-900 text-white text-xs font-medium rounded-md cursor-pointer"
                    >
                      Submit Request
                    </button>
                  </>
                )}
              </form>
            )}
          </section>
        </div>

        {/* Right Enquiry Column */}
        <aside className="lg:col-span-5">
          <div className="bg-white border border-slate-200 rounded-lg p-6">
            <h2 className="text-lg font-semibold text-slate-900">Send an Enquiry</h2>
            <p className="mt-1 text-xs text-slate-600">
              Send job details directly to {business.name}.
            </p>

            {enquirySent ? (
              <div className="mt-4 p-4 bg-emerald-50 border border-emerald-200 rounded-md text-sm text-emerald-900">
                <div className="font-medium">Enquiry recorded</div>
                <p className="mt-1 text-xs text-emerald-800">
                  Your request has been saved to {business.name}’s lead log.
                </p>
              </div>
            ) : (
              <form onSubmit={handleEnquiry} className="mt-4 space-y-3">
                {enquiryError && (
                  <div className="p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">
                    {enquiryError}
                  </div>
                )}
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Your Name</label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Full name"
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Telephone</label>
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="07700 900123"
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Postcode</label>
                  <input
                    type="text"
                    value={postcode}
                    onChange={(e) => setPostcode(e.target.value)}
                    placeholder={business.operatingAddress.postcode}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Job Details</label>
                  <textarea
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Describe the work and preferred timing..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 bg-[#0F3D91] hover:bg-[#0B2E6E] text-white text-sm font-medium rounded-md cursor-pointer transition-colors"
                >
                  Request Quote
                </button>
              </form>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
