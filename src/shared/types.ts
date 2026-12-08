export type CitySlug =
  | 'london'
  | 'manchester'
  | 'birmingham'
  | 'edinburgh'
  | 'bristol'
  | 'leeds';

export type TerritorySlug =
  | 'harrow'
  | 'knightsbridge'
  | 'kensington'
  | 'chelsea'
  | 'mayfair'
  | 'belgravia'
  | 'hampstead'
  | 'richmond'
  | 'wimbledon'
  | 'chiswick'
  | 'didsbury'
  | 'chorlton'
  | 'altrincham'
  | 'salford-quays'
  | 'edgbaston'
  | 'harborne'
  | 'moseley'
  | 'sutton-coldfield'
  | 'stockbridge'
  | 'morningside'
  | 'new-town'
  | 'leith'
  | 'clifton'
  | 'redland'
  | 'harbourside'
  | 'headingley'
  | 'roundhay'
  | 'chapel-allerton';

export type CategorySlug =
  | 'plumbers'
  | 'electricians'
  | 'builders'
  | 'roofers'
  | 'landscapers';

export type ListingStatus = 'unclaimed' | 'claimed' | 'verified';

export type PackageTier = 'free' | 'sites' | 'leads';

export type PaidPackageId = 'sites' | 'leads' | 'fallback_sites';

export type SuppressionStatus = 'none' | 'tps' | 'ctps' | 'opt_out' | 'removed';

export type WebsiteStatus = 'none' | 'preview_ready' | 'live' | 'suspended';

export type UserRole = 'public' | 'owner' | 'salesperson' | 'support' | 'admin';

export type EventName =
  | 'profile_view'
  | 'claim_link_sent'
  | 'claim_link_opened'
  | 'claim_completed'
  | 'preview_viewed'
  | 'pricing_viewed'
  | 'checkout_started'
  | 'checkout_abandoned'
  | 'checkout_paid'
  | 'checkout_failed'
  | 'checkout_refunded'
  | 'enquiry_submitted'
  | 'call_clicked'
  | 'whatsapp_clicked';

export type CallOutcome =
  | 'answered_interested'
  | 'callback_booked'
  | 'claim_link_sent'
  | 'no_answer'
  | 'gatekeeper'
  | 'not_interested'
  | 'tps_suppressed'
  | 'won';

export interface CityMeta {
  slug: CitySlug;
  name: string;
  region: string;
  postcodeArea: string;
  launchStatus: 'live' | 'staged';
  summary: string;
}

export interface TerritoryMeta {
  slug: TerritorySlug;
  citySlug: CitySlug;
  cityName: string;
  name: string;
  borough: string;
  postcodePrefix: string;
  launchStatus: 'live' | 'staged';
  summary: string;
}

export interface CategoryMeta {
  slug: CategorySlug;
  name: string;
  singular: string;
  description: string;
}

export interface OperatingAddress {
  line1: string;
  town: string;
  postcode: string;
}

export interface DataProvenance {
  source: string;
  retrievedAt: string;
  confidenceNotes: string;
  overriddenFields: string[];
}

export interface BusinessRecord {
  id: string;
  slug: string;
  name: string;
  category: CategorySlug;
  citySlug?: CitySlug;
  primaryTerritory: TerritorySlug;
  serviceAreas: TerritorySlug[];
  operatingAddress: OperatingAddress;
  telephone: string;
  whatsappNumber: string;
  officialWebsite: string | null;
  publicEmail: string | null;
  companyNumber: string | null;
  status: ListingStatus;
  packageTier: PackageTier;
  featured: boolean;
  suppressionStatus: SuppressionStatus;
  provenance: DataProvenance;
  ownerUserId: string | null;
  ownerName: string | null;
  claimedAt: string | null;
  verifiedAt: string | null;
  assignedSalespersonId: string;
  siteConfigId: string | null;
  websiteStatus: WebsiteStatus;
  liveDomain: string | null;
  servicesOffered: string[];
  description: string | null;
}

