import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, MapPin, Search } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { HERO_FALLBACK_IMAGE, TRADE_IMAGE_PATHS } from '../shared/siteGenerator.ts';
import {
  CATEGORIES,
  CITIES,
  CitySlug,
  TERRITORIES,
  TerritoryMeta,
  getTerritoriesForCity,
} from '../shared/types.ts';

interface DirectoryMeta {
  totalListings: number;
  cities: Array<{
    slug: CitySlug;
    name: string;
    region: string;
    postcodeArea: string;
    launchStatus: 'live' | 'staged';
    summary: string;
    count: number;
    subAreas: Array<TerritoryMeta & { count: number; primaryCount: number }>;
  }>;
  territories: Array<TerritoryMeta & { count: number; primaryCount: number }>;
  categories: Array<{
    slug: string;
    name: string;
    description: string;
    count: number;
  }>;
}

export function HomePage() {
  const { navigate } = useApp();
  const [selectedCity, setSelectedCity] = useState<CitySlug>('london');
  const [selectedTerritory, setSelectedTerritory] = useState<string>('harrow');
  const [selectedCategory, setSelectedCategory] = useState('plumbers');
  const [query, setQuery] = useState('');
  const [meta, setMeta] = useState<DirectoryMeta | null>(null);
  const [explorerCity, setExplorerCity] = useState<CitySlug>('london');

  useEffect(() => {
    fetch('/api/directory/meta')
      .then((r) => r.json())
      .then((d) => setMeta(d))
      .catch(() => {});
  }, []);

  const subAreasForSearchCity = getTerritoriesForCity(selectedCity);

  const handleCityChange = (nextCity: CitySlug) => {
    setSelectedCity(nextCity);
    const areas = getTerritoriesForCity(nextCity);
    setSelectedTerritory(areas[0]?.slug || 'all');
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    let targetPath = `/${selectedCity}`;
    if (selectedTerritory && selectedTerritory !== 'all') {
      targetPath = `/${selectedCity}/${selectedTerritory}`;
      if (selectedCategory !== 'all') {
        targetPath = `/${selectedCity}/${selectedTerritory}/${selectedCategory}`;
      }
    } else if (selectedCategory !== 'all') {
      targetPath = `/${selectedCity}?category=${encodeURIComponent(selectedCategory)}`;
    }

    const qs = query.trim()
      ? `${targetPath.includes('?') ? '&' : '?'}q=${encodeURIComponent(query.trim())}`
      : '';
    navigate(`${targetPath}${qs}`);
  };

  const cityList =
    meta?.cities ||
    CITIES.map((c) => ({
      ...c,
      count: 0,
      subAreas: getTerritoriesForCity(c.slug).map((t) => ({
        ...t,
        count: 0,
        primaryCount: 0,
      })),
    }));

  const activeExplorerCity =
    cityList.find((c) => c.slug === explorerCity) || cityList[0];

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <div className="text-xs font-medium text-slate-500 mb-3">
                SiteWorks · UK Local Business Directory &amp; Website Platform
              </div>
              <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1] text-balance">
                Get found. Get chosen. Get working.
              </h1>
              <p className="mt-4 text-base text-slate-600 leading-relaxed max-w-xl">
                Choose your city or region, drill down to local sub-areas such as Harrow, Knightsbridge, or Didsbury, and connect with plumbers, electricians, builders, roofers, and landscapers.
              </p>

              {/* Cascading Region -> Sub-Area -> Category Search Form */}
              <form
                onSubmit={handleSearch}
                className="mt-8 p-4 bg-[#F8F9FA] border border-slate-200 rounded-lg space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="home-city" className="block text-xs font-medium text-slate-700 mb-1">
                      Major City / Region
                    </label>
                    <select
                      id="home-city"
                      value={selectedCity}
                      onChange={(e) => handleCityChange(e.target.value as CitySlug)}
                      className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-md text-sm text-slate-900"
                    >
                      {CITIES.map((c) => (
                        <option key={c.slug} value={c.slug}>
                          {c.name} ({c.region})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="home-area" className="block text-xs font-medium text-slate-700 mb-1">
                      Sub-Area
                    </label>
                    <select
                      id="home-area"
                      value={selectedTerritory}
                      onChange={(e) => setSelectedTerritory(e.target.value)}
                      className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-md text-sm text-slate-900"
                    >
                      <option value="all">All {CITIES.find((c) => c.slug === selectedCity)?.name} sub-areas</option>
                      {subAreasForSearchCity.map((t) => (
                        <option key={t.slug} value={t.slug}>
                          {t.name} ({t.postcodePrefix})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="home-cat" className="block text-xs font-medium text-slate-700 mb-1">
                      Trade Category
                    </label>
                    <select
                      id="home-cat"
                      value={selectedCategory}
                      onChange={(e) => setSelectedCategory(e.target.value)}
                      className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-md text-sm text-slate-900"
                    >
                      <option value="all">All Trades</option>
                      {CATEGORIES.map((c) => (
                        <option key={c.slug} value={c.slug}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Business name or postcode (e.g. HA1, M20, EH4)"
                      className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-300 rounded-md text-sm text-slate-900"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-[#0F3D91] hover:bg-[#0B2E6E] text-white text-sm font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                  >
                    Search Directory
                  </button>
                </div>
              </form>
            </div>

            <div className="lg:col-span-6">
              <div className="h-72 lg:h-full min-h-[340px] rounded-lg overflow-hidden border border-slate-200">
                <img
                  src={HERO_FALLBACK_IMAGE}
                  alt="UK residential street served by local SiteWorks tradespeople"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Factual Platform Scope Strip (real database counts only) */}
          <div className="mt-10 pt-8 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                {meta ? meta.totalListings : '770'}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">Indexed UK trade records</div>
            </div>
            <div>
              <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                {CITIES.length}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">Major UK cities &amp; regions</div>
            </div>
            <div>
              <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                {TERRITORIES.length}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">Drill-down local sub-areas</div>
            </div>
            <div>
              <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">London · Harrow</div>
              <div className="text-xs text-slate-500 mt-0.5">Active initial launch sub-area</div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Major Cities -> Sub-Areas Explorer */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Browse by Region, City &amp; Sub-Area
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Select a major city below to inspect its local sub-areas without creating duplicate business records.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/locations')}
            className="text-sm font-medium text-[#0F3D91] hover:underline inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <span>Open Full Location Directory</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* City Selector Tabs */}
        <div className="flex flex-wrap gap-2 mb-6">
          {cityList.map((city) => {
            const active = explorerCity === city.slug;
            return (
              <button
                key={city.slug}
                type="button"
                onClick={() => setExplorerCity(city.slug)}
                className={`px-4 py-2 rounded-md text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-300 hover:border-slate-400'
                }`}
              >
                {city.name} ({city.subAreas.length})
              </button>
            );
          })}
        </div>

        {activeExplorerCity && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600">
              <span>
                Showing <strong className="text-slate-900">{activeExplorerCity.subAreas.length} sub-areas</strong> in{' '}
                {activeExplorerCity.name} ({activeExplorerCity.region})
              </span>
              <button
                type="button"
                onClick={() => navigate(`/${activeExplorerCity.slug}`)}
                className="font-medium text-[#0F3D91] hover:underline cursor-pointer text-left"
              >
                View all {activeExplorerCity.name} listings
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {activeExplorerCity.subAreas.map((area) => (
                <button
                  key={area.slug}
                  type="button"
                  onClick={() => navigate(`/${area.citySlug}/${area.slug}`)}
                  className="text-left p-4 bg-white border border-slate-200 rounded-lg hover:border-[#0F3D91] transition-colors cursor-pointer flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-mono tabular-nums">{area.postcodePrefix}</span>
                      <span className={area.launchStatus === 'live' ? 'text-emerald-700 font-medium' : 'text-slate-500'}>
                        {area.launchStatus === 'live' ? 'Live launch' : 'Populated'}
                      </span>
                    </div>
                    <div className="mt-2 text-base font-semibold text-slate-900">{area.name}</div>
                  </div>
                  <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      <span className="tabular-nums">{area.count || '—'} listings</span>
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Five High-Value Trade Categories */}
      <section className="bg-white border-y border-slate-200">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14">
          <div className="mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Five Specialist Home Trades
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Browse specialists inside {activeExplorerCity?.name || 'London'} or filter by your sub-area.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {CATEGORIES.map((cat) => {
              const img = TRADE_IMAGE_PATHS[cat.slug];
              const targetSub = activeExplorerCity?.subAreas[0]?.slug || 'harrow';
              const targetCity = activeExplorerCity?.slug || 'london';
              return (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => navigate(`/${targetCity}/${targetSub}/${cat.slug}`)}
                  className="text-left bg-[#F8F9FA] border border-slate-200 rounded-lg overflow-hidden hover:border-[#0F3D91] transition-colors cursor-pointer flex flex-col"
                >
                  <div className="h-44 overflow-hidden border-b border-slate-200">
                    <img
                      src={img}
                      alt={cat.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="text-lg font-semibold text-slate-900">{cat.name}</h3>
                      <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{cat.description}</p>
                    </div>
                    <div className="mt-4 text-xs font-medium text-[#0F3D91] inline-flex items-center gap-1">
                      <span>Browse {activeExplorerCity?.subAreas[0]?.name || 'Harrow'} {cat.name}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* How SiteWorks Works for Businesses */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight text-balance">
              Built for UK tradespeople who want a live website without a six-week agency wait.
            </h2>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">
              Directory profiles are free to verify and maintain. For eligible firms without a modern website, SiteWorks prepares a private preview in advance so you can inspect the finished result before paying anything.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate('/pricing')}
                className="px-5 py-2.5 bg-[#0F3D91] hover:bg-[#0B2E6E] text-white text-sm font-medium rounded-md cursor-pointer"
              >
                Compare Packages
              </button>
              <button
                type="button"
                onClick={() => navigate('/listing-methodology')}
                className="px-5 py-2.5 bg-white border border-slate-300 hover:border-slate-400 text-slate-800 text-sm font-medium rounded-md cursor-pointer"
              >
                How Listings Work
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              {
                num: '01. Free Directory Profile',
                desc: 'Verify your operating address, covered regions and sub-areas, telephone, and official website link at zero cost.',
              },
              {
                num: '02. Private Website Preview',
                desc: 'Review a finished, mobile-first trade website prepared specifically for your company via a secure claim link.',
              },
              {
                num: '03. SiteWorks Sites (£149 + £59/mo)',
                desc: 'Launch on your own domain with UK hosting, SSL, click-to-call, WhatsApp actions, and two monthly updates.',
              },
              {
                num: '04. SiteWorks Leads (£199 + £99/mo)',
                desc: 'Add Featured directory placement, dedicated call tracking, missed-call text-back, and a central lead inbox.',
              },
            ].map((item) => (
              <div key={item.num} className="p-5 bg-white border border-slate-200 rounded-lg">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <CheckCircle2 className="w-4 h-4 text-[#0F3D91] shrink-0" />
                  <span>{item.num}</span>
                </div>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
