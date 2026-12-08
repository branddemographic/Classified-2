import { generateSiteConfigForBusiness } from '../shared/siteGenerator.ts';
import {
  BusinessRecord,
  CATEGORIES,
  CategorySlug,
  CitySlug,
  ClaimRecord,
  SalespersonProfile,
  SiteGenerationConfig,
  TERRITORIES,
  TerritorySlug,
} from '../shared/types.ts';

export const SEED_SALESPEOPLE: SalespersonProfile[] = [
  {
    id: 'sp_oliver',
    name: 'Oliver Bennett',
    email: 'oliver.bennett@siteworks.co.uk',
    territoryFocus: ['harrow', 'hampstead', 'richmond'],
  },
  {
    id: 'sp_priya',
    name: 'Priya Patel',
    email: 'priya.patel@siteworks.co.uk',
    territoryFocus: ['knightsbridge', 'kensington', 'chelsea'],
  },
  {
    id: 'sp_marcus',
    name: 'Marcus Grant',
    email: 'marcus.grant@siteworks.co.uk',
    territoryFocus: ['mayfair', 'belgravia', 'harrow'],
  },
  {
    id: 'sp_hannah',
    name: 'Hannah Brooks',
    email: 'hannah.brooks@siteworks.co.uk',
    territoryFocus: ['wimbledon', 'chiswick', 'richmond'],
  },
];

const TERRITORY_ADDRESSES: Record<
  TerritorySlug,
  { streets: string[]; postcodes: string[]; neighbours: TerritorySlug[]; dialCode: string }
