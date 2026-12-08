/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { SiteFooter, SiteHeader } from './components/SiteHeaderFooter.tsx';
import { AppProvider, useApp } from './context/AppContext.tsx';
import { BusinessProfilePage } from './pages/BusinessProfilePage.tsx';
import { ClaimPage } from './pages/ClaimPage.tsx';
import { CustomerDashboardPage } from './pages/CustomerDashboardPage.tsx';
import { DirectoryPage } from './pages/DirectoryPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { LocationsPage } from './pages/LocationsPage.tsx';
import { PreviewAndCheckoutPage } from './pages/PreviewAndCheckoutPage.tsx';
import { InfoPage, PricingPage } from './pages/PricingAndInfoPages.tsx';
import { SalesCrmPage } from './pages/SalesCrmPage.tsx';
import { CITIES, CitySlug } from './shared/types.ts';

function SiteWorksRouter() {
  const { path, navigate } = useApp();
  const cleanPath = path.split('?')[0].replace(/\/+$/, '') || '/';
  const segments = cleanPath.split('/').filter(Boolean);
  const citySlugs = new Set<string>(CITIES.map((c) => c.slug));

  let view: React.ReactNode;

  if (cleanPath === '/') {
    view = <HomePage />;
  } else if (cleanPath === '/locations') {
    view = <LocationsPage />;
  } else if (segments[0] && citySlugs.has(segments[0])) {
    view = (
      <DirectoryPage
        citySlug={segments[0] as CitySlug}
        areaSlug={segments[1]}
        categorySlug={segments[2]}
      />
    );
  } else if (segments[0] === 'business' && segments[1]) {
    view = <BusinessProfilePage slug={segments[1]} />;
  } else if (segments[0] === 'claim' && segments[1]) {
    view = <ClaimPage token={segments[1]} />;
  } else if (segments[0] === 'preview' && segments[1]) {
    view = <PreviewAndCheckoutPage token={segments[1]} />;
  } else if (segments[0] === 'site' && segments[1]) {
    view = <PreviewAndCheckoutPage liveSlug={segments[1]} />;
  } else if (cleanPath === '/pricing') {
    view = <PricingPage />;
  } else if (cleanPath === '/dashboard') {
    view = <CustomerDashboardPage />;
  } else if (cleanPath === '/sales') {
    view = <SalesCrmPage />;
  } else if (
    cleanPath === '/about' ||
    cleanPath === '/contact' ||
    cleanPath === '/privacy' ||
    cleanPath === '/terms' ||
    cleanPath === '/listing-methodology'
  ) {
    view = <InfoPage pageKey={segments[0] as 'about' | 'contact' | 'privacy' | 'terms' | 'listing-methodology'} />;
  } else {
    view = (
      <div className="max-w-[700px] mx-auto px-4 sm:px-6 py-20 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Page Not Found</h1>
        <p className="mt-2 text-sm text-slate-600">
          The SiteWorks route <span className="font-mono">{cleanPath}</span> does not exist.
        </p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="mt-5 px-4 py-2 bg-[#0F3D91] text-white text-xs font-medium rounded-md cursor-pointer"
        >
          Return to SiteWorks Home
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FA] text-[#0F172A]">
      <SiteHeader />
      <div className="flex-1">{view}</div>
      <SiteFooter />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <SiteWorksRouter />
    </AppProvider>
  );
}
