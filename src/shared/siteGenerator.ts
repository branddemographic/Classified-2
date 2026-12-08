import {
  AnimationPersonality,
  ArchetypeId,
  BusinessRecord,
  CategorySlug,
  SiteGenerationConfig,
  getCityForTerritory,
} from './types.ts';

export interface ArchetypeSpec {
  id: ArchetypeId;
  label: string;
  layoutStyle: 'editorial-split' | 'full-bleed-band' | 'asymmetric-grid' | 'classic-column';
  description: string;
}

export const ARCHETYPES: ArchetypeSpec[] = [
  { id: 'atelier-editorial', label: 'Atelier Editorial', layoutStyle: 'editorial-split', description: 'Refined serif-and-sans split hero with clean architectural proportions.' },
  { id: 'heritage-craft', label: 'Heritage Craft', layoutStyle: 'classic-column', description: 'Traditional British trade presentation with warm stone surfaces and guarantee ledger.' },
  { id: 'london-grid', label: 'London Grid', layoutStyle: 'asymmetric-grid', description: 'Structured multi-column grid tailored for rapid service scanning.' },
  { id: 'civic-assurance', label: 'Civic Assurance', layoutStyle: 'full-bleed-band', description: 'High-contrast compliance-led hero highlighting insurance and local coverage.' },
  { id: 'architectural-studio', label: 'Architectural Studio', layoutStyle: 'editorial-split', description: 'Minimalist monochrome layout with sharp hairline dividers and generous whitespace.' },
  { id: 'trade-guild', label: 'Trade Guild', layoutStyle: 'classic-column', description: 'Structured trade credentials, clear pricing steps, and direct call banner.' },
  { id: 'modern-folio', label: 'Modern Folio', layoutStyle: 'asymmetric-grid', description: 'Visual craftsmanship showcase with project notes and direct WhatsApp action.' },
  { id: 'technical-precision', label: 'Technical Precision', layoutStyle: 'full-bleed-band', description: 'Diagnostic-first layout with tabular service specifications and SLA times.' },
  { id: 'residential-bespoke', label: 'Residential Bespoke', layoutStyle: 'editorial-split', description: 'Prime residential tone built for Kensington, Chelsea, and Mayfair homeowners.' },
  { id: 'urban-utility', label: 'Urban Utility', layoutStyle: 'asymmetric-grid', description: 'Direct emergency & routine response structure with immediate phone action.' },
  { id: 'conservatory-classic', label: 'Conservatory Classic', layoutStyle: 'classic-column', description: 'Understated heritage typography with natural botanical and stone accents.' },
  { id: 'rapid-response', label: 'Rapid Response', layoutStyle: 'full-bleed-band', description: 'Conversion-focused local layout with prominent borough coverage strip.' },
];

export const HERO_TREATMENTS = [
  'Split 50/50 Editorial Frame',
  'Full-Width Architectural Banner with Scrim',
  'Asymmetric Left Headline & Right Offset Photo',
  'Minimalist Typographic Statement + Bottom Image Strip',
  'Contained Card Frame with Borough Coverage Summary',
  'Compact Direct-Call Header + Service Matrix',
  'Tall Portrait Showcase with Sticky Contact Anchor',
  'Clean Light Surface with Framed Trade Photography',
];

export const NAV_TREATMENTS = [
  'Single-Line Classic Right CTA',
  'Centered Wordmark with Split Links',
  'Bordered Top Utility Strip + Clean Nav',
  'Minimalist Transparent Over Hero',
  'Structured Borough Header with Phone Action',
  'Compact Fixed Anchor Header',
];

export const TYPOGRAPHY_PAIRINGS = [
  { id: 1, name: 'Bricolage + DM Sans', headingClass: 'font-display', bodyClass: 'font-sans' },
  { id: 2, name: 'Fraunces + DM Sans', headingClass: 'font-serif-editorial', bodyClass: 'font-sans' },
  { id: 3, name: 'Architectural Tight Sans', headingClass: 'font-display tracking-tight', bodyClass: 'font-sans' },
  { id: 4, name: 'Editorial Serif Authority', headingClass: 'font-serif-editorial tracking-tight', bodyClass: 'font-sans' },
  { id: 5, name: 'Civic Mono + Sans', headingClass: 'font-display', bodyClass: 'font-sans' },
  { id: 6, name: 'Heritage Book Serif', headingClass: 'font-serif-editorial font-medium', bodyClass: 'font-sans' },
  { id: 7, name: 'Modernist Clean', headingClass: 'font-display font-semibold', bodyClass: 'font-sans' },
  { id: 8, name: 'Technical Precision', headingClass: 'font-display tracking-tight', bodyClass: 'font-sans' },
  { id: 9, name: 'Residential Classic', headingClass: 'font-serif-editorial', bodyClass: 'font-sans' },
  { id: 10, name: 'London Broadsheet', headingClass: 'font-serif-editorial font-semibold', bodyClass: 'font-sans' },
];

