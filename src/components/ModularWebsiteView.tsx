import React, { useState } from 'react';
import { Phone, MessageSquare, CheckCircle2, MapPin, ShieldCheck, ArrowRight } from 'lucide-react';
import {
  ARCHETYPES,
  COLOUR_SYSTEMS,
  HERO_FALLBACK_IMAGE,
  TRADE_IMAGE_PATHS,
  TYPOGRAPHY_PAIRINGS,
} from '../shared/siteGenerator.ts';
import { BusinessRecord, SiteGenerationConfig, TERRITORIES } from '../shared/types.ts';

interface Props {
  business: Pick<
    BusinessRecord,
    | 'id'
    | 'slug'
    | 'name'
    | 'category'
    | 'primaryTerritory'
    | 'serviceAreas'
    | 'operatingAddress'
    | 'telephone'
    | 'whatsappNumber'
    | 'publicEmail'
    | 'companyNumber'
  >;
  siteConfig: SiteGenerationConfig;
  isPreview?: boolean;
}

export function ModularWebsiteView({ business, siteConfig, isPreview = true }: Props) {
  const palette = COLOUR_SYSTEMS.find((c) => c.id === siteConfig.colourSystem) || COLOUR_SYSTEMS[0];
  const typography =
    TYPOGRAPHY_PAIRINGS.find((t) => t.id === siteConfig.typographyPairing) || TYPOGRAPHY_PAIRINGS[0];
  const archetype = ARCHETYPES.find((a) => a.id === siteConfig.archetype) || ARCHETYPES[0];

  const tradeImg = TRADE_IMAGE_PATHS[business.category] || HERO_FALLBACK_IMAGE;
  const territoryNames = business.serviceAreas
    .map((slug) => TERRITORIES.find((t) => t.slug === slug)?.name || slug)
    .join(' · ');

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [postcode, setPostcode] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleTrackAction = async (type: 'call' | 'whatsapp') => {
    try {
      await fetch(`/api/directory/business/${encodeURIComponent(business.slug)}/action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type }),
      });
    } catch {
      // Non-blocking telemetry
    }
  };

  const handleEnquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!customerName.trim() || !customerPhone.trim() || !message.trim()) {
      setFormError('Please provide your name, phone number, and brief details.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`/api/directory/business/${encodeURIComponent(business.slug)}/action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'enquiry',
          customerName,
          customerPhone,
          postcode,
          message,
          source: 'website',
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || 'Could not send enquiry');
      }
      setSubmitted(true);
      setCustomerName('');
      setCustomerPhone('');
      setPostcode('');
      setMessage('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to send enquiry');
    } finally {
      setSubmitting(false);
    }
  };

  const isSplitHero =
    archetype.layoutStyle === 'editorial-split' || siteConfig.heroTreatment % 2 === 1;
  const isFullBleedHero = archetype.layoutStyle === 'full-bleed-band';

  const transitionClass =
    siteConfig.animationPersonality === 'restrained'
      ? 'transition-colors duration-150'
      : 'transition-all duration-200';

  return (
    <div
      style={{
        backgroundColor: palette.bg,
        color: palette.ink,
        borderColor: palette.border,
      }}
      className={`rounded-lg border overflow-hidden ${typography.bodyClass}`}
    >
      {isPreview && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-950">
          <span className="font-medium">
            Private Website Preview — Prepared for {business.name}. Not published or endorsed by the business until activated.
          </span>
          <span className="font-mono tabular-nums text-amber-800">
            {archetype.label} · Config {siteConfig.versionId}
          </span>
        </div>
      )}

      {/* Website Navigation */}
      <header
        style={{ backgroundColor: palette.surface, borderColor: palette.border }}
        className="border-b px-5 sm:px-8 py-4 flex items-center justify-between gap-6"
      >
        <div className={`text-lg font-bold tracking-tight whitespace-nowrap shrink-0 ${typography.headingClass}`}>
          {business.name}
        </div>
        <nav className="hidden md:flex items-center gap-6 text-sm" style={{ color: palette.muted }}>
          <a href="#site-services" className="hover:opacity-80 whitespace-nowrap">Services</a>
          <a href="#site-work" className="hover:opacity-80 whitespace-nowrap">Craftsmanship</a>
          <a href="#site-areas" className="hover:opacity-80 whitespace-nowrap">Coverage</a>
          <a href="#site-contact" className="hover:opacity-80 whitespace-nowrap">Request Quote</a>
        </nav>
        <a
          href={`tel:${business.telephone.replace(/\s+/g, '')}`}
          onClick={() => handleTrackAction('call')}
          style={{ backgroundColor: palette.accent, color: palette.accentText }}
          className={`px-4 py-2 rounded-md text-xs font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 ${transitionClass}`}
        >
          <Phone className="w-3.5 h-3.5" />
          <span>{business.telephone}</span>
        </a>
      </header>

      {/* Hero Section */}
      {isFullBleedHero ? (
        <section className="relative min-h-[380px] flex items-end overflow-hidden">
          <img
            src={tradeImg}
            alt={`${business.name} ${business.category} work`}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/50 to-black/25" />
          <div className="relative z-10 max-w-4xl px-5 sm:px-10 py-12 text-white">
            <div className="text-xs font-medium tracking-wide text-white/80 mb-3">
              {business.operatingAddress.town} · {business.operatingAddress.postcode} · {business.category.toUpperCase()}
            </div>
            <h1 className={`text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight text-balance ${typography.headingClass}`}>
              {siteConfig.headline}
            </h1>
            <p className="mt-4 text-base text-white/85 max-w-2xl leading-relaxed">
              {siteConfig.subheadline}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href="#site-contact"
                style={{ backgroundColor: palette.accent, color: palette.accentText }}
                className="px-5 py-2.5 rounded-md text-sm font-medium inline-flex items-center gap-2"
              >
                <span>Request a Quotation</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <a
                href={`https://wa.me/${business.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handleTrackAction('whatsapp')}
                className="px-5 py-2.5 rounded-md text-sm font-medium bg-white/15 hover:bg-white/25 text-white border border-white/25 inline-flex items-center gap-2"
              >
                <MessageSquare className="w-4 h-4" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>
        </section>
      ) : isSplitHero ? (
        <section className="px-5 sm:px-8 py-10 sm:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center">
              <div className="text-xs font-medium mb-3" style={{ color: palette.muted }}>
                {business.operatingAddress.town} · {business.operatingAddress.postcode}
              </div>
              <h1 className={`text-3xl sm:text-4xl font-bold leading-tight text-balance ${typography.headingClass}`}>
                {siteConfig.headline}
              </h1>
              <p className="mt-4 text-base leading-relaxed max-w-xl" style={{ color: palette.muted }}>
                {siteConfig.subheadline}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a
                  href={`tel:${business.telephone.replace(/\s+/g, '')}`}
                  onClick={() => handleTrackAction('call')}
                  style={{ backgroundColor: palette.accent, color: palette.accentText }}
                  className="px-5 py-2.5 rounded-md text-sm font-medium inline-flex items-center gap-2"
                >
                  <Phone className="w-4 h-4" />
                  <span>Call {business.telephone}</span>
                </a>
                <a
                  href="#site-contact"
                  style={{ borderColor: palette.border, color: palette.ink }}
                  className="px-5 py-2.5 rounded-md text-sm font-medium border hover:opacity-80"
                >
                  Send Enquiry
                </a>
              </div>
            </div>
            <div className="lg:col-span-5">
              <div className="h-64 lg:h-full min-h-[260px] rounded-md overflow-hidden border" style={{ borderColor: palette.border }}>
                <img
                  src={tradeImg}
                  alt={`${business.name} workmanship`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="px-5 sm:px-8 py-10 sm:py-14">
          <div className="max-w-3xl">
            <div className="text-xs font-medium mb-3" style={{ color: palette.muted }}>
              {business.operatingAddress.line1}, {business.operatingAddress.town} {business.operatingAddress.postcode}
            </div>
            <h1 className={`text-3xl sm:text-4xl font-bold leading-tight text-balance ${typography.headingClass}`}>
              {siteConfig.headline}
            </h1>
            <p className="mt-4 text-base leading-relaxed" style={{ color: palette.muted }}>
              {siteConfig.subheadline}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href="#site-contact"
                style={{ backgroundColor: palette.accent, color: palette.accentText }}
                className="px-5 py-2.5 rounded-md text-sm font-medium"
              >
                Book an Assessment
              </a>
              <a
                href={`https://wa.me/${business.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handleTrackAction('whatsapp')}
                style={{ borderColor: palette.border }}
                className="px-5 py-2.5 rounded-md text-sm font-medium border inline-flex items-center gap-2"
              >
                <MessageSquare className="w-4 h-4" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>
          <div className="mt-8 h-64 sm:h-80 rounded-md overflow-hidden border" style={{ borderColor: palette.border }}>
            <img
              src={tradeImg}
              alt={`${business.name} local trade work`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </section>
      )}

      {/* Services Section */}
      <section
        id="site-services"
        style={{ backgroundColor: palette.surface, borderColor: palette.border }}
        className="border-t px-5 sm:px-8 py-12"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className={`text-2xl font-bold ${typography.headingClass}`}>Core Trade Services</h2>
            <p className="mt-1 text-sm" style={{ color: palette.muted }}>
              Clear scope and agreed pricing across {territoryNames}.
            </p>
          </div>
          <div className="text-xs font-mono tabular-nums" style={{ color: palette.muted }}>
            Service Design #{siteConfig.serviceSectionDesign}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {siteConfig.serviceItems.map((svc, idx) => (
            <div
              key={svc.title}
              style={{ borderColor: palette.border }}
              className="p-5 rounded-md border flex flex-col justify-between"
            >
              <div>
                <div className="text-xs font-mono tabular-nums mb-2" style={{ color: palette.muted }}>
                  0{idx + 1}
                </div>
                <h3 className={`text-lg font-semibold ${typography.headingClass}`}>{svc.title}</h3>
                <p className="mt-2 text-sm leading-relaxed" style={{ color: palette.muted }}>
                  {svc.summary}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Standards & Gallery */}
      <section id="site-work" style={{ borderColor: palette.border }} className="border-t px-5 sm:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-4">
            <h2 className={`text-2xl font-bold ${typography.headingClass}`}>Working Standards</h2>
            <p className="text-sm leading-relaxed" style={{ color: palette.muted }}>
              {siteConfig.aboutText}
            </p>
            <ul className="space-y-3 pt-2">
              {siteConfig.guaranteePoints.map((pt) => (
                <li key={pt} className="flex items-start gap-2.5 text-sm">
                  <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0" style={{ color: palette.accent }} />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <figure style={{ borderColor: palette.border }} className="rounded-md overflow-hidden border">
              <img
                src={tradeImg}
                alt={siteConfig.galleryCaptions[0] || business.name}
                referrerPolicy="no-referrer"
                className="w-full h-44 object-cover"
              />
              <figcaption className="p-3 text-xs" style={{ color: palette.muted }}>
                {siteConfig.galleryCaptions[0]}
              </figcaption>
            </figure>
            <figure style={{ borderColor: palette.border }} className="rounded-md overflow-hidden border">
              <img
                src={HERO_FALLBACK_IMAGE}
                alt={siteConfig.galleryCaptions[1] || business.operatingAddress.town}
                referrerPolicy="no-referrer"
                className="w-full h-44 object-cover"
              />
              <figcaption className="p-3 text-xs" style={{ color: palette.muted }}>
                {siteConfig.galleryCaptions[1]}
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* Coverage & Contact Section */}
      <section
        id="site-contact"
        style={{ backgroundColor: palette.surface, borderColor: palette.border }}
        className="border-t px-5 sm:px-8 py-12"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div id="site-areas" className="lg:col-span-5 space-y-4">
            <h2 className={`text-2xl font-bold ${typography.headingClass}`}>Contact {business.name}</h2>
            <div className="space-y-2.5 text-sm" style={{ color: palette.muted }}>
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 mt-0.5 shrink-0" />
                <div>
                  <div className="font-medium" style={{ color: palette.ink }}>Operating Address</div>
                  <div>{business.operatingAddress.line1}, {business.operatingAddress.town}, {business.operatingAddress.postcode}</div>
                </div>
              </div>
              <div className="pt-2">
                <div className="font-medium" style={{ color: palette.ink }}>Service Areas Covered</div>
                <div>{territoryNames}</div>
              </div>
              {business.companyNumber && (
                <div className="pt-2 text-xs font-mono tabular-nums">
                  Company Reg: {business.companyNumber}
                </div>
              )}
            </div>
            <div className="pt-3 flex flex-wrap gap-3">
              <a
                href={`tel:${business.telephone.replace(/\s+/g, '')}`}
                onClick={() => handleTrackAction('call')}
                style={{ backgroundColor: palette.accent, color: palette.accentText }}
                className="px-4 py-2 rounded-md text-xs font-medium inline-flex items-center gap-2"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>Call {business.telephone}</span>
              </a>
              <a
                href={`https://wa.me/${business.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handleTrackAction('whatsapp')}
                style={{ borderColor: palette.border }}
                className="px-4 py-2 rounded-md text-xs font-medium border inline-flex items-center gap-2"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>WhatsApp Message</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div style={{ borderColor: palette.border }} className="p-6 rounded-md border">
              <h3 className={`text-lg font-semibold mb-4 ${typography.headingClass}`}>Request a Call Back or Quote</h3>
              {submitted ? (
                <div className="p-4 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-medium">Enquiry sent to {business.name}</div>
                    <p className="mt-1 text-xs text-emerald-800">
                      Your message has been logged directly in the business inbox.
                    </p>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleEnquirySubmit} className="space-y-4">
                  {formError && (
                    <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded p-2.5">
                      {formError}
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium mb-1">Your Name</label>
                      <input
                        type="text"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="e.g. Sarah Jenkins"
                        style={{ borderColor: palette.border, backgroundColor: palette.bg, color: palette.ink }}
                        className="w-full px-3 py-2 rounded-md border text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">Phone Number</label>
                      <input
                        type="tel"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="07700 900123"
                        style={{ borderColor: palette.border, backgroundColor: palette.bg, color: palette.ink }}
                        className="w-full px-3 py-2 rounded-md border text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Postcode</label>
                    <input
                      type="text"
                      value={postcode}
                      onChange={(e) => setPostcode(e.target.value)}
                      placeholder={business.operatingAddress.postcode}
                      style={{ borderColor: palette.border, backgroundColor: palette.bg, color: palette.ink }}
                      className="w-full px-3 py-2 rounded-md border text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">How can we help?</label>
                    <textarea
                      rows={3}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Brief description of the work required..."
                      style={{ borderColor: palette.border, backgroundColor: palette.bg, color: palette.ink }}
                      className="w-full px-3 py-2 rounded-md border text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    style={{ backgroundColor: palette.accent, color: palette.accentText }}
                    className="px-5 py-2.5 rounded-md text-sm font-medium cursor-pointer disabled:opacity-60"
                  >
                    {submitting ? 'Sending...' : 'Send Enquiry'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