> = {
  // London
  harrow: {
    streets: ['Station Road', 'College Road', 'High Street', 'Pinner Road', 'Roxborough Avenue', 'St Ann’s Road', 'Kentons Lane', 'Northwick Park Road', 'Sudbury Hill', 'Bessborough Road'],
    postcodes: ['HA1 1AT', 'HA1 2BA', 'HA1 3HP', 'HA1 4ER', 'HA2 0DJ', 'HA2 6QT', 'HA2 8LW', 'HA3 5AG', 'HA3 7NN', 'HA1 1PT'],
    neighbours: ['hampstead', 'chiswick'],
    dialCode: '020',
  },
  knightsbridge: {
    streets: ['Brompton Road', 'Beauchamp Place', 'Hans Crescent', 'Pont Street', 'Walton Street', 'Basil Street', 'Montpelier Street', 'Trevor Square', 'Cheval Place', 'Lennox Gardens'],
    postcodes: ['SW1X 7XL', 'SW3 1NQ', 'SW1X 0NE', 'SW1X 9EH', 'SW3 2JH', 'SW3 1AA', 'SW7 1HH', 'SW7 1DT', 'SW7 1EW', 'SW1X 0DE'],
    neighbours: ['kensington', 'chelsea', 'belgravia'],
    dialCode: '020',
  },
  kensington: {
    streets: ['Kensington High Street', 'Church Street', 'Abingdon Road', 'Gloucester Road', 'Holland Park Avenue', 'Phillimore Gardens', 'Cromwell Road', 'Earls Court Road', 'Stratford Road', 'Campden Hill Road'],
    postcodes: ['W8 4SG', 'W8 4EP', 'W8 6AF', 'SW7 4DN', 'W11 3QX', 'W8 7QE', 'SW7 5BD', 'W8 6ED', 'W8 6QL', 'W8 7BD'],
    neighbours: ['knightsbridge', 'chelsea', 'chiswick'],
    dialCode: '020',
  },
  chelsea: {
    streets: ['King’s Road', 'Fulham Road', 'Sloane Avenue', 'Sydney Street', 'Pavilion Road', 'Cale Street', 'Cheyne Walk', 'Elystan Street', 'Paultons Square', 'Old Church Street'],
    postcodes: ['SW3 4LY', 'SW3 6NR', 'SW3 3DD', 'SW3 6PU', 'SW1X 0AX', 'SW3 3QU', 'SW3 5HS', 'SW3 3NT', 'SW3 5DP', 'SW3 5DQ'],
    neighbours: ['knightsbridge', 'kensington', 'belgravia'],
    dialCode: '020',
  },
  mayfair: {
    streets: ['Mount Street', 'South Audley Street', 'Grosvenor Street', 'Dover Street', 'Curzon Street', 'North Audley Street', 'Shepherd Market', 'Maddox Street', 'Berkeley Square', 'Conduit Street'],
    postcodes: ['W1K 2TH', 'W1K 2PL', 'W1K 4QN', 'W1S 4LU', 'W1J 5HH', 'W1K 6WE', 'W1J 7JY', 'W1S 1PA', 'W1J 6BD', 'W1S 2YJ'],
    neighbours: ['belgravia', 'knightsbridge'],
    dialCode: '020',
  },
  belgravia: {
    streets: ['Elizabeth Street', 'Eaton Square', 'Motcomb Street', 'Ebury Street', 'Pimlico Road', 'Belgrave Square', 'Eccleston Street', 'Chester Square', 'Halkin Street', 'Wilton Crescent'],
    postcodes: ['SW1W 9LY', 'SW1W 9DE', 'SW1X 8LB', 'SW1W 0NY', 'SW1W 8BG', 'SW1X 8HT', 'SW1W 9LX', 'SW1W 9ND', 'SW1X 7DS', 'SW1X 8RN'],
    neighbours: ['knightsbridge', 'chelsea', 'mayfair'],
    dialCode: '020',
  },
  hampstead: {
    streets: ['Hampstead High Street', 'Heath Street', 'Flask Walk', 'Rosslyn Hill', 'South End Road', 'Fitzjohn’s Avenue', 'Belsize Village', 'Haverstock Hill', 'East Heath Road', 'Pond Street'],
    postcodes: ['NW3 1PR', 'NW3 6TP', 'NW3 1EN', 'NW3 1NT', 'NW3 2QB', 'NW3 5NY', 'NW3 4AX', 'NW3 2QU', 'NW3 1AA', 'NW3 2PN'],
    neighbours: ['harrow', 'mayfair'],
    dialCode: '020',
  },
  richmond: {
    streets: ['George Street', 'Hill Rise', 'Kew Road', 'Sheen Road', 'Friars Stile Road', 'Petersham Road', 'Lower Mortlake Road', 'King Street', 'Paradise Road', 'Twickenham Road'],
    postcodes: ['TW9 1JY', 'TW10 6UQ', 'TW9 2NA', 'TW9 1AB', 'TW10 6NE', 'TW10 6UL', 'TW9 2LL', 'TW9 1ND', 'TW9 1SA', 'TW9 2SF'],
    neighbours: ['chiswick', 'wimbledon'],
    dialCode: '020',
  },
  wimbledon: {
    streets: ['Wimbledon Hill Road', 'High Street Wimbledon', 'The Broadway', 'Worple Road', 'Ridgway', 'Haydons Road', 'Kingston Road', 'Coombe Lane', 'Arthur Road', 'Durnsford Road'],
    postcodes: ['SW19 7PA', 'SW19 5EG', 'SW19 1QG', 'SW19 4JS', 'SW19 4QN', 'SW19 8TB', 'SW19 1AD', 'SW20 0LR', 'SW19 8AU', 'SW19 8HP'],
    neighbours: ['richmond', 'chelsea'],
    dialCode: '020',
  },
  chiswick: {
    streets: ['Chiswick High Road', 'Devonshire Road', 'Turnham Green Terrace', 'Fauconberg Road', 'Sutton Court Road', 'Grove Park Road', 'Bath Road', 'Strand on the Green', 'Bedford Corner', 'King Street'],
    postcodes: ['W4 1SY', 'W4 2HD', 'W4 1QP', 'W4 3JZ', 'W4 3JG', 'W4 3RS', 'W4 1LN', 'W4 3PG', 'W4 1LD', 'W4 2AA'],
    neighbours: ['kensington', 'richmond', 'harrow'],
    dialCode: '020',
  },

  // Manchester
  didsbury: {
    streets: ['Wilmslow Road', 'Barlow Moor Road', 'Burton Road', 'Lapwing Lane', 'School Lane'],
    postcodes: ['M20 2RN', 'M20 6TR', 'M20 2EA', 'M20 6WA'],
    neighbours: ['chorlton', 'altrincham'],
    dialCode: '0161',
  },
  chorlton: {
    streets: ['Manchester Road', 'Beech Road', 'Wilbraham Road', 'Barlow Moor Road'],
    postcodes: ['M21 9AN', 'M21 9EG', 'M21 0XY', 'M21 8AA'],
    neighbours: ['didsbury', 'salford-quays'],
    dialCode: '0161',
  },
  altrincham: {
    streets: ['Stamford New Road', 'Ashley Road', 'George Street', 'Regent Road'],
    postcodes: ['WA14 1EJ', 'WA14 2RD', 'WA15 9SU', 'WA14 1RX'],
    neighbours: ['didsbury'],
    dialCode: '0161',
  },
  'salford-quays': {
    streets: ['The Quays', 'Trafford Wharf Road', 'Broadway', 'Ordsall Lane'],
    postcodes: ['M50 3AZ', 'M50 2UW', 'M50 3AB'],
    neighbours: ['chorlton'],
    dialCode: '0161',
  },

  // Birmingham
  edgbaston: {
    streets: ['Hagley Road', 'Harborne Road', 'Calthorpe Road', 'Norfolk Road'],
    postcodes: ['B15 1TR', 'B15 3HE', 'B15 1RP', 'B15 3PS'],
    neighbours: ['harborne', 'moseley'],
    dialCode: '0121',
  },
  harborne: {
    streets: ['Harborne High Street', 'Lordswood Road', 'Station Road', 'Court Oak Road'],
    postcodes: ['B17 9NE', 'B17 9QS', 'B17 0JT', 'B17 9LP'],
    neighbours: ['edgbaston'],
    dialCode: '0121',
  },
  moseley: {
    streets: ['Alcester Road', 'Wake Green Road', 'St Mary’s Row', 'Salisbury Road'],
    postcodes: ['B13 8JP', 'B13 9HB', 'B13 8HW', 'B13 8JU'],
    neighbours: ['edgbaston'],
    dialCode: '0121',
  },
  'sutton-coldfield': {
    streets: ['The Parade', 'Lichfield Road', 'Birmingham Road', 'Rectory Road'],
    postcodes: ['B72 1PD', 'B74 2UH', 'B73 6BA', 'B75 7AL'],
    neighbours: ['edgbaston'],
    dialCode: '0121',
  },

  // Edinburgh
  stockbridge: {
    streets: ['Raeburn Place', 'St Stephen Street', 'Deanhaugh Street', 'Comely Bank Road'],
    postcodes: ['EH4 1HY', 'EH3 5AL', 'EH4 1LU', 'EH4 1DW'],
    neighbours: ['new-town', 'morningside'],
    dialCode: '0131',
  },
  morningside: {
    streets: ['Morningside Road', 'Colinton Road', 'Comiston Road', 'Braid Road'],
    postcodes: ['EH10 4DR', 'EH10 5DH', 'EH10 6AB', 'EH10 6JD'],
    neighbours: ['stockbridge'],
    dialCode: '0131',
  },
  'new-town': {
    streets: ['Queen Street', 'Heriot Row', 'Dundas Street', 'Thistle Street'],
    postcodes: ['EH2 1JX', 'EH3 6HU', 'EH3 6QG', 'EH2 1DF'],
    neighbours: ['stockbridge', 'leith'],
    dialCode: '0131',
  },
  leith: {
    streets: ['Leith Walk', 'The Shore', 'Constitution Street', 'Commercial Street'],
    postcodes: ['EH6 5DT', 'EH6 6QW', 'EH6 7EG', 'EH6 6JA'],
    neighbours: ['new-town'],
    dialCode: '0131',
  },

  // Bristol
  clifton: {
    streets: ['Whiteladies Road', 'Clifton Down Road', 'Regent Street', 'Victoria Square'],
    postcodes: ['BS8 2NH', 'BS8 4AB', 'BS8 4HG', 'BS8 4EU'],
    neighbours: ['redland', 'harbourside'],
    dialCode: '0117',
  },
  redland: {
    streets: ['Redland Road', 'Chandos Road', 'Cotham Hill', 'Coldharbour Road'],
    postcodes: ['BS6 6AG', 'BS6 6PG', 'BS6 6LA', 'BS6 7JR'],
    neighbours: ['clifton'],
    dialCode: '0117',
  },
  harbourside: {
    streets: ['Anchor Road', 'Prince Street', 'Wapping Wharf', 'Millennium Promenade'],
    postcodes: ['BS1 5TT', 'BS1 4PS', 'BS1 6UD', 'BS1 5SZ'],
    neighbours: ['clifton'],
    dialCode: '0117',
  },

  // Leeds
  headingley: {
    streets: ['Otley Road', 'North Lane', 'Shaw Lane', 'St Michael’s Lane'],
    postcodes: ['LS6 3PS', 'LS6 3SJ', 'LS6 2DH', 'LS6 3BR'],
    neighbours: ['roundhay', 'chapel-allerton'],
    dialCode: '0113',
  },
  roundhay: {
    streets: ['Street Lane', 'Lidgett Lane', 'Oakwood Lane', 'Wetherby Road'],
    postcodes: ['LS8 1AP', 'LS8 1JQ', 'LS8 2LA', 'LS8 2JP'],
    neighbours: ['headingley', 'chapel-allerton'],
    dialCode: '0113',
  },
  'chapel-allerton': {
    streets: ['Harrogate Road', 'Stainbeck Lane', 'Chapeltown Road', 'Regent Street'],
    postcodes: ['LS7 4NY', 'LS7 3QY', 'LS7 3DU', 'LS7 4PE'],
    neighbours: ['headingley', 'roundhay'],
    dialCode: '0113',
  },
};

