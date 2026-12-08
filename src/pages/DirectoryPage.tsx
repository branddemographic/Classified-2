import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Globe, MapPin, Phone, Search, ShieldAlert } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import {
  BusinessRecord,
  CATEGORIES,
  CITIES,
  CategorySlug,
  CitySlug,
  TERRITORIES,
  TerritorySlug,
  getTerritoriesForCity,
} from '../shared/types.ts';

interface DirectoryPageProps {
  citySlug?: string;
  areaSlug?: string;
  categorySlug?: string;
}

type PublicBusiness = Omit<BusinessRecord, 'assignedSalespersonId' | 'ownerUserId' | 'ownerName' | 'siteConfigId' | 'suppressionStatus'>;

export function DirectoryPage({ citySlug, areaSlug, categorySlug }: DirectoryPageProps) {
  const { navigate } = useApp();
  const urlParams = new URLSearchParams(window.location.search);
  const initialQ = urlParams.get('q') || '';
  const initialCategoryQuery = urlParams.get('category') || '';

  const [city, setCity] = useState<string>(citySlug || 'all');
  const [territory, setTerritory] = useState<string>(areaSlug || 'all');
  const [category, setCategory] = useState<string>(categorySlug || initialCategoryQuery || 'all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [q, setQ] = useState<string>(initialQ);
  const [page, setPage] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<PublicBusiness[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);

  useEffect(() => {
    setCity(citySlug || 'all');
    setTerritory(areaSlug || 'all');
    setCategory(categorySlug || new URLSearchParams(window.location.search).get('category') || 'all');
    setPage(1);
  }, [citySlug, areaSlug, categorySlug]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    const params = new URLSearchParams();
    if (city !== 'all') params.set('city', city);
    if (territory !== 'all') params.set('territory', territory);
    if (category !== 'all') params.set('category', category);
    if (statusFilter !== 'all') params.set('status', statusFilter);
    if (q.trim()) params.set('q', q.trim());
    params.set('page', String(page));
    params.set('limit', '18');

    fetch(`/api/directory/listings?${params.toString()}`)
      .then(async (res) => {
        if (!res.ok) throw new Error('Unable to load directory listings');
        return res.json();
      })
      .then((data) => {
        if (!active) return;
        setItems(data.items || []);
        setTotal(data.total || 0);
        setTotalPages(data.totalPages || 1);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Error loading listings');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [city, territory, category, statusFilter, q, page]);

  const activeCityMeta = CITIES.find((c) => c.slug === (city as CitySlug));
  const activeTerritoryMeta = TERRITORIES.find((t) => t.slug === (territory as TerritorySlug));
  const activeCategoryMeta = CATEGORIES.find((c) => c.slug === (category as CategorySlug));

  const subAreasOptions =
    city !== 'all' ? getTerritoriesForCity(city as CitySlug) : TERRITORIES;

  const pageTitle = activeCategoryMeta && activeTerritoryMeta
    ? `${activeCategoryMeta.name} in ${activeTerritoryMeta.name}, ${activeTerritoryMeta.cityName}`
    : activeTerritoryMeta
      ? `${activeTerritoryMeta.name} Local Businesses (${activeTerritoryMeta.cityName})`
      : activeCityMeta
        ? `${activeCityMeta.name} Business Directory`
        : 'UK Business Directory';

  const handleCitySwitch = (nextCity: string) => {
    setPage(1);
    if (nextCity === 'all') {
      navigate('/locations');
    } else {
      navigate(`/${nextCity}`);
    }
  };

  const handleTerritorySwitch = (nextArea: string) => {
    setPage(1);
    const effectiveCity =
      nextArea !== 'all'
        ? TERRITORIES.find((t) => t.slug === nextArea)?.citySlug || city
        : city;

    if (nextArea === 'all') {
      navigate(effectiveCity !== 'all' ? `/${effectiveCity}` : '/locations');
    } else if (category !== 'all') {
      navigate(`/${effectiveCity}/${nextArea}/${category}`);
    } else {
      navigate(`/${effectiveCity}/${nextArea}`);
    }
  };

  const handleCategorySwitch = (nextCat: string) => {
    setPage(1);
    if (territory === 'all') {
      setCategory(nextCat);
    } else {
      const effectiveCity =
        TERRITORIES.find((t) => t.slug === territory)?.citySlug || (city !== 'all' ? city : 'london');
      if (nextCat === 'all') {
        navigate(`/${effectiveCity}/${territory}`);
      } else {
        navigate(`/${effectiveCity}/${territory}/${nextCat}`);
      }
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10">
      {/* Breadcrumb & Header */}
      <div className="mb-8">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-2">
          <button type="button" onClick={() => navigate('/')} className="hover:text-slate-900 cursor-pointer">
            SiteWorks
          </button>
          <span aria-hidden="true">/</span>
          <button type="button" onClick={() => navigate('/locations')} className="hover:text-slate-900 cursor-pointer">
            Locations
          </button>
          {activeCityMeta && (
            <>
              <span aria-hidden="true">/</span>
              <button
                type="button"
                onClick={() => navigate(`/${activeCityMeta.slug}`)}
                className="hover:text-slate-900 cursor-pointer"
              >
                {activeCityMeta.name}
              </button>
            </>
          )}
          {activeTerritoryMeta && (
            <>
              <span aria-hidden="true">/</span>
              <button
                type="button"
                onClick={() => navigate(`/${activeTerritoryMeta.citySlug}/${activeTerritoryMeta.slug}`)}
                className="hover:text-slate-900 cursor-pointer"
              >
                {activeTerritoryMeta.name}
              </button>
            </>
          )}
          {activeCategoryMeta && (
            <>
              <span aria-hidden="true">/</span>
              <span className="text-slate-900 font-medium">{activeCategoryMeta.name}</span>
            </>
          )}
        </div>

        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
          {pageTitle}
        </h1>
        <p className="mt-2 text-sm text-slate-600 max-w-2xl">
          {activeTerritoryMeta
            ? `${activeTerritoryMeta.borough} (${activeTerritoryMeta.postcodePrefix}) — ${activeTerritoryMeta.summary}`
            : activeCityMeta
              ? `${activeCityMeta.region} (${activeCityMeta.postcodeArea}) — ${activeCityMeta.summary}`
              : 'Browse local trades across major UK cities and local sub-areas. Unclaimed profiles do not imply endorsement by the business.'}
        </p>

        {/* Quick Sub-Area Drill-Down Chips when viewing a City */}
        {activeCityMeta && !activeTerritoryMeta && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500 mr-1">Drill down to sub-area:</span>
            {subAreasOptions.map((sub) => (
              <button
                key={sub.slug}
                type="button"
                onClick={() => navigate(`/${activeCityMeta.slug}/${sub.slug}`)}
                className="px-3 py-1.5 bg-white border border-slate-300 hover:border-[#0F3D91] text-xs font-medium text-slate-800 rounded-md cursor-pointer transition-colors"
              >
                {sub.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 mb-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Search business name or postcode..."
              className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-md text-sm text-slate-900"
            />
          </div>
          <div className="md:col-span-3">
            <select
              aria-label="Filter by Major City"
              value={city}
              onChange={(e) => handleCitySwitch(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm text-slate-900 bg-white"
            >
              <option value="all">All UK Cities &amp; Regions</option>
              {CITIES.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name} ({c.region})
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
            <select
              aria-label="Filter by Sub-Area"
              value={territory}
              onChange={(e) => handleTerritorySwitch(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm text-slate-900 bg-white"
            >
              <option value="all">
                {activeCityMeta ? `All ${activeCityMeta.name} Sub-Areas` : 'All Sub-Areas'}
              </option>
              {subAreasOptions.map((t) => (
                <option key={t.slug} value={t.slug}>
                  {t.name} ({t.postcodePrefix})
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <select
              aria-label="Filter by profile status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm text-slate-900 bg-white"
            >
              <option value="all">All States</option>
              <option value="verified">Verified</option>
              <option value="claimed">Claimed</option>
              <option value="unclaimed">Unclaimed</option>
            </select>
          </div>
        </div>

        {/* Category Segmented Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={() => handleCategorySwitch('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              category === 'all'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:text-slate-900'
            }`}
          >
            All Categories
          </button>
          {CATEGORIES.map((c) => (
            <button
              key={c.slug}
              type="button"
              onClick={() => handleCategorySwitch(c.slug)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                category === c.slug
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:text-slate-900'
              }`}
            >
              {c.name}
            </button>
          ))}
          <span className="ml-auto text-xs font-mono tabular-nums text-slate-500">
            {total} matching records
          </span>
        </div>
      </div>

      {/* Results List */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-44 bg-white border border-slate-200 rounded-lg p-5 animate-pulse">
              <div className="h-4 w-2/3 bg-slate-200 rounded mb-3" />
              <div className="h-3 w-1/2 bg-slate-100 rounded mb-6" />
              <div className="h-3 w-full bg-slate-100 rounded" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="p-6 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
          {error}
        </div>
      ) : items.length === 0 ? (
        <div className="p-10 bg-white border border-slate-200 rounded-lg text-center">
          <p className="text-base font-medium text-slate-900">No businesses match those filters.</p>
          <p className="mt-1 text-sm text-slate-600">Try clearing your search query or choosing another sub-area from Locations.</p>
          <button
            type="button"
            onClick={() => {
              setQ('');
              setStatusFilter('all');
              navigate('/locations');
            }}
            className="mt-4 px-4 py-2 bg-[#0F3D91] text-white text-xs font-medium rounded-md cursor-pointer"
          >
            Browse All Locations
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((biz) => {
              const areaNames = biz.serviceAreas
                .map((s) => TERRITORIES.find((t) => t.slug === s)?.name || s)
                .join(', ');
              return (
                <article
                  key={biz.id}
                  className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between hover:border-slate-300 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-2">
                      <span className="capitalize">{biz.category} · {biz.operatingAddress.town}</span>
                      {biz.featured ? (
                        <span className="text-[#0F3D91] font-semibold">Featured placement</span>
                      ) : biz.status === 'verified' ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Verified</span>
                        </span>
                      ) : biz.status === 'claimed' ? (
                        <span className="text-slate-700 font-medium">Claimed</span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-slate-500">
                          <ShieldAlert className="w-3.5 h-3.5" />
                          <span>Unclaimed</span>
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => navigate(`/business/${biz.slug}`)}
                      className="text-left text-lg font-semibold text-slate-900 hover:text-[#0F3D91] transition-colors cursor-pointer"
                    >
                      {biz.name}
                    </button>

                    <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                      <div className="flex items-start gap-2">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                        <span>
                          Base: {biz.operatingAddress.line1}, {biz.operatingAddress.postcode}
                        </span>
                      </div>
                      <div className="text-slate-500">
                        Serves: {areaNames}
                      </div>
                      <div className="flex items-center gap-2 font-mono tabular-nums text-slate-700">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{biz.telephone}</span>
                      </div>
                      {biz.officialWebsite && (
                        <div className="flex items-center gap-2 text-[#0F3D91] truncate">
                          <Globe className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{biz.officialWebsite}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => navigate(`/business/${biz.slug}`)}
                      className="text-xs font-medium text-[#0F3D91] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>View Profile</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    {biz.status === 'unclaimed' && (
                      <button
                        type="button"
                        onClick={() => navigate(`/business/${biz.slug}#claim`)}
                        className="text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                      >
                        Claim business
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="mt-8 flex items-center justify-between border-t border-slate-200 pt-5 text-sm">
              <span className="text-xs text-slate-500 font-mono tabular-nums">
                Page {page} of {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 border border-slate-300 rounded-md text-xs font-medium disabled:opacity-40 cursor-pointer bg-white"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-3 py-1.5 border border-slate-300 rounded-md text-xs font-medium disabled:opacity-40 cursor-pointer bg-white"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