export interface ColourSystemSpec {
  id: number;
  name: string;
  bg: string;
  surface: string;
  ink: string;
  muted: string;
  accent: string;
  accentText: string;
  border: string;
  darkHero: boolean;
}

export const COLOUR_SYSTEMS: ColourSystemSpec[] = [
  { id: 1, name: 'Kensington Stone & Cobalt', bg: '#F8F9FA', surface: '#FFFFFF', ink: '#0F172A', muted: '#475569', accent: '#0F3D91', accentText: '#FFFFFF', border: '#E2E8F0', darkHero: false },
  { id: 2, name: 'Mayfair Obsidian & Brass', bg: '#0E1116', surface: '#161B22', ink: '#F8FAFC', muted: '#94A3B8', accent: '#C89B3C', accentText: '#0E1116', border: '#27303F', darkHero: true },
  { id: 3, name: 'Hampstead Sage & Slate', bg: '#F6F8F6', surface: '#FFFFFF', ink: '#14221B', muted: '#475A50', accent: '#1F5E3B', accentText: '#FFFFFF', border: '#D9E2DC', darkHero: false },
  { id: 4, name: 'Chelsea Limestone & Navy', bg: '#FAF9F6', surface: '#FFFFFF', ink: '#101828', muted: '#475467', accent: '#1D3557', accentText: '#FFFFFF', border: '#E4E7EC', darkHero: false },
  { id: 5, name: 'Richmond River & Charcoal', bg: '#F4F6F8', surface: '#FFFFFF', ink: '#18181B', muted: '#52525B', accent: '#0369A1', accentText: '#FFFFFF', border: '#E4E4E7', darkHero: false },
  { id: 6, name: 'Belgravia Ivory & Oxblood', bg: '#FAF8F5', surface: '#FFFFFF', ink: '#1C1917', muted: '#57534E', accent: '#7F1D1D', accentText: '#FFFFFF', border: '#E7E5E4', darkHero: false },
  { id: 7, name: 'Harrow Brick & Graphite', bg: '#F7F7F7', surface: '#FFFFFF', ink: '#111827', muted: '#4B5563', accent: '#9A3412', accentText: '#FFFFFF', border: '#E5E7EB', darkHero: false },
  { id: 8, name: 'Thames Midnight & Steel', bg: '#0F172A', surface: '#1E293B', ink: '#F1F5F9', muted: '#94A3B8', accent: '#38BDF8', accentText: '#0F172A', border: '#334155', darkHero: true },
  { id: 9, name: 'Chiswick Linen & Pine', bg: '#F8F9F7', surface: '#FFFFFF', ink: '#1A202C', muted: '#4A5568', accent: '#166534', accentText: '#FFFFFF', border: '#E2E8F0', darkHero: false },
  { id: 10, name: 'Knightsbridge Pearl & Ink', bg: '#FFFFFF', surface: '#F8FAFC', ink: '#09090B', muted: '#52525B', accent: '#18181B', accentText: '#FFFFFF', border: '#E4E4E7', darkHero: false },
  { id: 11, name: 'Wimbledon Lawn & Copper', bg: '#F9FAF9', surface: '#FFFFFF', ink: '#111827', muted: '#4B5563', accent: '#B45309', accentText: '#FFFFFF', border: '#E5E7EB', darkHero: false },
  { id: 12, name: 'Westminster Slate & Indigo', bg: '#F1F5F9', surface: '#FFFFFF', ink: '#0F172A', muted: '#475569', accent: '#3730A3', accentText: '#FFFFFF', border: '#CBD5E1', darkHero: false },
];

export const SERVICE_DESIGNS = [
  'Numbered Editorial List',
  'Two-Column Spec Grid',
  'Structured Scope Matrix',
  'Compact Trade Checklist',
  'Split Category Index',
  'Architectural Hairline Rows',
  'Three-Tier Service Index',
  'Direct Problem-to-Fix Table',
];

export const GALLERY_TREATMENTS = [
  'Primary Feature + Two Detail Captions',
  'Asymmetric 2:1 Craft Frame',
  'Documentary Wide Strip',
  'Framed Blueprint & Photo Pair',
  'Minimalist Single Architectural Shot',
  'Side-by-Side Trade Proof',
];