export type ArchetypeId =
  | 'atelier-editorial'
  | 'heritage-craft'
  | 'london-grid'
  | 'civic-assurance'
  | 'architectural-studio'
  | 'trade-guild'
  | 'modern-folio'
  | 'technical-precision'
  | 'residential-bespoke'
  | 'urban-utility'
  | 'conservatory-classic'
  | 'rapid-response';

export type AnimationPersonality = 'restrained' | 'polished' | 'dynamic' | 'cinematic';

export interface SiteGenerationConfig {
  id: string;
  businessId: string;
  versionId: string;
  createdAt: string;
  updatedAt: string;
  archetype: ArchetypeId;
  heroTreatment: number; // 1..8
  navTreatment: number; // 1..6
  typographyPairing: number; // 1..10
  colourSystem: number; // 1..12
  serviceSectionDesign: number; // 1..8
  galleryTreatment: number; // 1..6
  contactSectionDesign: number; // 1..5
  animationPersonality: AnimationPersonality;
  headline: string;
  subheadline: string;
  aboutText: string;
  serviceItems: { title: string; summary: string }[];
  guaranteePoints: string[];
  galleryCaptions: string[];
  reservationExpiresAt: string;
  published: boolean;
}

export interface ClaimRecord {
  token: string;
  businessId: string;
  createdBySalespersonId: string;
  createdAt: string;
  expiresAt: string;
  status: 'pending' | 'opened' | 'completed' | 'expired' | 'disputed';
  verificationMethod: 'telephone' | 'email' | null;
  verifiedContact: string | null;
  ownerName: string | null;
  authorityConfirmed: boolean;
  termsAcceptedAt: string | null;
  completedAt: string | null;
}

export interface ClaimDispute {
  id: string;
  businessId: string;
  businessName: string;
  claimantName: string;
  claimantEmail: string;
  claimantPhone: string;
  reason: string;
  status: 'open' | 'resolved_upheld' | 'resolved_rejected';
  createdAt: string;
  resolvedAt?: string;
}

export interface CorrectionRequest {
  id: string;
  businessId: string;
  businessName: string;
  requestType: 'correction' | 'removal';
  submitterName: string;
  submitterEmail: string;
  details: string;
  status: 'open' | 'applied' | 'suppressed' | 'dismissed';
  createdAt: string;
  resolvedAt?: string;
}

export interface PackagePricing {
  id: PaidPackageId;
  name: string;
  audience: string;
  setupFeePence: number;
  monthlyFeePence: number;
  minimumTermMonths: number;
  commissionPence: number;
  includes: string[];
  cancellationSummary: string;
}

export interface AgreementRecord {
  id: string;
  businessId: string;
  packageId: PaidPackageId;
  version: string;
  signatoryName: string;
  authorityConfirmed: boolean;
  acceptedAt: string;
  ipAddress: string;
  userAgent: string;
  twelveMonthCommitment: boolean;
  termsSummary: string;
}

export interface CheckoutSession {
  id: string;
  businessId: string;
  claimToken: string | null;
  salespersonId: string;
  packageId: PaidPackageId;
  setupFeePence: number;
  monthlyFeePence: number;
  vatTreatment: 'plus_vat';
  vatRatePercent: number;
  status: 'started' | 'paid' | 'failed' | 'abandoned' | 'refunded';
  agreementId: string | null;
  createdAt: string;
  updatedAt: string;
  failureReason: string | null;
  idempotencyKey: string;
}

export interface SubscriptionRecord {
  id: string;
  businessId: string;
  packageId: PaidPackageId;
  status: 'active' | 'past_due' | 'cancelled' | 'refunded';
  setupFeePence: number;
  monthlyFeePence: number;
  startedAt: string;
  nextBillingAt: string;
  minimumTermEndsAt: string | null;
  cancellationRequestedAt: string | null;
  cancellationReason: string | null;
}

export interface InvoiceRecord {
  id: string;
  businessId: string;
  checkoutId: string;
  receiptNumber: string;
  description: string;
  subtotalPence: number;
  vatPence: number;
  totalPence: number;
  status: 'paid' | 'failed' | 'refunded';
  issuedAt: string;
  cardLast4: string;
}