const NAME_PREFIXES = [
  'Thames', 'Crown', 'Albion', 'Weston', 'Regent', 'Sovereign', 'Ashford', 'Oakridge', 'Chiltern', 'Grosvenor',
  'Sterling', 'Bridgewater', 'Camden', 'Vanguard', 'Marlowe', 'Harrington', 'Arundel', 'Cavendish', 'Belgrave', 'Meridian',
];

const CATEGORY_SUFFIXES: Record<CategorySlug, string[]> = {
  plumbers: ['Plumbing & Heating', 'Thermal Services', 'Gas & Plumbing', 'Heating Engineers', 'Pipework & Boilers', 'Plumbing Co.', 'Mechanical Heating', 'Flow & Heat', 'Hydronics', 'Boiler & Bath'],
  electricians: ['Electrical Services', 'Power & Lighting', 'Electrical Contractors', 'Switchgear & Testing', 'Electrics Ltd', 'Circuit Engineering', 'Lighting & Wiring', 'Compliance Electrical', 'Control Electrics', 'Domestic & Commercial Electrical'],
  builders: ['Builders & Contractors', 'Construction', 'Building Works', 'Refurbishments', 'Structural & Build', 'Masonry & Joinery', 'Renovations', 'Property Builders', 'Design & Build', 'Heritage Builders'],
  roofers: ['Roofing & Leadwork', 'Slate & Tile Roofing', 'Roofcraft', 'Roofing Specialists', 'Flat & Pitched Roofing', 'Chimney & Roof Co.', 'Weatherproof Roofing', 'Heritage Roofing', 'Roof Restoration', 'Lead & Slate'],
  landscapers: ['Garden & Landscapes', 'Paving & Planting', 'Landscape Design', 'Courtyard Gardens', 'Stone & Timber Gardens', 'Outdoor Architecture', 'Horticulture & Build', 'Terrace Landscapes', 'Garden Craft', 'Urban Landscapes'],
};