export const CONTACT_DESIGNS = [
  'Split Direct Call + Quote Form',
  'Centered Enquiry Sheet',
  'Dark Contrast Action Footer',
  'Two-Step Borough Request',
  'Compact Phone & WhatsApp Card',
];

export const ANIMATION_PERSONALITIES: AnimationPersonality[] = [
  'restrained',
  'polished',
  'dynamic',
  'cinematic',
];

export const TRADE_IMAGE_PATHS: Record<CategorySlug, string> = {
  plumbers: '/src/assets/images/trade_plumbers_craft_1796737689737.jpg',
  electricians: '/src/assets/images/trade_electricians_craft_1796737690077.jpg',
  builders: '/src/assets/images/trade_builders_craft_1796737689667.jpg',
  roofers: '/src/assets/images/trade_builders_craft_1796737689667.jpg',
  landscapers: '/src/assets/images/trade_landscapers_craft_1796737694256.jpg',
};

export const HERO_FALLBACK_IMAGE = '/src/assets/images/hero_london_street_1796737688763.jpg';

const TRADE_CONTENT_PACKS: Record<
  CategorySlug,
  {
    services: { title: string; summary: string }[];
    guarantees: string[];
    galleryCaptions: string[];
  }
> = {
  plumbers: {
    services: [
      { title: 'Boiler Servicing & Diagnostics', summary: 'Annual safety inspections, fault-finding, and high-efficiency condensing boiler replacements.' },
      { title: 'Unvented Cylinders & Pressurised Systems', summary: 'Specification, balancing, and maintenance for multi-bathroom London residences.' },
      { title: 'Leak Detection & Copper Pipework', summary: 'Non-invasive trace and repair for concealed risers, manifolds, and stopcocks.' },
      { title: 'Bathroom & Hydronic Underfloor Heating', summary: 'First-fix and second-fix plumbing with neatly manifolded heating zones.' },
    ],
    guarantees: [
      'Written quotation confirmed before any non-emergency work begins',
      'Clean work-area protection on hardwood, stone, and tiled floors',
      'Direct contact with a qualified London heating and plumbing engineer',
    ],
    galleryCaptions: [
      'Precision copper manifold and primary pipework installation',
      'London residential utility plant room commissioning',
    ],
  },
  electricians: {
    services: [
      { title: 'EICR Landlord & Homebuyer Testing', summary: 'Thorough electrical installation condition reports with clear remedial scheduling.' },
      { title: 'Consumer Unit & RCBO Upgrades', summary: '18th Edition metal-clad distribution boards with surge protection devices.' },
      { title: 'Architectural Lighting & Switchgear', summary: 'Dimmable circuits, brass plate installations, and garden power distribution.' },
      { title: 'Full & Partial Period Rewiring', summary: 'Sympathetic containment and testing for Victorian and Georgian properties.' },
    ],
    guarantees: [
      'Work tested and certified to BS 7671 wiring regulations',
      'Clear itemised testing schedules supplied on completion',
      'Punctual arrival windows across our listed London service areas',
    ],
    galleryCaptions: [
      'Architectural brass plate switchgear and corridor lighting',
      'Finished residential electrical circuit commissioning',
    ],
  },
  builders: {
    services: [
      { title: 'Side-Return & Rear Extensions', summary: 'Structural steelwork, brickwork matching, and full internal shell-and-core delivery.' },
      { title: 'Internal Structural Alterations', summary: 'Load-bearing wall removals, RSJ installations, and building-control sign-off.' },
      { title: 'Period Facade & Brick Restoration', summary: 'London-stock brickwork repointing, sash reveals, and lime mortar repairs.' },
      { title: 'Full Home Refurbishments', summary: 'Sequenced carpentry, plastering, joinery, and final decorating management.' },
    ],
    guarantees: [
      'Staged milestone schedule with transparent progress check-ins',
      'Dedicated site supervision and tidy daily close-down',
      'Public liability cover and documented structural sign-offs',
    ],
    galleryCaptions: [
      'Restored London-stock brick terrace facade and dormer window',
      'Completed exterior masonry and joinery detailing',
    ],
  },
  roofers: {
    services: [
      { title: 'Natural Welsh Slate & Clay Tiling', summary: 'Sympathetic re-roofing and slipped-slate replacement for period terraces.' },
      { title: 'Code 4 & 5 Leadwork & Flashings', summary: 'Box gutters, valleys, dormers, and chimney aprons dressed to LSA standards.' },
      { title: 'Warm Flat Roof Systems', summary: 'EPDM, GRP fibreglass, and insulated torch-on membranes for rear extensions.' },
      { title: 'Chimney Repointing & Lead Soakers', summary: 'Flaunching repairs, pot seating, and moisture-barrier inspection.' },
    ],
    guarantees: [
      'Before-and-after photographic inspection provided from roof level',
      'Written scope detailing materials, underlay, and lead weights',
      'Prompt weatherproofing response across West and North West London',
    ],
    galleryCaptions: [
      'Finished slate roof dormer and lead flashing detail',
      'Residential terrace roof maintenance and parapet masonry',
    ],
  },
  landscapers: {
    services: [
      { title: 'Yorkstone & Porcelain Paving', summary: 'Precision-laid terraces with recessed drainage channels and crisp pointing.' },
      { title: 'Courtyard Planting & Screening', summary: 'Structured evergreen hedging, specimen trees, and layered seasonal borders.' },
      { title: 'Architectural Timber & Pergolas', summary: 'Bespoke western red cedar screens, planters, and garden seating.' },
      { title: 'Sub-Base Drainage & Irrigation', summary: 'Soakaways, French drains, and discreet drip-line watering zones.' },
    ],
    guarantees: [
      'Clear ground-preparation depths and mortar specification before starting',
      'Clean access protection through internal townhouse hallways when required',
      'Sourced nursery stock suited to London microclimates and shade',
    ],
    galleryCaptions: [
      'Yorkstone courtyard paving, evergreen hedging, and timber pergola',
      'Established residential townhouse garden in London',
    ],
  },
};

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function generateSiteConfigForBusiness(
  business: BusinessRecord,
  existingConfigsInSameTerritoryAndCategory: SiteGenerationConfig[],
  customOverrides?: Partial<SiteGenerationConfig>
): SiteGenerationConfig {
  const usedArchetypes = new Set(existingConfigsInSameTerritoryAndCategory.map((c) => c.archetype));
  const seed = hashSeed(business.id + business.slug);

  // Strict non-collision rule: direct competitors in same territory & category must not receive the same archetype
  let chosenArchetype = ARCHETYPES[seed % ARCHETYPES.length].id;
  if (usedArchetypes.has(chosenArchetype)) {
    const available = ARCHETYPES.find((a) => !usedArchetypes.has(a.id));
    if (available) {
      chosenArchetype = available.id;
    }
  }

  const pack = TRADE_CONTENT_PACKS[business.category];
  const areaLabel = business.operatingAddress.town;
  const cityMeta = getCityForTerritory(business.primaryTerritory);
  const categorySing = business.category.slice(0, -1); // plumber, electrician, builder, roofer, landscaper
  const categoryTitle = categorySing.charAt(0).toUpperCase() + categorySing.slice(1);

  const now = new Date();
  const reservation = new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000); // 10 days genuine reservation window

  const base: SiteGenerationConfig = {
    id: `site_${business.id}`,
    businessId: business.id,
    versionId: `ver_${business.id.slice(-6)}_${(seed % 900) + 100}`,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    archetype: chosenArchetype,
    heroTreatment: (seed % 8) + 1,
    navTreatment: ((seed >> 2) % 6) + 1,
    typographyPairing: ((seed >> 3) % 10) + 1,
    colourSystem: ((seed >> 4) % 12) + 1,
    serviceSectionDesign: ((seed >> 5) % 8) + 1,
    galleryTreatment: ((seed >> 6) % 6) + 1,
    contactSectionDesign: ((seed >> 7) % 5) + 1,
    animationPersonality: ANIMATION_PERSONALITIES[seed % ANIMATION_PERSONALITIES.length],
    headline: `${categoryTitle} services across ${areaLabel} and ${cityMeta?.name || 'the surrounding area'}`,
    subheadline: `${business.name} operates from ${business.operatingAddress.town} (${business.operatingAddress.postcode}), serving residential and commercial clients across ${business.serviceAreas.length} local service ${business.serviceAreas.length === 1 ? 'area' : 'areas'}.`,
    aboutText:
      business.description ||
      `${business.name} provides practical, cleanly executed ${business.category} work from our base in ${business.operatingAddress.town}. Quotations are agreed clearly in advance and carried out with full respect for your property.`,
    serviceItems: pack.services,
    guaranteePoints: pack.guarantees,
    galleryCaptions: pack.galleryCaptions,
    reservationExpiresAt: reservation.toISOString(),
    published: business.websiteStatus === 'live',
  };

  return {
    ...base,
    ...customOverrides,
    archetype:
      customOverrides?.archetype && !usedArchetypes.has(customOverrides.archetype)
        ? customOverrides.archetype
        : base.archetype,
  };
}