export interface CommissionLedgerEntry {
  id: string;
  salespersonId: string;
  salespersonName: string;
  businessId: string;
  businessName: string;
  checkoutId: string;
  packageId: PaidPackageId;
  amountPence: number;
  status: 'pending_clearance' | 'eligible' | 'paid' | 'reversed';
  eligibleAfter: string;
  createdAt: string;
  reversalReason?: string;
}

export interface SalespersonProfile {
  id: string;
  name: string;
  email: string;
  territoryFocus: TerritorySlug[];
}

export interface CallLogEntry {
  id: string;
  businessId: string;
  salespersonId: string;
  salespersonName: string;
  outcome: CallOutcome;
  notes: string;
  followUpDate: string | null;
  createdAt: string;
}

export interface AnalyticsEvent {
  id: string;
  eventType: EventName;
  businessId: string;
  territory: TerritorySlug;
  category: CategorySlug;
  salespersonId: string | null;
  archetype: ArchetypeId | null;
  timestamp: string;
  meta?: Record<string, string | number | boolean>;
}

export interface LeadEnquiry {
  id: string;
  businessId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  postcode: string;
  message: string;
  source: 'directory' | 'website' | 'missed_call_textback';
  status: 'new' | 'contacted' | 'quoted' | 'closed';
  createdAt: string;
}

export interface ContentUpdateRequest {
  id: string;
  businessId: string;
  requestedBy: string;
  title: string;
  details: string;
  status: 'open' | 'in_progress' | 'completed';
  createdAt: string;
}

export interface BusinessAsset {
  id: string;
  businessId: string;
  kind: 'logo' | 'photo' | 'document';
  filename: string;
  caption: string;
  uploadedAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorRole: UserRole;
  action: string;
  entityType: string;
  entityId: string;
  changes: Record<string, unknown>;
  timestamp: string;
}

export const CITIES: CityMeta[] = [
  {
    slug: 'london',
    name: 'London',
    region: 'Greater London',
    postcodeArea: 'HA · SW · W · NW · TW',
    launchStatus: 'live',
    summary: 'Primary launch city covering ten residential sub-areas starting with Harrow.',
  },
  {
    slug: 'manchester',
    name: 'Manchester',
    region: 'North West England',
    postcodeArea: 'M20 · M21 · WA14 · M50',
    launchStatus: 'staged',
    summary: 'Greater Manchester residential corridors across South Manchester and Salford Quays.',
  },
  {
    slug: 'birmingham',
    name: 'Birmingham',
    region: 'West Midlands',
    postcodeArea: 'B15 · B17 · B13 · B73',
    launchStatus: 'staged',
    summary: 'Edgbaston, Harborne, Moseley, and Sutton Coldfield residential specialists.',
  },
  {
    slug: 'edinburgh',
    name: 'Edinburgh',
    region: 'Scotland',
    postcodeArea: 'EH3 · EH4 · EH10 · EH6',
    launchStatus: 'staged',
    summary: 'Stone tenement and townhouse trades across Stockbridge, Morningside, New Town, and Leith.',
  },
  {
    slug: 'bristol',
    name: 'Bristol',
    region: 'South West England',
    postcodeArea: 'BS8 · BS6 · BS1',
    launchStatus: 'staged',
    summary: 'Clifton, Redland, and Harbourside heritage maintenance and residential contractors.',
  },
  {
    slug: 'leeds',
    name: 'Leeds',
    region: 'Yorkshire',
    postcodeArea: 'LS6 · LS8 · LS7',
    launchStatus: 'staged',
    summary: 'North Leeds residential suburbs including Headingley, Roundhay, and Chapel Allerton.',
  },
];