const CATEGORY_SERVICES: Record<CategorySlug, string[]> = {
  plumbers: ['Boiler servicing & diagnostics', 'Unvented hot water cylinders', 'Copper pipework & leak repair', 'Underfloor heating'],
  electricians: ['EICR testing & certification', 'Consumer unit upgrades', 'Architectural lighting', 'Full & partial rewiring'],
  builders: ['Rear & side-return extensions', 'Structural RSJ installations', 'Brickwork & masonry repairs', 'Full property refurbishment'],
  roofers: ['Natural slate & clay tiling', 'Code 4 & 5 leadwork', 'Warm flat roof membranes', 'Chimney repointing'],
  landscapers: ['Yorkstone & porcelain paving', 'Courtyard planting', 'Timber pergolas & screening', 'Garden drainage'],
};

function makeTelephone(dialCode: string, territoryIdx: number, catIdx: number, itemIdx: number): string {
  const blockA = 8100 + territoryIdx * 70 + catIdx * 11 + itemIdx;
  const blockB = 1000 + ((territoryIdx * 313 + catIdx * 97 + itemIdx * 43) % 8900);
  return `${dialCode} ${String(blockA).slice(0, 4)} ${blockB}`;
}

export function buildInitialDataset(): {
  businesses: BusinessRecord[];
  siteConfigs: SiteGenerationConfig[];
  claims: ClaimRecord[];
} {
  const businesses: BusinessRecord[] = [];
  const siteConfigs: SiteGenerationConfig[] = [];
  const claims: ClaimRecord[] = [];
  const retrievedAt = '2026-12-01T09:00:00.000Z';

  TERRITORIES.forEach((territory, tIdx) => {
    const addrPool = TERRITORY_ADDRESSES[territory.slug];
    const itemsPerCategory = territory.citySlug === 'london' ? 10 : 3;

    CATEGORIES.forEach((category, cIdx) => {
      for (let i = 0; i < itemsPerCategory; i++) {
        const prefix = NAME_PREFIXES[(tIdx * 7 + cIdx * 3 + i) % NAME_PREFIXES.length];
        const suffix = CATEGORY_SUFFIXES[category.slug][(i + tIdx) % CATEGORY_SUFFIXES[category.slug].length];
        const localTag = i % 3 === 0 ? `${territory.name} ` : '';
        const name = `${localTag}${prefix} ${suffix}`.trim();
        const slug = `${territory.slug}-${category.slug.slice(0, -1)}-${String(i + 1).padStart(2, '0')}-${prefix.toLowerCase()}`;
        const id = `biz_${territory.slug}_${category.slug}_${String(i + 1).padStart(2, '0')}`;

        const extraArea = addrPool.neighbours[(i + cIdx) % addrPool.neighbours.length];
        const secondExtra = addrPool.neighbours[(i + cIdx + 1) % addrPool.neighbours.length];
        const serviceAreas: TerritorySlug[] = Array.from(
          new Set([territory.slug, extraArea, ...(i % 2 === 0 ? [secondExtra] : [])])
        );

        const hasExistingWeakSite = territory.citySlug === 'london' ? i >= 7 : i === 2;
        const phone = makeTelephone(addrPool.dialCode, tIdx, cIdx, i);
        const whatsapp = `4477009${String(10000 + tIdx * 500 + cIdx * 70 + i)}`;
        const salesperson = SEED_SALESPEOPLE[(tIdx + i) % SEED_SALESPEOPLE.length];

        const business: BusinessRecord = {
          id,
          slug,
          name,
          category: category.slug,
          citySlug: territory.citySlug as CitySlug,
          primaryTerritory: territory.slug,
          serviceAreas,
          operatingAddress: {
            line1: `${14 + i * 7} ${addrPool.streets[i % addrPool.streets.length]}`,
            town: territory.name,
            postcode: addrPool.postcodes[i % addrPool.postcodes.length],
          },
          telephone: phone,
          whatsappNumber: whatsapp,
          officialWebsite: hasExistingWeakSite ? `https://${slug.replace(/-/g, '')}.co.uk` : null,
          publicEmail: `enquiries@${slug.replace(/-/g, '')}.co.uk`,
          companyNumber: i % 2 === 0 ? `${11400200 + tIdx * 1000 + cIdx * 100 + i}` : null,
          status: 'unclaimed',
          packageTier: 'free',
          featured: false,
          suppressionStatus: i === 9 && tIdx === 2 ? 'tps' : 'none',
          provenance: {
            source: 'Companies House & UK Trade Registry Adapter',
            retrievedAt,
            confidenceNotes: hasExistingWeakSite
              ? 'Registered domain present; telephone and operating address verified against public filing.'
              : 'No active company website detected; eligible for private SiteWorks preview preparation.',
            overriddenFields: [],
          },
          ownerUserId: null,
          ownerName: null,
          claimedAt: null,
          verifiedAt: null,
          assignedSalespersonId: salesperson.id,
          siteConfigId: null,
          websiteStatus: 'none',
          liveDomain: null,
          servicesOffered: CATEGORY_SERVICES[category.slug],
          description: null,
        };

        const shouldPrebuild =
          territory.slug === 'harrow' ||
          ((territory.slug === 'knightsbridge' || territory.slug === 'kensington' || territory.slug === 'didsbury') && i < 2);
        if (shouldPrebuild && !business.officialWebsite) {
          const sameBucket = siteConfigs.filter((sc) => {
            const b = businesses.find((item) => item.id === sc.businessId);
            return b && b.primaryTerritory === business.primaryTerritory && b.category === business.category;
          });
          const config = generateSiteConfigForBusiness(business, sameBucket);
          siteConfigs.push(config);
          business.siteConfigId = config.id;
          business.websiteStatus = 'preview_ready';

          const token = `sw-${territory.slug}-${category.slug.slice(0, -1)}-${String(i + 1).padStart(2, '0')}`;
          const now = new Date();
          const expires = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
          claims.push({
            token,
            businessId: business.id,
            createdBySalespersonId: salesperson.id,
            createdAt: now.toISOString(),
            expiresAt: expires.toISOString(),
            status: 'pending',
            verificationMethod: null,
            verifiedContact: null,
            ownerName: null,
            authorityConfirmed: false,
            termsAcceptedAt: null,
            completedAt: null,
          });
        }

        businesses.push(business);
      }
    });
  });

  return { businesses, siteConfigs, claims };
}
