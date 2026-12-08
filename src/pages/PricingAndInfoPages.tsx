import React, { useState } from 'react';
import { Check, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { PACKAGES, formatPence } from '../shared/types.ts';

export function PricingPage() {
  const { navigate } = useApp();
  const [showFallback, setShowFallback] = useState(false);

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-12">
      <div className="max-w-2xl mb-10">
        <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
          Transparent SiteWorks Packages
        </h1>
        <p className="mt-3 text-base text-slate-600">
          Directory profiles are free to claim and verify. Upgrade only if you want SiteWorks to launch your prepared website on a custom domain and manage inbound lead capture. All prices shown are exclusive of UK VAT (20%).
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        {/* Free Profile */}
        <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">For any listed London trade</div>
            <h2 className="mt-1 text-xl font-bold text-slate-900">Free Directory Profile</h2>
            <div className="mt-4 flex items-baseline gap-1.5">
              <span className="text-3xl font-bold font-mono tabular-nums text-slate-900">£0</span>
              <span className="text-xs text-slate-500">forever</span>
            </div>
            <ul className="mt-6 space-y-2.5 text-sm text-slate-700">
              {[
                'Public SiteWorks Local business profile',
                'Business name, category & covered service areas',
                'Telephone and existing official website link',
                'Claim verification and correction controls',
                'Recorded profile view statistics',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <button
            type="button"
            onClick={() => navigate('/locations')}
            className="mt-8 w-full py-2.5 border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 text-xs font-medium rounded-md cursor-pointer"
          >
            Browse Locations &amp; Claim Profile
          </button>
        </div>

        {/* SiteWorks Sites */}
        <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">{PACKAGES.sites.audience}</div>
            <h2 className="mt-1 text-xl font-bold text-slate-900">{PACKAGES.sites.name}</h2>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="text-3xl font-bold font-mono tabular-nums text-slate-900">
                {formatPence(PACKAGES.sites.monthlyFeePence)}
              </span>
              <span className="text-xs text-slate-500">/ month + VAT</span>
            </div>
            <div className="mt-1 text-xs font-mono tabular-nums text-slate-600">
              + {formatPence(PACKAGES.sites.setupFeePence)} setup (+ VAT)
            </div>
            <ul className="mt-6 space-y-2.5 text-sm text-slate-700">
              {PACKAGES.sites.includes.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-[#0F3D91] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-6 pt-4 border-t border-slate-100 text-xs text-slate-500">
            {PACKAGES.sites.cancellationSummary}
          </div>
        </div>

        {/* SiteWorks Leads */}
        <div className="bg-white border-2 border-[#0F3D91] rounded-lg p-6 flex flex-col justify-between">
          <div>
            <div className="text-xs font-semibold text-[#0F3D91]">Website + Featured Placement + Call Capture</div>
            <h2 className="mt-1 text-xl font-bold text-slate-900">{PACKAGES.leads.name}</h2>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="text-3xl font-bold font-mono tabular-nums text-slate-900">
                {formatPence(PACKAGES.leads.monthlyFeePence)}
              </span>
              <span className="text-xs text-slate-500">/ month + VAT</span>
            </div>
            <div className="mt-1 text-xs font-mono tabular-nums text-slate-600">
              + {formatPence(PACKAGES.leads.setupFeePence)} setup (+ VAT)
            </div>
            <ul className="mt-6 space-y-2.5 text-sm text-slate-700">
              {PACKAGES.leads.includes.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0F3D91] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-6 pt-4 border-t border-slate-100 text-xs text-slate-500">
            {PACKAGES.leads.cancellationSummary}
          </div>
        </div>
      </div>

      {/* Zero-upfront fallback disclosure */}
      <div className="mt-8 bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Prefer £0 setup fee?
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              We offer an optional 12-month agreement for SiteWorks Sites at £0 setup and £79/month (+ VAT).
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowFallback((v) => !v)}
            className="px-4 py-2 border border-slate-300 rounded-md text-xs font-medium text-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {showFallback ? 'Hide 12-Month Plan Details' : 'View 12-Month Plan Details'}
          </button>
        </div>
        {showFallback && (
          <div className="mt-4 pt-4 border-t border-slate-200 text-sm text-slate-700 space-y-2">
            <div className="font-medium text-slate-900">{PACKAGES.fallback_sites.name}</div>
            <p>{PACKAGES.fallback_sites.cancellationSummary}</p>
          </div>
        )}
      </div>
    </div>
  );
}

export function InfoPage({ pageKey }: { pageKey: 'about' | 'contact' | 'privacy' | 'terms' | 'listing-methodology' }) {
  const { navigate } = useApp();

  const content: Record<typeof pageKey, { title: string; subtitle: string; sections: Array<{ heading: string; body: string }> }> = {
    about: {
      title: 'About SiteWorks',
      subtitle: 'London-first local business directory and ready-to-launch trade websites.',
      sections: [
        {
          heading: 'Why SiteWorks exists',
          body: 'Many dependable London plumbers, electricians, builders, roofers, and landscapers win work through reputation yet lose enquiries when homeowners search online and find an outdated directory stub or no company website.',
        },
        {
          heading: 'How our platform operates',
          body: 'SiteWorks Local publishes verified directory records separated cleanly by operating address and covered London territories. For selected businesses without an effective website, our modular build team prepares a private preview ahead of outreach so the owner can inspect the finished site before spending a penny.',
        },
      ],
    },
    contact: {
      title: 'Contact & Support',
      subtitle: 'Direct channels for London business owners, customers, and data compliance requests.',
      sections: [
        {
          heading: 'Claiming your business profile',
          body: 'If your business appears in SiteWorks Local and you have not received your secure WhatsApp or email claim link, contact support@siteworks.co.uk or telephone 020 8100 9000 with your company name and Companies House or business telephone number.',
        },
        {
          heading: 'Support hours & cancellations',
          body: 'Existing SiteWorks Sites and Leads customers can submit two monthly content updates, upload logos or job photographs, or manage cancellations directly from their Customer Dashboard.',
        },
      ],
    },
    privacy: {
      title: 'Privacy Policy',
      subtitle: 'Data protection, provenance records, and payment security.',
      sections: [
        {
          heading: 'Business & homeowner data',
          body: 'Enquiries submitted through a directory profile or live SiteWorks website are routed exclusively to the named business. SiteWorks never sells homeowner enquiry details to third-party lead brokers.',
        },
        {
          heading: 'Payment processing & card data',
          body: 'Card authorisation and recurring billing are handled by our PCI-compliant payment processor. SiteWorks never stores raw card numbers or security codes on platform servers.',
        },
      ],
    },
    terms: {
      title: 'Profile & Service Terms',
      subtitle: 'Commercial terms for SiteWorks Local, SiteWorks Sites, and SiteWorks Leads.',
      sections: [
        {
          heading: 'Free directory listings',
          body: 'Claiming and maintaining a basic SiteWorks Local profile is free. Business owners accept responsibility for the accuracy of verified contact numbers, addresses, and trade claims.',
        },
        {
          heading: 'Paid subscriptions & refund period',
          body: 'Standard SiteWorks Sites (£149 setup + £59/month + VAT) and SiteWorks Leads (£199 setup + £99/month + VAT) operate on a rolling monthly basis after month one with a 14-day refund window. The optional £0 setup / £79/month plan carries a genuine 12-month minimum term.',
        },
      ],
    },
    'listing-methodology': {
      title: 'Listing Methodology & Data Provenance',
      subtitle: 'How SiteWorks compiles, verifies, and maintains London business profiles.',
      sections: [
        {
          heading: 'Unclaimed vs Claimed vs Verified',
          body: 'Every newly imported listing carries an Unclaimed status with source and retrieval date recorded. Unclaimed profiles never imply customer status or endorsement. Claimed profiles have passed telephone or email ownership confirmation. Verified profiles belong to active, checked SiteWorks members.',
        },
        {
          heading: 'Address & service-area separation',
          body: 'Each business has one canonical record anchored to its operating premises, plus an explicit list of London service areas covered—avoiding duplicate directory entries across neighbouring boroughs.',
        },
      ],
    },
  };

  const doc = content[pageKey];

  return (
    <div className="max-w-[820px] mx-auto px-4 sm:px-6 py-12">
      <h1 className="text-3xl font-bold text-slate-900 tracking-tight">{doc.title}</h1>
      <p className="mt-2 text-base text-slate-600">{doc.subtitle}</p>
      <div className="mt-8 space-y-6">
        {doc.sections.map((sec) => (
          <section key={sec.heading} className="bg-white border border-slate-200 rounded-lg p-6">
            <h2 className="text-lg font-semibold text-slate-900">{sec.heading}</h2>
            <p className="mt-2 text-sm text-slate-700 leading-relaxed">{sec.body}</p>
          </section>
        ))}
      </div>
      <div className="mt-8">
        <button
          type="button"
          onClick={() => navigate('/locations')}
          className="text-sm font-medium text-[#0F3D91] hover:underline cursor-pointer"
        >
          Browse Locations Directory
        </button>
      </div>
    </div>
  );
}