export const TERRITORIES: TerritoryMeta[] = [
  // London (10 sub-areas)
  { slug: 'harrow', citySlug: 'london', cityName: 'London', name: 'Harrow', borough: 'London Borough of Harrow', postcodePrefix: 'HA1–HA3', launchStatus: 'live', summary: 'Primary launch sub-area covering Harrow-on-the-Hill, Wealdstone, and Pinner borders.' },
  { slug: 'knightsbridge', citySlug: 'london', cityName: 'London', name: 'Knightsbridge', borough: 'Westminster & Kensington', postcodePrefix: 'SW1X / SW7', launchStatus: 'staged', summary: 'Prime residential townhouses and conservation mews properties.' },
  { slug: 'kensington', citySlug: 'london', cityName: 'London', name: 'Kensington', borough: 'Royal Borough of Kensington & Chelsea', postcodePrefix: 'W8 / SW7', launchStatus: 'staged', summary: 'Period stucco terraces, mansion flats, and private estates.' },
  { slug: 'chelsea', citySlug: 'london', cityName: 'London', name: 'Chelsea', borough: 'Royal Borough of Kensington & Chelsea', postcodePrefix: 'SW3 / SW10', launchStatus: 'staged', summary: 'Residential refurbishments, heating specialists, and courtyard gardens.' },
  { slug: 'mayfair', citySlug: 'london', cityName: 'London', name: 'Mayfair', borough: 'City of Westminster', postcodePrefix: 'W1K / W1J', launchStatus: 'staged', summary: 'Heritage buildings, commercial fit-outs, and specialist maintenance.' },
  { slug: 'belgravia', citySlug: 'london', cityName: 'London', name: 'Belgravia', borough: 'City of Westminster', postcodePrefix: 'SW1W / SW1X', launchStatus: 'staged', summary: 'Listed stucco residences requiring compliant conservation trades.' },
  { slug: 'hampstead', citySlug: 'london', cityName: 'London', name: 'Hampstead', borough: 'London Borough of Camden', postcodePrefix: 'NW3', launchStatus: 'staged', summary: 'Heath-side Victorian villas, slate roofing, and landscape architecture.' },
  { slug: 'richmond', citySlug: 'london', cityName: 'London', name: 'Richmond', borough: 'Richmond upon Thames', postcodePrefix: 'TW9 / TW10', launchStatus: 'staged', summary: 'Riverside townhouses, heritage extensions, and established garden trades.' },
  { slug: 'wimbledon', citySlug: 'london', cityName: 'London', name: 'Wimbledon', borough: 'London Borough of Merton', postcodePrefix: 'SW19 / SW20', launchStatus: 'staged', summary: 'Village homes, loft conversions, and modern home energy upgrades.' },
  { slug: 'chiswick', citySlug: 'london', cityName: 'London', name: 'Chiswick', borough: 'London Borough of Hounslow', postcodePrefix: 'W4', launchStatus: 'staged', summary: 'Grove Park and Bedford Park family homes and specialist contractors.' },

  // Manchester (4 sub-areas)
  { slug: 'didsbury', citySlug: 'manchester', cityName: 'Manchester', name: 'Didsbury', borough: 'Manchester City Council', postcodePrefix: 'M20', launchStatus: 'staged', summary: 'East and West Didsbury Victorian homes and modern family extensions.' },
  { slug: 'chorlton', citySlug: 'manchester', cityName: 'Manchester', name: 'Chorlton', borough: 'Manchester City Council', postcodePrefix: 'M21', launchStatus: 'staged', summary: 'Chorlton-cum-Hardy residential plumbing, electrics, and garden design.' },
  { slug: 'altrincham', citySlug: 'manchester', cityName: 'Manchester', name: 'Altrincham', borough: 'Trafford', postcodePrefix: 'WA14 / WA15', launchStatus: 'staged', summary: 'Hale, Bowdon, and Altrincham detached residential properties.' },
  { slug: 'salford-quays', citySlug: 'manchester', cityName: 'Manchester', name: 'Salford Quays', borough: 'City of Salford', postcodePrefix: 'M50', launchStatus: 'staged', summary: 'Waterfront apartments and commercial mechanical services.' },

  // Birmingham (4 sub-areas)
  { slug: 'edgbaston', citySlug: 'birmingham', cityName: 'Birmingham', name: 'Edgbaston', borough: 'Birmingham City Council', postcodePrefix: 'B15', launchStatus: 'staged', summary: 'Calthorpe Estate heritage residences and specialist maintenance.' },
  { slug: 'harborne', citySlug: 'birmingham', cityName: 'Birmingham', name: 'Harborne', borough: 'Birmingham City Council', postcodePrefix: 'B17', launchStatus: 'staged', summary: 'Period terraces, kitchen extensions, and heating specialists.' },
  { slug: 'moseley', citySlug: 'birmingham', cityName: 'Birmingham', name: 'Moseley', borough: 'Birmingham City Council', postcodePrefix: 'B13', launchStatus: 'staged', summary: 'Conservation village homes, slate roofing, and courtyard gardens.' },
  { slug: 'sutton-coldfield', citySlug: 'birmingham', cityName: 'Birmingham', name: 'Sutton Coldfield', borough: 'Royal Town of Sutton Coldfield', postcodePrefix: 'B73 / B74', launchStatus: 'staged', summary: 'Four Oaks and residential refurbishment contractors.' },

  // Edinburgh (4 sub-areas)
  { slug: 'stockbridge', citySlug: 'edinburgh', cityName: 'Edinburgh', name: 'Stockbridge', borough: 'City of Edinburgh', postcodePrefix: 'EH3 / EH4', launchStatus: 'staged', summary: 'Georgian colonies, sash properties, and sandstone conservation.' },
  { slug: 'morningside', citySlug: 'edinburgh', cityName: 'Edinburgh', name: 'Morningside', borough: 'City of Edinburgh', postcodePrefix: 'EH10', launchStatus: 'staged', summary: 'Victorian stone villas, slate roofing, and boiler upgrades.' },
  { slug: 'new-town', citySlug: 'edinburgh', cityName: 'Edinburgh', name: 'New Town', borough: 'City of Edinburgh', postcodePrefix: 'EH2 / EH3', launchStatus: 'staged', summary: 'Listed townhouses requiring heritage plumbing, electrical, and masonry care.' },
  { slug: 'leith', citySlug: 'edinburgh', cityName: 'Edinburgh', name: 'Leith', borough: 'City of Edinburgh', postcodePrefix: 'EH6', launchStatus: 'staged', summary: 'Shore residential conversions and commercial fit-out contractors.' },

  // Bristol (3 sub-areas)
  { slug: 'clifton', citySlug: 'bristol', cityName: 'Bristol', name: 'Clifton', borough: 'Bristol City Council', postcodePrefix: 'BS8', launchStatus: 'staged', summary: 'Georgian crescents, Pennant stone terraces, and heritage trades.' },
  { slug: 'redland', citySlug: 'bristol', cityName: 'Bristol', name: 'Redland', borough: 'Bristol City Council', postcodePrefix: 'BS6', launchStatus: 'staged', summary: 'Edwardian villas, loft conversions, and eco-heating installations.' },
  { slug: 'harbourside', citySlug: 'bristol', cityName: 'Bristol', name: 'Harbourside', borough: 'Bristol City Council', postcodePrefix: 'BS1', launchStatus: 'staged', summary: 'City-centre apartments and commercial property services.' },

  // Leeds (3 sub-areas)
  { slug: 'headingley', citySlug: 'leeds', cityName: 'Leeds', name: 'Headingley', borough: 'Leeds City Council', postcodePrefix: 'LS6', launchStatus: 'staged', summary: 'Headingley and Far Headingley residential maintenance and extensions.' },
  { slug: 'roundhay', citySlug: 'leeds', cityName: 'Leeds', name: 'Roundhay', borough: 'Leeds City Council', postcodePrefix: 'LS8', launchStatus: 'staged', summary: 'Park-side detached homes, stonework, and landscape architecture.' },
  { slug: 'chapel-allerton', citySlug: 'leeds', cityName: 'Leeds', name: 'Chapel Allerton', borough: 'Leeds City Council', postcodePrefix: 'LS7', launchStatus: 'staged', summary: 'Victorian terraces, roofers, and residential electrical contractors.' },
];

