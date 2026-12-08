import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { CITIES } from '../shared/types.ts';

export function SiteHeader() {
  const { path, navigate, ownerToken } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const cityPrefixes = CITIES.map((c) => `/${c.slug}`);

  const navItems = [
    { label: 'Directory', to: '/london' },
    { label: 'Location', to: '/locations' },
    { label: 'Pricing', to: '/pricing' },
    { label: 'Sales CRM', to: '/sales' },
    { label: 'Dashboard', to: '/dashboard' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => navigate('/')}
          className="text-xl font-bold tracking-tight text-slate-900 font-display whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0F3D91] rounded"
        >
          SiteWorks
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          {navItems.map((item) => {
            const active =
              item.to === '/london'
                ? cityPrefixes.some((prefix) => path === prefix || path.startsWith(prefix + '/'))
                : item.to === '/locations'
                  ? path === '/locations' || path.startsWith('/locations/')
                  : path === item.to || path.startsWith(item.to + '/');
            return (
              <button
                key={item.to}
                type="button"
                onClick={() => navigate(item.to)}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'text-slate-900 border-[#0F3D91]'
                    : 'border-transparent hover:text-slate-900 hover:border-slate-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="hidden md:flex items-center shrink-0">
          <button
            type="button"
            onClick={() => navigate(ownerToken ? '/dashboard' : '/locations')}
            className="px-4 py-2 text-xs font-medium text-white bg-[#0F3D91] rounded-md hover:bg-[#0B2E6E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {ownerToken ? 'Customer Dashboard' : 'Browse Location'}
          </button>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle navigation menu"
          className="md:hidden p-2 text-slate-700 hover:text-slate-900 cursor-pointer"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.to}
              type="button"
              onClick={() => {
                setMobileOpen(false);
                navigate(item.to);
              }}
              className="block w-full text-left py-2 text-sm font-medium text-slate-700 hover:text-slate-900"
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              navigate(ownerToken ? '/dashboard' : '/locations');
            }}
            className="w-full mt-2 px-4 py-2 text-xs font-medium text-white bg-[#0F3D91] rounded-md"
          >
            {ownerToken ? 'Customer Dashboard' : 'Browse Location'}
          </button>
        </div>
      )}
    </header>
  );
}

export function SiteFooter() {
  const { navigate } = useApp();

  return (
    <footer className="border-t border-slate-200 bg-white mt-16">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-8 border-b border-slate-200">
          <div>
            <div className="text-lg font-bold tracking-tight text-slate-900 font-display">SiteWorks</div>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              The UK local business platform. Get found. Get chosen. Get working.
            </p>
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-900 mb-3">Platform</div>
            <ul className="space-y-2 text-sm text-slate-600">
              <li><button type="button" onClick={() => navigate('/locations')} className="hover:text-slate-900 cursor-pointer">Browse Locations</button></li>
              <li><button type="button" onClick={() => navigate('/london')} className="hover:text-slate-900 cursor-pointer">London Directory</button></li>
              <li><button type="button" onClick={() => navigate('/pricing')} className="hover:text-slate-900 cursor-pointer">SiteWorks Sites &amp; Leads Pricing</button></li>
              <li><button type="button" onClick={() => navigate('/dashboard')} className="hover:text-slate-900 cursor-pointer">Business Owner Dashboard</button></li>
            </ul>
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-900 mb-3">Company</div>
            <ul className="space-y-2 text-sm text-slate-600">
              <li><button type="button" onClick={() => navigate('/about')} className="hover:text-slate-900 cursor-pointer">About SiteWorks</button></li>
              <li><button type="button" onClick={() => navigate('/contact')} className="hover:text-slate-900 cursor-pointer">Contact &amp; Support</button></li>
              <li><button type="button" onClick={() => navigate('/listing-methodology')} className="hover:text-slate-900 cursor-pointer">Listing Methodology</button></li>
              <li><button type="button" onClick={() => navigate('/sales')} className="hover:text-slate-900 cursor-pointer">Internal Sales Console</button></li>
            </ul>
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-900 mb-3">Governance</div>
            <ul className="space-y-2 text-sm text-slate-600">
              <li><button type="button" onClick={() => navigate('/privacy')} className="hover:text-slate-900 cursor-pointer">Privacy Policy</button></li>
              <li><button type="button" onClick={() => navigate('/terms')} className="hover:text-slate-900 cursor-pointer">Profile &amp; Service Terms</button></li>
            </ul>
          </div>
        </div>
        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <span>© {new Date().getFullYear()} SiteWorks London Ltd. Unclaimed profiles do not imply endorsement or partnership.</span>
          <span>Prices shown exclude VAT unless stated otherwise.</span>
        </div>
      </div>
    </footer>
  );
}
