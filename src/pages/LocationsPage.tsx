import React, { useEffect, useState } from 'react';
import { ArrowRight, ChevronRight, MapPin, Search } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import {
  CATEGORIES,
  CITIES,
  CitySlug,
  TERRITORIES,
  TerritoryMeta,
} from '../shared/types.ts';

interface CityWithSubAreas {
  slug: CitySlug;
  name: string;
  region: string;
  postcodeArea: string;
  launchStatus: 'live' | 'staged';
  summary: string;
  count: number;
  subAreas: Array<TerritoryMeta & { count: number; primaryCount: number }>;
}

export function LocationsPage() {
  const { navigate } = useApp();
  const [cities, setCities] = useState<CityWithSubAreas[]>([]);
  const [selectedCitySlug, setSelectedCitySlug] = useState<CitySlug>('london');
  const [filterText, setFilterText] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/directory/meta')
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.cities)) {
          setCities(d.cities);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const fallbackCities: CityWithSubAreas[] = CITIES.map((c) => ({
    ...c,
    count: 0,
    subAreas: TERRITORIES.filter((t) => t.citySlug === c.slug).map((t) => ({
      ...t,
      count: 0,
      primaryCount: 0,
    })),
  }));

  const cityList = cities.length > 0 ? cities : fallbackCities;
  const q = filterText.trim().toLowerCase();

  // If user searches by sub-area or postcode across all cities, show matching sub-areas directly
  const matchingSubAreas = q
    ? cityList.flatMap((c) =>
        c.subAreas
          .filter(
            (s) =>
              s.name.toLowerCase().includes(q) ||
              s.borough.toLowerCase().includes(q) ||
              s.postcodePrefix.toLowerCase().includes(q) ||
              c.name.toLowerCase().includes(q) ||
              c.region.toLowerCase().includes(q)
          )
          .map((s) => ({ ...s, cityObj: c }))
      )
    : [];

  const activeCity =
    cityList.find((c) => c.slug === selectedCitySlug) || cityList[0];

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Header & Breadcrumb */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-2">
            <button type="button" onClick={() => navigate('/')} className="hover:text-slate-900 cursor-pointer">
              SiteWorks
            </button>
            <span aria-hidden="true">/</span>
            <span className="text-slate-900 font-medium">Browse Locations</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            Choose a Region, City, or Sub-Area
          </h1>
          <p className="mt-2 text-sm text-slate-600 max-w-2xl">
            Start with a major UK city or region below, then drill down to specific sub-areas such as Harrow, Knightsbridge, Didsbury, or Clifton to inspect local trade listings.
          </p>
        </div>

        <div className="w-full lg:w-80 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Filter city, sub-area, or postcode..."
            className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-300 rounded-md text-sm text-slate-900"
          />
        </div>
      </div>

      {/* Direct Sub-Area Search Results when filtering */}
      {q ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">
              Matching Locations ({matchingSubAreas.length})
            </h2>
            <button
              type="button"
              onClick={() => setFilterText('')}
              className="text-xs font-medium text-[#0F3D91] hover:underline cursor-pointer"
            >
              Clear Filter
            </button>
          </div>
          {matchingSubAreas.length === 0 ? (
            <div className="p-8 bg-white border border-slate-200 rounded-lg text-center text-sm text-slate-600">
              No cities or sub-areas matched “{filterText}”.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {matchingSubAreas.map((sub) => (
                <div
                  key={sub.slug}
                  className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>{sub.cityObj.name} · {sub.cityObj.region}</span>
                      <span className="font-mono tabular-nums">{sub.postcodePrefix}</span>
                    </div>
                    <h3 className="mt-1.5 text-lg font-semibold text-slate-900">{sub.name}</h3>
                    <p className="mt-1 text-xs text-slate-600">{sub.summary}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-mono tabular-nums text-slate-500">{sub.count} listings</span>
                    <button
                      type="button"
                      onClick={() => navigate(`/${sub.citySlug}/${sub.slug}`)}
                      className="text-xs font-medium text-[#0F3D91] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>Open {sub.name}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Step 1: Major Cities & Regions Selector */}
          <aside className="lg:col-span-4 space-y-2.5">
            <div className="text-xs font-semibold text-slate-500 px-1 mb-2">
              01. Major Cities &amp; UK Regions
            </div>
            {cityList.map((city) => {
              const selected = activeCity?.slug === city.slug;
              return (
                <button
                  key={city.slug}
                  type="button"
                  onClick={() => setSelectedCitySlug(city.slug)}
                  className={`w-full text-left p-4 rounded-lg border transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                    selected
                      ? 'bg-white border-[#0F3D91] ring-1 ring-[#0F3D91]'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span>{city.region}</span>
                      <span aria-hidden="true">·</span>
                      <span className={city.launchStatus === 'live' ? 'text-emerald-700 font-medium' : 'text-slate-500'}>
                        {city.launchStatus === 'live' ? 'Live launch' : 'Populated'}
                      </span>
                    </div>
                    <div className="mt-1 text-base font-semibold text-slate-900">{city.name}</div>
                    <div className="mt-1 text-xs font-mono tabular-nums text-slate-500">
                      {city.subAreas.length} sub-areas · {loading ? '—' : `${city.count} listings`}
                    </div>
                  </div>
                  <ChevronRight className={`w-4 h-4 shrink-0 ${selected ? 'text-[#0F3D91]' : 'text-slate-400'}`} />
                </button>
              );
            })}
          </aside>

          {/* Step 2: Sub-Areas Drill-Down for Selected City */}
          {activeCity && (
            <main className="lg:col-span-8 space-y-6">
              <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-slate-500">
                    02. Sub-Areas in {activeCity.name} ({activeCity.region})
                  </div>
                  <h2 className="text-2xl font-bold text-slate-900 mt-1">{activeCity.name}</h2>
                  <p className="text-sm text-slate-600 mt-1">{activeCity.summary}</p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(`/${activeCity.slug}`)}
                  className="px-4 py-2.5 bg-[#0F3D91] hover:bg-[#0B2E6E] text-white text-xs font-medium rounded-md whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Browse All {activeCity.name}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {activeCity.subAreas.map((sub) => (
                  <div
                    key={sub.slug}
                    className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between hover:border-slate-300 transition-colors"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                        <span className="font-mono tabular-nums">{sub.postcodePrefix}</span>
                        <span className={sub.launchStatus === 'live' ? 'text-emerald-700 font-medium' : 'text-slate-500'}>
                          {sub.launchStatus === 'live' ? 'Live launch' : 'Populated'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate(`/${activeCity.slug}/${sub.slug}`)}
                        className="mt-1.5 text-left text-lg font-semibold text-slate-900 hover:text-[#0F3D91] cursor-pointer"
                      >
                        {sub.name}
                      </button>
                      <div className="text-xs text-slate-500 mt-0.5">{sub.borough}</div>
                      <p className="mt-2 text-xs text-slate-600 leading-relaxed">{sub.summary}</p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 space-y-2.5">
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-600">
                        {CATEGORIES.map((cat) => (
                          <button
                            key={cat.slug}
                            type="button"
                            onClick={() => navigate(`/${activeCity.slug}/${sub.slug}/${cat.slug}`)}
                            className="hover:text-[#0F3D91] hover:underline cursor-pointer"
                          >
                            {cat.name}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-xs font-mono tabular-nums text-slate-500 inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          <span>{sub.count} listings</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => navigate(`/${activeCity.slug}/${sub.slug}`)}
                          className="text-xs font-medium text-[#0F3D91] hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <span>Browse {sub.name}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </main>
          )}
        </div>
      )}
    </div>
  );
}