export function getTerritoriesForCity(citySlug: CitySlug): TerritoryMeta[] {
  return TERRITORIES.filter((t) => t.citySlug === citySlug);
}

export function getCityForTerritory(territorySlug: TerritorySlug): CityMeta | undefined {
  const t = TERRITORIES.find((item) => item.slug === territorySlug);
  if (!t) return undefined;
  return CITIES.find((c) => c.slug === t.citySlug);
}

export const CATEGORIES: CategoryMeta[] = [
  { slug: 'plumbers', name: 'Plumbers', singular: 'Plumber', description: 'Heating engineers, boiler servicing, leak diagnostics, and bathroom plumbing.' },
  { slug: 'electricians', name: 'Electricians', singular: 'Electrician', description: 'NICEIC/NAPIT wiring, EICR safety certificates, consumer units, and lighting.' },
  { slug: 'builders', name: 'Builders', singular: 'Builder', description: 'Extensions, structural alterations, brickwork restoration, and full refurbishments.' },
  { slug: 'roofers', name: 'Roofers', singular: 'Roofer', description: 'Natural slate, clay tile, leadwork, flat roofs, and chimney repointing.' },
  { slug: 'landscapers', name: 'Landscapers', singular: 'Landscaper', description: 'Yorkstone paving, courtyard planting, garden drainage, and bespoke joinery.' },
];

export const PACKAGES: Record<PaidPackageId, PackagePricing> = {
  sites: {
    id: 'sites',
    name: 'SiteWorks Sites',
    audience: 'For trades wanting a live, managed company website on their own domain',
    setupFeePence: 14900,
    monthlyFeePence: 5900,
    minimumTermMonths: 1,
    commissionPence: 7500,
    includes: [
      'Your prepared website launched on a custom domain',
      'UK hosting, SSL certificate, and ongoing maintenance',
      'Mobile-first pages built for local UK searches',
      'Click-to-call and WhatsApp direct enquiry actions',
      'Enquiry form and basic search analytics setup',
      'Two small content updates included per month',
    ],
    cancellationSummary: 'Rolling monthly service after initial month. Cancel anytime with 30 days notice from your dashboard.',
  },
  leads: {
    id: 'leads',
    name: 'SiteWorks Leads',
    audience: 'For established firms capturing every inbound call and directory enquiry',
    setupFeePence: 19900,
    monthlyFeePence: 9900,
    minimumTermMonths: 1,
    commissionPence: 10000,
    includes: [
      'Everything in SiteWorks Sites',
      'Featured directory placement (clearly labelled Featured)',
      'Dedicated local call tracking number',
      'Automated missed-call text-back within 30 seconds',
      'Central lead inbox with call & enquiry reporting',
      'Google Business Profile alignment & priority updates',
    ],
    cancellationSummary: 'Rolling monthly service after initial month. Cancel anytime with 30 days notice from your dashboard.',
  },
  fallback_sites: {
    id: 'fallback_sites',
    name: 'SiteWorks Sites (Zero-Upfront 12-Month Plan)',
    audience: 'Optional fallback when spreading website launch costs over 12 months',
    setupFeePence: 0,
    monthlyFeePence: 7900,
    minimumTermMonths: 12,
    commissionPence: 5000,
    includes: [
      'Everything in SiteWorks Sites with £0 setup fee',
      'Custom domain connection, SSL, hosting, and maintenance',
      'Two content updates per month included',
      '12-month minimum service commitment',
    ],
    cancellationSummary: 'Genuine 12-month minimum agreement at £79/month (+ VAT). Early termination settles remaining minimum term.',
  },
};

export function formatPence(pence: number): string {
  const pounds = pence / 100;
  return Number.isInteger(pounds) ? `£${pounds.toLocaleString('en-GB')}` : `£${pounds.toFixed(2)}`;
}
