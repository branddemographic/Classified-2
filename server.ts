import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import {
  generateSiteConfigForBusiness,
} from './src/shared/siteGenerator.ts';
import {
  CATEGORIES,
  CITIES,
  CallOutcome,
  CategorySlug,
  CheckoutSession,
  CitySlug,
  PACKAGES,
  PaidPackageId,
  SuppressionStatus,
  TERRITORIES,
  TerritorySlug,
} from './src/shared/types.ts';
import {
  AuthSessionPayload,
  hashPassword,
  signAuthToken,
  signWebhookPayload,
  store,
  verifyAuthToken,
  verifyPassword,
  verifyWebhookSignature,
} from './src/server/store.ts';

dotenv.config();

interface AuthedRequest extends Request {
  auth?: AuthSessionPayload;
}

function sanitizeSafeUrl(url: string | null | undefined): string | null {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function getBearerToken(req: Request): string | undefined {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return undefined;
  return header.slice(7).trim();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const payload = verifyAuthToken(getBearerToken(req));
  if (!payload) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  req.auth = payload;
  next();
}

function requireStaff(req: AuthedRequest, res: Response, next: NextFunction): void {
  const payload = verifyAuthToken(getBearerToken(req));
  if (!payload) {
    res.status(401).json({ error: 'Staff authentication required' });
    return;
  }
  if (payload.role !== 'admin' && payload.role !== 'salesperson' && payload.role !== 'support') {
    res.status(403).json({ error: 'Insufficient permissions for staff console' });
    return;
  }
  req.auth = payload;
  next();
}

function toPublicBusinessView(b: ReturnType<typeof store.getDb>['businesses'][number]) {
  return {
    id: b.id,
    slug: b.slug,
    name: b.name,
    category: b.category,
    primaryTerritory: b.primaryTerritory,
    serviceAreas: b.serviceAreas,
    operatingAddress: b.operatingAddress,
    telephone: b.telephone,
    whatsappNumber: b.whatsappNumber,
    officialWebsite: b.websiteStatus === 'live' && b.liveDomain ? b.liveDomain : b.officialWebsite,
    publicEmail: b.publicEmail,
    companyNumber: b.companyNumber,
    status: b.status,
    packageTier: b.packageTier,
    featured: b.featured,
    websiteStatus: b.websiteStatus === 'live' ? 'live' : 'none',
    liveDomain: b.websiteStatus === 'live' ? b.liveDomain : null,
    servicesOffered: b.servicesOffered,
    description: b.description,
    provenance: {
      source: b.provenance.source,
      retrievedAt: b.provenance.retrievedAt,
    },
  };
}

// Simple in-memory rate limiter for auth & claim verification endpoints
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(key: string, maxRequests = 30, windowMs = 60_000): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || bucket.resetAt < now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= maxRequests) return false;
  bucket.count += 1;
  return true;
}

export async function createServer() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'siteworks', timestamp: new Date().toISOString() });
  });

  // ---------------------------------------------------------------------------
  // PUBLIC DIRECTORY ROUTES
  // ---------------------------------------------------------------------------
  app.get('/api/directory/meta', (_req, res) => {
    const db = store.getDb();
    const visible = db.businesses.filter((b) => b.suppressionStatus !== 'removed');

    const territoryCounts = TERRITORIES.map((t) => ({
      ...t,
      count: visible.filter(
        (b) => b.primaryTerritory === t.slug || b.serviceAreas.includes(t.slug)
      ).length,
      primaryCount: visible.filter((b) => b.primaryTerritory === t.slug).length,
    }));

    const cityCounts = CITIES.map((city) => {
      const subAreas = territoryCounts.filter((t) => t.citySlug === city.slug);
      const subSlugs = new Set(subAreas.map((s) => s.slug));
      return {
        ...city,
        subAreas,
        count: visible.filter(
          (b) =>
            b.citySlug === city.slug ||
            subSlugs.has(b.primaryTerritory) ||
            b.serviceAreas.some((sa) => subSlugs.has(sa))
        ).length,
      };
    });

    const categoryCounts = CATEGORIES.map((c) => ({
      ...c,
      count: visible.filter((b) => b.category === c.slug).length,
    }));

    res.json({
      totalListings: visible.length,
      cities: cityCounts,
      territories: territoryCounts,
      categories: categoryCounts,
    });
  });

  app.get('/api/directory/listings', (req, res) => {
    const db = store.getDb();
    const q = String(req.query.q || '').trim().toLowerCase();
    const city = String(req.query.city || '').trim().toLowerCase();
    const territory = String(req.query.territory || '').trim().toLowerCase();
    const category = String(req.query.category || '').trim().toLowerCase();
    const status = String(req.query.status || '').trim().toLowerCase();
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 20)));

    let items = db.businesses.filter((b) => b.suppressionStatus !== 'removed');

    if (city && city !== 'all') {
      const cityAreaSlugs = new Set(
        TERRITORIES.filter((t) => t.citySlug === (city as CitySlug)).map((t) => t.slug)
      );
      items = items.filter(
        (b) =>
          b.citySlug === city ||
          cityAreaSlugs.has(b.primaryTerritory) ||
          b.serviceAreas.some((sa) => cityAreaSlugs.has(sa))
      );
    }

    if (territory && territory !== 'all') {
      items = items.filter(
        (b) =>
          b.primaryTerritory === territory ||
          b.serviceAreas.includes(territory as TerritorySlug)
      );
    }
    if (category && category !== 'all') {
      items = items.filter((b) => b.category === category);
    }
    if (status && status !== 'all') {
      items = items.filter((b) => b.status === status);
    }
    if (q) {
      items = items.filter(
        (b) =>
          b.name.toLowerCase().includes(q) ||
          b.operatingAddress.town.toLowerCase().includes(q) ||
          b.operatingAddress.postcode.toLowerCase().includes(q) ||
          b.category.toLowerCase().includes(q)
      );
    }

    // Featured (Leads tier) listings appear first when clearly labelled, followed by verified/claimed, then primary territory match
    items.sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      if (territory && territory !== 'all') {
        const aPrimary = a.primaryTerritory === territory ? 1 : 0;
        const bPrimary = b.primaryTerritory === territory ? 1 : 0;
        if (aPrimary !== bPrimary) return bPrimary - aPrimary;
      }
      const rank = { verified: 3, claimed: 2, unclaimed: 1 };
      if (rank[a.status] !== rank[b.status]) return rank[b.status] - rank[a.status];
      return a.name.localeCompare(b.name);
    });

    const total = items.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const offset = (page - 1) * limit;
    const paged = items.slice(offset, offset + limit).map(toPublicBusinessView);

    res.json({
      items: paged,
      total,
      page,
      limit,
      totalPages,
    });
  });

  app.get('/api/directory/business/:slug', (req, res) => {
    const db = store.getDb();
    const business = db.businesses.find(
      (b) => b.slug === req.params.slug && b.suppressionStatus !== 'removed'
    );
    if (!business) {
      res.status(404).json({ error: 'Business profile not found or has been removed.' });
      return;
    }

    store.recordEvent({
      eventType: 'profile_view',
      business,
    });

    const viewsCount = db.events.filter(
      (e) => e.businessId === business.id && e.eventType === 'profile_view'
    ).length;

    res.json({
      business: toPublicBusinessView(business),
      recordedProfileViews: viewsCount,
    });
  });

  app.post('/api/directory/business/:slug/action', (req, res) => {
    const db = store.getDb();
    const business = db.businesses.find(
      (b) => b.slug === req.params.slug && b.suppressionStatus !== 'removed'
    );
    if (!business) {
      res.status(404).json({ error: 'Business not found' });
      return;
    }

    const actionType = String(req.body?.type || '');
    if (actionType === 'call') {
      store.recordEvent({ eventType: 'call_clicked', business });
      res.json({ ok: true });
      return;
    }
    if (actionType === 'whatsapp') {
      store.recordEvent({ eventType: 'whatsapp_clicked', business });
      res.json({ ok: true });
      return;
    }
    if (actionType === 'enquiry') {
      const customerName = String(req.body?.customerName || '').trim();
      const customerPhone = String(req.body?.customerPhone || '').trim();
      const customerEmail = String(req.body?.customerEmail || '').trim();
      const postcode = String(req.body?.postcode || '').trim();
      const message = String(req.body?.message || '').trim();
      const source = req.body?.source === 'website' ? 'website' : 'directory';

      if (!customerName || (!customerPhone && !customerEmail) || !message) {
        res.status(400).json({ error: 'Please supply your name, phone or email, and job details.' });
        return;
      }

      const enquiry = {
        id: `enq_${crypto.randomBytes(5).toString('hex')}`,
        businessId: business.id,
        customerName,
        customerPhone,
        customerEmail,
        postcode,
        message,
        source: source as 'directory' | 'website',
        status: 'new' as const,
        createdAt: new Date().toISOString(),
      };
      db.enquiries.push(enquiry);
      store.recordEvent({
        eventType: 'enquiry_submitted',
        business,
        meta: { source },
      });
      store.save();
      res.json({ ok: true, enquiryId: enquiry.id });
      return;
    }

    res.status(400).json({ error: 'Unsupported action type' });
  });

  app.post('/api/directory/correction', (req, res) => {
    const db = store.getDb();
    const businessId = String(req.body?.businessId || '');
    const requestType = req.body?.requestType === 'removal' ? 'removal' : 'correction';
    const submitterName = String(req.body?.submitterName || '').trim();
    const submitterEmail = String(req.body?.submitterEmail || '').trim();
    const details = String(req.body?.details || '').trim();

    const business = db.businesses.find((b) => b.id === businessId);
    if (!business) {
      res.status(404).json({ error: 'Business not found' });
      return;
    }
    if (!submitterName || !submitterEmail || !details) {
      res.status(400).json({ error: 'Name, email, and details are required.' });
      return;
    }

    const request = {
      id: `cor_${crypto.randomBytes(5).toString('hex')}`,
      businessId: business.id,
      businessName: business.name,
      requestType: requestType as 'correction' | 'removal',
      submitterName,
      submitterEmail,
      details,
      status: 'open' as const,
      createdAt: new Date().toISOString(),
    };
    db.corrections.push(request);
    store.recordAudit({
      actorId: submitterEmail,
      actorRole: 'public',
      action: `submitted_${requestType}_request`,
      entityType: 'business',
      entityId: business.id,
      changes: { details },
    });
    store.save();
    res.json({ ok: true, requestId: request.id });
  });

  // Live published SiteWorks website route by slug
  app.get('/api/site/:slug', (req, res) => {
    const db = store.getDb();
    const business = db.businesses.find(
      (b) => b.slug === req.params.slug && b.suppressionStatus !== 'removed'
    );
    if (!business || business.websiteStatus !== 'live') {
      res.status(404).json({ error: 'No live SiteWorks website is published for this business.' });
      return;
    }
    const siteConfig = db.siteConfigs.find((sc) => sc.businessId === business.id);
    if (!siteConfig) {
      res.status(404).json({ error: 'Site configuration missing' });
      return;
    }
    res.json({
      business: toPublicBusinessView(business),
      siteConfig,
    });
  });

  // ---------------------------------------------------------------------------
  // CLAIMING & PRIVATE PREVIEW ROUTES
  // ---------------------------------------------------------------------------
  app.get('/api/claim/:token', (req, res) => {
    const db = store.getDb();
    const claim = db.claims.find((c) => c.token === req.params.token);
    if (!claim) {
      res.status(404).json({ errorCode: 'NOT_FOUND', error: 'This claim link is invalid or does not exist.' });
      return;
    }
    const business = db.businesses.find((b) => b.id === claim.businessId);
    if (!business || business.suppressionStatus === 'removed') {
      res.status(404).json({ errorCode: 'REMOVED', error: 'This listing has been removed.' });
      return;
    }

    if (new Date(claim.expiresAt).getTime() < Date.now()) {
      claim.status = 'expired';
      store.save();
      res.status(410).json({
        errorCode: 'EXPIRED',
        error: 'This claim link has expired. Ask your SiteWorks representative for a fresh link.',
        businessName: business.name,
      });
      return;
    }

    if (claim.status === 'pending') {
      claim.status = 'opened';
      store.recordEvent({
        eventType: 'claim_link_opened',
        business,
        salespersonId: claim.createdBySalespersonId,
      });
      store.save();
    }

    const salesperson =
      store.getSalespeople().find((sp) => sp.id === claim.createdBySalespersonId) ||
      store.getSalespeople()[0];

    const siteConfig = db.siteConfigs.find((sc) => sc.businessId === business.id);

    res.json({
      claim: {
        token: claim.token,
        status: claim.status,
        expiresAt: claim.expiresAt,
        createdAt: claim.createdAt,
      },
      business: {
        ...toPublicBusinessView(business),
        assignedSalespersonName: salesperson.name,
      },
      hasPreview: Boolean(siteConfig),
      previewReservationExpiresAt: siteConfig?.reservationExpiresAt ?? null,
    });
  });

  app.post('/api/claim/:token/verify', (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`claim_${ip}`, 25)) {
      res.status(429).json({ error: 'Too many verification attempts. Please wait a minute.' });
      return;
    }

    const db = store.getDb();
    const claim = db.claims.find((c) => c.token === req.params.token);
    if (!claim) {
      res.status(404).json({ error: 'Invalid claim token.' });
      return;
    }
    if (new Date(claim.expiresAt).getTime() < Date.now()) {
      claim.status = 'expired';
      store.save();
      res.status(410).json({ error: 'Claim link expired.' });
      return;
    }

    const business = db.businesses.find((b) => b.id === claim.businessId);
    if (!business) {
      res.status(404).json({ error: 'Business not found.' });
      return;
    }

    const ownerName = String(req.body?.ownerName || '').trim();
    const verificationMethod = req.body?.verificationMethod === 'email' ? 'email' : 'telephone';
    const verifiedContact = String(req.body?.verifiedContact || '').trim();
    const authorityConfirmed = Boolean(req.body?.authorityConfirmed);
    const termsAccepted = Boolean(req.body?.termsAccepted);
    const dashboardEmail = String(req.body?.dashboardEmail || business.publicEmail || '').trim().toLowerCase();
    const dashboardPassword = String(req.body?.dashboardPassword || '').trim();

    if (!ownerName || !verifiedContact || !authorityConfirmed || !termsAccepted) {
      res.status(400).json({
        error: 'Owner name, verified phone/email, authority confirmation, and profile terms acceptance are required.',
      });
      return;
    }

    // Handle already-claimed business (duplicate / disputed ownership)
    if (business.status !== 'unclaimed' && claim.status === 'completed') {
      const dispute = {
        id: `dsp_${crypto.randomBytes(5).toString('hex')}`,
        businessId: business.id,
        businessName: business.name,
        claimantName: ownerName,
        claimantEmail: dashboardEmail || verifiedContact,
        claimantPhone: verifiedContact,
        reason: String(req.body?.disputeReason || 'Duplicate claim attempt on already-claimed business profile.'),
        status: 'open' as const,
        createdAt: new Date().toISOString(),
      };
      db.disputes.push(dispute);
      claim.status = 'disputed';
      store.recordAudit({
        actorId: verifiedContact,
        actorRole: 'public',
        action: 'duplicate_claim_flagged_for_review',
        entityType: 'business',
        entityId: business.id,
        changes: { disputeId: dispute.id, claimantName: ownerName },
      });
      store.save();
      res.status(409).json({
        errorCode: 'ALREADY_CLAIMED',
        error: 'This business profile has already been claimed. A disputed-ownership review ticket has been logged for our verification team.',
        disputeId: dispute.id,
      });
      return;
    }

    // Apply owner-verified profile edits (override imported fields with provenance audit)
    const edits = req.body?.edits || {};
    const changedFields: Record<string, unknown> = {};
    const overridden = new Set(business.provenance.overriddenFields);

    if (typeof edits.telephone === 'string' && edits.telephone.trim()) {
      if (edits.telephone.trim() !== business.telephone) {
        changedFields.telephone = { from: business.telephone, to: edits.telephone.trim() };
        business.telephone = edits.telephone.trim();
        overridden.add('telephone');
      }
    }
    if (typeof edits.whatsappNumber === 'string' && edits.whatsappNumber.trim()) {
      business.whatsappNumber = edits.whatsappNumber.trim();
      overridden.add('whatsappNumber');
    }
    if (typeof edits.publicEmail === 'string' && edits.publicEmail.trim()) {
      business.publicEmail = edits.publicEmail.trim();
      overridden.add('publicEmail');
    }
    if (typeof edits.line1 === 'string' && edits.line1.trim()) {
      if (edits.line1.trim() !== business.operatingAddress.line1) {
        changedFields.operatingAddressLine1 = { from: business.operatingAddress.line1, to: edits.line1.trim() };
        business.operatingAddress.line1 = edits.line1.trim();
        overridden.add('operatingAddress');
      }
    }
    if (typeof edits.postcode === 'string' && edits.postcode.trim()) {
      business.operatingAddress.postcode = edits.postcode.trim().toUpperCase();
      overridden.add('operatingAddress');
    }
    if (Array.isArray(edits.serviceAreas) && edits.serviceAreas.length > 0) {
      business.serviceAreas = edits.serviceAreas as TerritorySlug[];
      overridden.add('serviceAreas');
    }
    if (typeof edits.description === 'string' && edits.description.trim()) {
      business.description = edits.description.trim();
      overridden.add('description');
    }

    const now = new Date().toISOString();
    const ownerUserId = `own_${business.id}`;
    business.provenance.overriddenFields = Array.from(overridden);
    business.status = 'claimed';
    business.claimedAt = now;
    business.ownerUserId = ownerUserId;
    business.ownerName = ownerName;

    claim.status = 'completed';
    claim.verificationMethod = verificationMethod;
    claim.verifiedContact = verifiedContact;
    claim.ownerName = ownerName;
    claim.authorityConfirmed = true;
    claim.termsAcceptedAt = now;
    claim.completedAt = now;

    // Persist optional dashboard login password if supplied
    if (dashboardEmail && dashboardPassword.length >= 6) {
      const existingIdx = db.ownerCredentials.findIndex((c) => c.email === dashboardEmail);
      const cred = {
        email: dashboardEmail,
        passwordHash: hashPassword(dashboardPassword),
        businessId: business.id,
        ownerName,
        createdAt: now,
      };
      if (existingIdx >= 0) db.ownerCredentials[existingIdx] = cred;
      else db.ownerCredentials.push(cred);
    }

    // Ensure preview site exists
    if (!business.siteConfigId) {
      store.ensurePreviewAndClaim(business.id, claim.createdBySalespersonId);
    }

    const ownerToken = signAuthToken({
      userId: ownerUserId,
      role: 'owner',
      name: ownerName,
      businessId: business.id,
    });

    store.recordEvent({
      eventType: 'claim_completed',
      business,
      salespersonId: claim.createdBySalespersonId,
    });
    store.recordAudit({
      actorId: ownerUserId,
      actorRole: 'owner',
      action: 'profile_claimed_and_verified',
      entityType: 'business',
      entityId: business.id,
      changes: {
        verificationMethod,
        verifiedContact,
        ownerName,
        changedFields,
      },
    });
    store.save();

    res.json({
      ok: true,
      ownerToken,
      business: toPublicBusinessView(business),
      previewToken: claim.token,
    });
  });

  app.get('/api/preview/:token', (req: AuthedRequest, res) => {
    const db = store.getDb();
    const tokenParam = req.params.token;
    const claim = db.claims.find((c) => c.token === tokenParam);
    const auth = verifyAuthToken(getBearerToken(req));

    let business = claim ? db.businesses.find((b) => b.id === claim.businessId) : undefined;

    // Allow authenticated owner or staff to load preview by businessId as token too
    if (!business && auth) {
      if (auth.role === 'owner' && auth.businessId === tokenParam) {
        business = db.businesses.find((b) => b.id === auth.businessId);
      } else if (auth.role === 'admin' || auth.role === 'salesperson' || auth.role === 'support') {
        business = db.businesses.find((b) => b.id === tokenParam);
      }
    }

    if (!business || business.suppressionStatus === 'removed') {
      res.status(404).json({ error: 'Private preview not found or unauthorised.' });
      return;
    }

    if (claim && new Date(claim.expiresAt).getTime() < Date.now() && !auth) {
      res.status(410).json({ error: 'This private website preview reservation has expired.' });
      return;
    }

    let siteConfig = db.siteConfigs.find((sc) => sc.businessId === business!.id);
    if (!siteConfig) {
      const sameBucket = db.siteConfigs.filter((sc) => {
        const b = db.businesses.find((item) => item.id === sc.businessId);
        return b && b.primaryTerritory === business!.primaryTerritory && b.category === business!.category;
      });
      siteConfig = generateSiteConfigForBusiness(business, sameBucket);
      db.siteConfigs.push(siteConfig);
      business.siteConfigId = siteConfig.id;
      if (business.websiteStatus === 'none') business.websiteStatus = 'preview_ready';
      store.save();
    }

    store.recordEvent({
      eventType: 'preview_viewed',
      business,
      salespersonId: claim?.createdBySalespersonId ?? business.assignedSalespersonId,
      archetype: siteConfig.archetype,
    });

    const previewViews = db.events.filter(
      (e) => e.businessId === business!.id && e.eventType === 'preview_viewed'
    ).length;

    res.json({
      business: toPublicBusinessView(business),
      siteConfig,
      packages: Object.values(PACKAGES),
      claimStatus: claim?.status ?? null,
      claimToken: claim?.token ?? null,
      salespersonId: claim?.createdBySalespersonId ?? business.assignedSalespersonId,
      previewViews,
    });
  });

  app.post('/api/preview/:token/configure', (req: AuthedRequest, res) => {
    const db = store.getDb();
    const tokenParam = req.params.token;
    const claim = db.claims.find((c) => c.token === tokenParam);
    const auth = verifyAuthToken(getBearerToken(req));

    let business = claim ? db.businesses.find((b) => b.id === claim.businessId) : undefined;
    if (!business && auth) {
      if (auth.role === 'owner' && auth.businessId === tokenParam) {
        business = db.businesses.find((b) => b.id === auth.businessId);
      } else if (auth.role === 'admin' || auth.role === 'salesperson') {
        business = db.businesses.find((b) => b.id === tokenParam);
      }
    }
    if (!business) {
      res.status(404).json({ error: 'Preview configuration target not found.' });
      return;
    }

    const siteConfig = db.siteConfigs.find((sc) => sc.businessId === business!.id);
    if (!siteConfig) {
      res.status(404).json({ error: 'Site config missing.' });
      return;
    }

    const body = req.body || {};
    if (body.archetype) {
      const collision = db.siteConfigs.find((sc) => {
        if (sc.businessId === business!.id) return false;
        const other = db.businesses.find((b) => b.id === sc.businessId);
        return (
          other &&
          other.primaryTerritory === business!.primaryTerritory &&
          other.category === business!.category &&
          sc.archetype === body.archetype
        );
      });
      if (collision) {
        res.status(409).json({
          error: `Competitor rule: another ${business.category} business in ${business.primaryTerritory} already uses that archetype.`,
        });
        return;
      }
      siteConfig.archetype = body.archetype;
    }
    if (typeof body.heroTreatment === 'number') siteConfig.heroTreatment = Math.min(8, Math.max(1, body.heroTreatment));
    if (typeof body.colourSystem === 'number') siteConfig.colourSystem = Math.min(12, Math.max(1, body.colourSystem));
    if (typeof body.typographyPairing === 'number') siteConfig.typographyPairing = Math.min(10, Math.max(1, body.typographyPairing));
    if (body.animationPersonality) siteConfig.animationPersonality = body.animationPersonality;
    if (typeof body.headline === 'string' && body.headline.trim()) siteConfig.headline = body.headline.trim();
    if (typeof body.subheadline === 'string' && body.subheadline.trim()) siteConfig.subheadline = body.subheadline.trim();

    siteConfig.updatedAt = new Date().toISOString();
    siteConfig.versionId = `ver_${business.id.slice(-6)}_${Date.now().toString().slice(-4)}`;
    store.save();

    res.json({ ok: true, siteConfig });
  });

  // ---------------------------------------------------------------------------
  // COMMERCIAL CHECKOUT, AGREEMENTS & WEBHOOKS
  // ---------------------------------------------------------------------------
  app.post('/api/checkout/session', (req, res) => {
    const db = store.getDb();
    const businessId = String(req.body?.businessId || '');
    const claimToken = req.body?.claimToken ? String(req.body.claimToken) : null;
    const packageId = String(req.body?.packageId || 'sites') as PaidPackageId;

    if (!PACKAGES[packageId]) {
      res.status(400).json({ error: 'Invalid package selected.' });
      return;
    }

    const business = db.businesses.find((b) => b.id === businessId);
    if (!business) {
      res.status(404).json({ error: 'Business not found.' });
      return;
    }

    const claim = claimToken ? db.claims.find((c) => c.token === claimToken) : null;
    const pkg = PACKAGES[packageId];
    const now = new Date().toISOString();

    const session: CheckoutSession = {
      id: `chk_${crypto.randomBytes(6).toString('hex')}`,
      businessId: business.id,
      claimToken: claim?.token ?? null,
      salespersonId: claim?.createdBySalespersonId ?? business.assignedSalespersonId,
      packageId,
      setupFeePence: pkg.setupFeePence,
      monthlyFeePence: pkg.monthlyFeePence,
      vatTreatment: 'plus_vat',
      vatRatePercent: 20,
      status: 'started',
      agreementId: null,
      createdAt: now,
      updatedAt: now,
      failureReason: null,
      idempotencyKey: `idem_${crypto.randomBytes(8).toString('hex')}`,
    };

    db.checkouts.push(session);
    const sc = db.siteConfigs.find((s) => s.businessId === business.id);
    store.recordEvent({
      eventType: 'checkout_started',
      business,
      salespersonId: session.salespersonId,
      archetype: sc?.archetype ?? null,
      meta: { packageId },
    });
    store.save();

    res.json({
      session,
      package: pkg,
      business: toPublicBusinessView(business),
    });
  });

  app.post('/api/checkout/:sessionId/complete', (req, res) => {
    try {
      const outcome = req.body?.outcome;
      if (outcome !== 'succeed' && outcome !== 'fail' && outcome !== 'abandon') {
        res.status(400).json({ error: 'Invalid checkout outcome mode.' });
        return;
      }

      const result = store.processPaymentCompletion({
        checkoutId: req.params.sessionId,
        outcome,
        signatoryName: String(req.body?.signatoryName || ''),
        authorityConfirmed: Boolean(req.body?.authorityConfirmed),
        ipAddress: req.ip || '127.0.0.1',
        userAgent: String(req.headers['user-agent'] || 'SiteWorks Client'),
        cardLast4: typeof req.body?.cardLast4 === 'string' ? req.body.cardLast4.slice(-4) : undefined,
        failureReason: typeof req.body?.failureReason === 'string' ? req.body.failureReason : undefined,
      });

      // Emit signed internal webhook record to prove webhook signature verification path
      const webhookBody = JSON.stringify({
        idempotencyKey: result.checkout.idempotencyKey,
        checkoutId: result.checkout.id,
        status: result.checkout.status,
      });
      const signature = signWebhookPayload(webhookBody);

      res.json({
        ok: result.checkout.status === 'paid',
        ...result,
        webhookSignatureVerified: verifyWebhookSignature(webhookBody, signature),
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Checkout failed' });
    }
  });

  app.post('/api/webhooks/payment', (req, res) => {
    const signature = String(req.headers['x-siteworks-signature'] || '');
    const rawBody = JSON.stringify(req.body || {});
    if (!signature || !verifyWebhookSignature(rawBody, signature)) {
      res.status(401).json({ error: 'Invalid webhook signature' });
      return;
    }

    const db = store.getDb();
    const idempotencyKey = String(req.body?.idempotencyKey || '');
    if (idempotencyKey && db.processedWebhookKeys.includes(idempotencyKey)) {
      res.json({ ok: true, deduplicated: true });
      return;
    }

    if (idempotencyKey) {
      db.processedWebhookKeys.push(idempotencyKey);
      store.save();
    }
    res.json({ ok: true, processed: true });
  });

  // ---------------------------------------------------------------------------
  // OWNER AUTH & CUSTOMER DASHBOARD (STRICT TENANT ISOLATION)
  // ---------------------------------------------------------------------------
  app.post('/api/auth/owner-login', (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`owner_login_${ip}`, 20)) {
      res.status(429).json({ error: 'Too many login attempts. Please wait a minute.' });
      return;
    }

    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const db = store.getDb();
    const cred = db.ownerCredentials.find((c) => c.email === email);

    if (!cred || !verifyPassword(password, cred.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signAuthToken({
      userId: `own_${cred.businessId}`,
      role: 'owner',
      name: cred.ownerName,
      businessId: cred.businessId,
    });

    res.json({ ok: true, token, businessId: cred.businessId, ownerName: cred.ownerName });
  });

  app.get('/api/dashboard', requireAuth, (req: AuthedRequest, res) => {
    const auth = req.auth!;
    const db = store.getDb();
    let targetBusinessId = auth.businessId;

    if ((auth.role === 'admin' || auth.role === 'support' || auth.role === 'salesperson') && req.query.businessId) {
      targetBusinessId = String(req.query.businessId);
    }

    if (!targetBusinessId) {
      res.status(403).json({ error: 'No business attached to this session.' });
      return;
    }

    // Tenant isolation guard
    if (auth.role === 'owner' && auth.businessId !== targetBusinessId) {
      res.status(403).json({ error: 'Tenant isolation violation: cannot access another business.' });
      return;
    }

    const business = db.businesses.find((b) => b.id === targetBusinessId);
    if (!business) {
      res.status(404).json({ error: 'Business record not found.' });
      return;
    }

    const siteConfig = db.siteConfigs.find((sc) => sc.businessId === business.id) || null;
    const subscription =
      db.subscriptions
        .filter((s) => s.businessId === business.id)
        .sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0] || null;
    const invoices = db.invoices
      .filter((i) => i.businessId === business.id)
      .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));
    const agreements = db.agreements
      .filter((a) => a.businessId === business.id)
      .sort((a, b) => b.acceptedAt.localeCompare(a.acceptedAt));
    const enquiries = db.enquiries
      .filter((e) => e.businessId === business.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const contentRequests = db.contentRequests
      .filter((r) => r.businessId === business.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const assets = db.assets
      .filter((a) => a.businessId === business.id)
      .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
    const claim = db.claims.find((c) => c.businessId === business.id) || null;

    // Real event metrics only
    const events = db.events.filter((e) => e.businessId === business.id);
    const analytics = {
      profileViews: events.filter((e) => e.eventType === 'profile_view').length,
      previewViews: events.filter((e) => e.eventType === 'preview_viewed').length,
      callClicks: events.filter((e) => e.eventType === 'call_clicked').length,
      whatsappClicks: events.filter((e) => e.eventType === 'whatsapp_clicked').length,
      enquiriesCount: enquiries.length,
    };

    res.json({
      business,
      siteConfig,
      subscription,
      invoices,
      agreements,
      enquiries,
      contentRequests,
      assets,
      analytics,
      claimToken: claim?.token ?? null,
    });
  });

  app.patch('/api/dashboard/profile', requireAuth, (req: AuthedRequest, res) => {
    const auth = req.auth!;
    const db = store.getDb();
    const businessId = auth.role === 'owner' ? auth.businessId : String(req.body?.businessId || auth.businessId || '');
    if (!businessId || (auth.role === 'owner' && auth.businessId !== businessId)) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    const business = db.businesses.find((b) => b.id === businessId);
    if (!business) {
      res.status(404).json({ error: 'Business not found' });
      return;
    }

    const body = req.body || {};
    if (typeof body.telephone === 'string' && body.telephone.trim()) business.telephone = body.telephone.trim();
    if (typeof body.whatsappNumber === 'string' && body.whatsappNumber.trim()) business.whatsappNumber = body.whatsappNumber.trim();
    if (typeof body.publicEmail === 'string' && body.publicEmail.trim()) business.publicEmail = body.publicEmail.trim();
    if (typeof body.description === 'string') business.description = body.description.trim() || null;
    if (typeof body.liveDomain === 'string' && body.liveDomain.trim()) {
      const safe = sanitizeSafeUrl(body.liveDomain);
      if (safe) business.liveDomain = safe;
    }
    if (Array.isArray(body.serviceAreas) && body.serviceAreas.length > 0) {
      business.serviceAreas = body.serviceAreas as TerritorySlug[];
    }
    if (Array.isArray(body.servicesOffered) && body.servicesOffered.length > 0) {
      business.servicesOffered = body.servicesOffered.map((s: unknown) => String(s).trim()).filter(Boolean);
    }

    store.recordAudit({
      actorId: auth.userId,
      actorRole: auth.role,
      action: 'owner_updated_profile',
      entityType: 'business',
      entityId: business.id,
      changes: { fields: Object.keys(body) },
    });
    store.save();

    res.json({ ok: true, business });
  });

  app.post('/api/dashboard/content-request', requireAuth, (req: AuthedRequest, res) => {
    const auth = req.auth!;
    const db = store.getDb();
    const businessId = auth.role === 'owner' ? auth.businessId : String(req.body?.businessId || '');
    if (!businessId || (auth.role === 'owner' && auth.businessId !== businessId)) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    const title = String(req.body?.title || '').trim();
    const details = String(req.body?.details || '').trim();
    if (!title || !details) {
      res.status(400).json({ error: 'Title and details are required.' });
      return;
    }

    const item = {
      id: `req_${crypto.randomBytes(5).toString('hex')}`,
      businessId,
      requestedBy: auth.name,
      title,
      details,
      status: 'open' as const,
      createdAt: new Date().toISOString(),
    };
    db.contentRequests.push(item);
    store.save();
    res.json({ ok: true, request: item });
  });

  app.post('/api/dashboard/assets', requireAuth, (req: AuthedRequest, res) => {
    const auth = req.auth!;
    const db = store.getDb();
    const businessId = auth.role === 'owner' ? auth.businessId : String(req.body?.businessId || '');
    if (!businessId || (auth.role === 'owner' && auth.businessId !== businessId)) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    const filename = String(req.body?.filename || '').trim();
    const caption = String(req.body?.caption || '').trim();
    const kind = (['logo', 'photo', 'document'].includes(req.body?.kind) ? req.body.kind : 'photo') as 'logo' | 'photo' | 'document';
    if (!filename) {
      res.status(400).json({ error: 'Filename is required.' });
      return;
    }

    const asset = {
      id: `ast_${crypto.randomBytes(5).toString('hex')}`,
      businessId,
      kind,
      filename,
      caption: caption || filename,
      uploadedAt: new Date().toISOString(),
    };
    db.assets.push(asset);
    store.save();
    res.json({ ok: true, asset });
  });

  app.post('/api/dashboard/upgrade', requireAuth, (req: AuthedRequest, res) => {
    const auth = req.auth!;
    const db = store.getDb();
    const businessId = auth.role === 'owner' ? auth.businessId : String(req.body?.businessId || '');
    if (!businessId || (auth.role === 'owner' && auth.businessId !== businessId)) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    const business = db.businesses.find((b) => b.id === businessId);
    const sub = db.subscriptions.find((s) => s.businessId === businessId && s.status === 'active');
    if (!business || !sub) {
      res.status(400).json({ error: 'Active subscription required before upgrading.' });
      return;
    }

    const now = new Date().toISOString();
    sub.packageId = 'leads';
    sub.monthlyFeePence = PACKAGES.leads.monthlyFeePence;
    business.packageTier = 'leads';
    business.featured = true;

    const upgradeFeePence = 5000; // £50 setup delta between Sites (£149) and Leads (£199)
    const vat = Math.round(upgradeFeePence * 0.2);
    const invoice = {
      id: `inv_${crypto.randomBytes(5).toString('hex')}`,
      businessId: business.id,
      checkoutId: 'upgrade',
      receiptNumber: `SW-UPG-${Date.now().toString().slice(-6)}`,
      description: 'Upgrade from SiteWorks Sites to SiteWorks Leads (Setup Delta + Call Tracking Activation)',
      subtotalPence: upgradeFeePence,
      vatPence: vat,
      totalPence: upgradeFeePence + vat,
      status: 'paid' as const,
      issuedAt: now,
      cardLast4: '4242',
    };
    db.invoices.push(invoice);

    store.recordAudit({
      actorId: auth.userId,
      actorRole: auth.role,
      action: 'upgraded_to_leads',
      entityType: 'subscription',
      entityId: sub.id,
      changes: { packageId: 'leads', featured: true },
    });
    store.save();

    res.json({ ok: true, business, subscription: sub, invoice });
  });

  app.post('/api/dashboard/cancel', requireAuth, (req: AuthedRequest, res) => {
    const auth = req.auth!;
    const db = store.getDb();
    const businessId = auth.role === 'owner' ? auth.businessId : String(req.body?.businessId || '');
    if (!businessId || (auth.role === 'owner' && auth.businessId !== businessId)) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    const sub = db.subscriptions.find((s) => s.businessId === businessId && s.status === 'active');
    const business = db.businesses.find((b) => b.id === businessId);
    if (!sub || !business) {
      res.status(404).json({ error: 'Active subscription not found.' });
      return;
    }

    const reason = String(req.body?.reason || 'Owner requested cancellation from dashboard').trim();
    sub.status = 'cancelled';
    sub.cancellationRequestedAt = new Date().toISOString();
    sub.cancellationReason = reason;
    business.featured = false;
    business.packageTier = 'free';
    business.websiteStatus = 'suspended';

    store.recordAudit({
      actorId: auth.userId,
      actorRole: auth.role,
      action: 'subscription_cancelled',
      entityType: 'subscription',
      entityId: sub.id,
      changes: { reason, minimumTermEndsAt: sub.minimumTermEndsAt },
    });
    store.save();

    res.json({ ok: true, subscription: sub });
  });

  app.patch('/api/dashboard/enquiries/:enquiryId', requireAuth, (req: AuthedRequest, res) => {
    const auth = req.auth!;
    const db = store.getDb();
    const enquiry = db.enquiries.find((e) => e.id === req.params.enquiryId);
    if (!enquiry) {
      res.status(404).json({ error: 'Enquiry not found' });
      return;
    }
    if (auth.role === 'owner' && auth.businessId !== enquiry.businessId) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    const nextStatus = req.body?.status;
    if (['new', 'contacted', 'quoted', 'closed'].includes(nextStatus)) {
      enquiry.status = nextStatus;
      store.save();
    }
    res.json({ ok: true, enquiry });
  });

  // ---------------------------------------------------------------------------
  // STAFF / SALES CRM & ADMIN ROUTES
  // ---------------------------------------------------------------------------
  app.get('/api/staff/auth-status', (_req, res) => {
    const db = store.getDb();
    const envConfigured = Boolean(process.env.SITEWORKS_ADMIN_PASSCODE?.trim());
    const hashConfigured = Boolean(db.staffPasscodeHash);
    res.json({
      requiresInitialSetup: !envConfigured && !hashConfigured,
      salespeople: store.getSalespeople(),
    });
  });

  app.post('/api/staff/bootstrap', (req, res) => {
    const db = store.getDb();
    const envConfigured = Boolean(process.env.SITEWORKS_ADMIN_PASSCODE?.trim());
    if (envConfigured || db.staffPasscodeHash) {
      res.status(409).json({ error: 'Staff access passcode is already configured.' });
      return;
    }
    const passcode = String(req.body?.passcode || '').trim();
    if (passcode.length < 6) {
      res.status(400).json({ error: 'Choose a passcode of at least 6 characters.' });
      return;
    }
    const salespersonId = String(req.body?.salespersonId || 'sp_oliver');
    const sp = store.getSalespeople().find((s) => s.id === salespersonId) || store.getSalespeople()[0];

    db.staffPasscodeHash = hashPassword(passcode);
    store.save();

    const token = signAuthToken({
      userId: sp.id,
      role: 'admin',
      name: sp.name,
      salespersonId: sp.id,
    });

    res.json({ ok: true, token, activeSalesperson: sp });
  });

  app.post('/api/staff/login', (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`staff_login_${ip}`, 20)) {
      res.status(429).json({ error: 'Too many attempts. Please wait a minute.' });
      return;
    }

    const db = store.getDb();
    const passcode = String(req.body?.passcode || '');
    const envPasscode = process.env.SITEWORKS_ADMIN_PASSCODE?.trim();

    let valid = false;
    if (envPasscode) {
      const a = Buffer.from(passcode, 'utf8');
      const b = Buffer.from(envPasscode, 'utf8');
      valid = a.length === b.length && crypto.timingSafeEqual(a, b);
    } else if (db.staffPasscodeHash) {
      valid = verifyPassword(passcode, db.staffPasscodeHash);
    }

    if (!valid) {
      res.status(401).json({ error: 'Invalid staff passcode.' });
      return;
    }

    const salespersonId = String(req.body?.salespersonId || 'sp_oliver');
    const sp = store.getSalespeople().find((s) => s.id === salespersonId) || store.getSalespeople()[0];

    const token = signAuthToken({
      userId: sp.id,
      role: 'admin',
      name: sp.name,
      salespersonId: sp.id,
    });

    res.json({ ok: true, token, activeSalesperson: sp });
  });

  app.get('/api/staff/overview', requireStaff, (_req, res) => {
    const db = store.getDb();
    const salespeople = store.getSalespeople();

    const funnel = {
      totalProspects: db.businesses.length,
      previewsPrepared: db.siteConfigs.length,
      claimLinksSent: db.events.filter((e) => e.eventType === 'claim_link_sent').length,
      claimLinksOpened: db.events.filter((e) => e.eventType === 'claim_link_opened').length,
      claimsCompleted: db.events.filter((e) => e.eventType === 'claim_completed').length,
      previewsViewed: db.events.filter((e) => e.eventType === 'preview_viewed').length,
      checkoutsStarted: db.events.filter((e) => e.eventType === 'checkout_started').length,
      checkoutsPaid: db.events.filter((e) => e.eventType === 'checkout_paid').length,
      checkoutsFailed: db.events.filter((e) => e.eventType === 'checkout_failed').length,
      checkoutsAbandoned: db.events.filter((e) => e.eventType === 'checkout_abandoned').length,
      checkoutsRefunded: db.events.filter((e) => e.eventType === 'checkout_refunded').length,
    };

    const bySalesperson = salespeople.map((sp) => {
      const calls = db.callLogs.filter((c) => c.salespersonId === sp.id).length;
      const linksSent = db.events.filter((e) => e.salespersonId === sp.id && e.eventType === 'claim_link_sent').length;
      const paid = db.commissions.filter((c) => c.salespersonId === sp.id && c.status !== 'reversed').length;
      const commissionPence = db.commissions
        .filter((c) => c.salespersonId === sp.id && c.status !== 'reversed')
        .reduce((acc, c) => acc + c.amountPence, 0);
      return {
        ...sp,
        calls,
        linksSent,
        paidSales: paid,
        commissionPence,
      };
    });

    const byTerritory = TERRITORIES.map((t) => ({
      slug: t.slug,
      name: t.name,
      launchStatus: t.launchStatus,
      total: db.businesses.filter((b) => b.primaryTerritory === t.slug).length,
      claimed: db.businesses.filter((b) => b.primaryTerritory === t.slug && b.status !== 'unclaimed').length,
      paid: db.businesses.filter((b) => b.primaryTerritory === t.slug && b.packageTier !== 'free').length,
    }));

    const byCategory = CATEGORIES.map((c) => ({
      slug: c.slug,
      name: c.name,
      total: db.businesses.filter((b) => b.category === c.slug).length,
      paid: db.businesses.filter((b) => b.category === c.slug && b.packageTier !== 'free').length,
    }));

    res.json({
      funnel,
      bySalesperson,
      byTerritory,
      byCategory,
      commissions: [...db.commissions].reverse(),
      recentCheckouts: [...db.checkouts].reverse().slice(0, 25),
      recentCalls: [...db.callLogs].reverse().slice(0, 30),
      disputes: [...db.disputes].reverse(),
      corrections: [...db.corrections].reverse(),
      auditLogs: [...db.auditLogs].reverse().slice(0, 40),
    });
  });

  app.get('/api/staff/prospects', requireStaff, (req, res) => {
    const db = store.getDb();
    const city = String(req.query.city || 'all').toLowerCase();
    const territory = String(req.query.territory || 'harrow').toLowerCase();
    const category = String(req.query.category || 'all').toLowerCase();
    const q = String(req.query.q || '').trim().toLowerCase();
    const status = String(req.query.status || 'all').toLowerCase();

    let items = [...db.businesses];
    if (city !== 'all') {
      const cityAreaSlugs = new Set(
        TERRITORIES.filter((t) => t.citySlug === (city as CitySlug)).map((t) => t.slug)
      );
      items = items.filter(
        (b) => b.citySlug === city || cityAreaSlugs.has(b.primaryTerritory)
      );
    }
    if (territory !== 'all') {
      items = items.filter((b) => b.primaryTerritory === territory);
    }
    if (category !== 'all') {
      items = items.filter((b) => b.category === category);
    }
    if (status !== 'all') {
      items = items.filter((b) => b.status === status);
    }
    if (q) {
      items = items.filter(
        (b) =>
          b.name.toLowerCase().includes(q) ||
          b.operatingAddress.postcode.toLowerCase().includes(q) ||
          b.telephone.toLowerCase().includes(q)
      );
    }

    const enriched = items.slice(0, 60).map((b) => {
      const claim = db.claims.find((c) => c.businessId === b.id);
      const siteConfig = db.siteConfigs.find((sc) => sc.businessId === b.id);
      const calls = db.callLogs.filter((c) => c.businessId === b.id);
      return {
        ...b,
        claimToken: claim?.token ?? null,
        claimStatus: claim?.status ?? null,
        archetype: siteConfig?.archetype ?? null,
        callCount: calls.length,
        lastCallOutcome: calls[calls.length - 1]?.outcome ?? null,
        followUpDate: calls[calls.length - 1]?.followUpDate ?? null,
      };
    });

    res.json({ items: enriched, totalMatching: items.length });
  });

  app.post('/api/staff/prospects/:businessId/call', requireStaff, (req: AuthedRequest, res) => {
    const db = store.getDb();
    const business = db.businesses.find((b) => b.id === req.params.businessId);
    if (!business) {
      res.status(404).json({ error: 'Prospect not found' });
      return;
    }

    const outcome = String(req.body?.outcome || 'no_answer') as CallOutcome;
    const notes = String(req.body?.notes || '').trim();
    const followUpDate = req.body?.followUpDate ? String(req.body.followUpDate) : null;
    const salespersonId = String(req.body?.salespersonId || req.auth?.salespersonId || business.assignedSalespersonId);
    const sp = store.getSalespeople().find((s) => s.id === salespersonId) || store.getSalespeople()[0];

    if (outcome === 'tps_suppressed') {
      business.suppressionStatus = 'tps';
    }

    const log = {
      id: `call_${crypto.randomBytes(5).toString('hex')}`,
      businessId: business.id,
      salespersonId: sp.id,
      salespersonName: sp.name,
      outcome,
      notes,
      followUpDate,
      createdAt: new Date().toISOString(),
    };
    db.callLogs.push(log);
    store.save();

    res.json({ ok: true, callLog: log });
  });

  app.post('/api/staff/prospects/:businessId/send-claim', requireStaff, (req: AuthedRequest, res) => {
    const db = store.getDb();
    const business = db.businesses.find((b) => b.id === req.params.businessId);
    if (!business) {
      res.status(404).json({ error: 'Prospect not found' });
      return;
    }
    if (business.suppressionStatus !== 'none') {
      res.status(409).json({
        error: `Blocked: business is marked ${business.suppressionStatus.toUpperCase()} suppressed and must not receive outbound links.`,
      });
      return;
    }

    const salespersonId = String(req.body?.salespersonId || req.auth?.salespersonId || business.assignedSalespersonId);
    const sp = store.getSalespeople().find((s) => s.id === salespersonId) || store.getSalespeople()[0];

    const { siteConfig, claim } = store.ensurePreviewAndClaim(business.id, sp.id);

    store.recordEvent({
      eventType: 'claim_link_sent',
      business,
      salespersonId: sp.id,
      archetype: siteConfig.archetype,
    });

    const origin = `${req.protocol}://${req.get('host')}`;
    const claimPath = `/claim/${claim.token}`;
    const previewPath = `/preview/${claim.token}`;
    const fullClaimUrl = `${origin}${claimPath}`;
    const areaName = TERRITORIES.find((t) => t.slug === business.primaryTerritory)?.name || business.primaryTerritory;
    const catName = CATEGORIES.find((c) => c.slug === business.category)?.name || business.category;
    const expiryDate = new Date(siteConfig.reservationExpiresAt).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

    const whatsappTemplate = `Hi, it is ${sp.name} from SiteWorks as promised. Here is the secure claim link for ${business.name}: ${fullClaimUrl}\n\nYou can verify the free ${areaName} ${catName.toLowerCase()} business profile and view the private website we prepared for you (reserved until ${expiryDate}). Nothing is published as your official website unless you approve it.\n\nSiteWorks Sites: £149 setup and £59 per month.\nSiteWorks Leads: £199 setup and £99 per month, including call tracking and missed-call text-back.`;

    res.json({
      ok: true,
      claimToken: claim.token,
      claimPath,
      previewPath,
      fullClaimUrl,
      archetype: siteConfig.archetype,
      whatsappTemplate,
      reservationExpiresAt: siteConfig.reservationExpiresAt,
    });
  });

  app.post('/api/staff/prospects/:businessId/suppression', requireStaff, (req: AuthedRequest, res) => {
    const db = store.getDb();
    const business = db.businesses.find((b) => b.id === req.params.businessId);
    if (!business) {
      res.status(404).json({ error: 'Not found' });
      return;
    }
    const status = String(req.body?.status || 'none') as SuppressionStatus;
    business.suppressionStatus = status;
    store.recordAudit({
      actorId: req.auth!.userId,
      actorRole: req.auth!.role,
      action: 'updated_suppression_status',
      entityType: 'business',
      entityId: business.id,
      changes: { suppressionStatus: status },
    });
    store.save();
    res.json({ ok: true, business });
  });

  app.post('/api/staff/transactions/:checkoutId/refund', requireStaff, (req: AuthedRequest, res) => {
    try {
      const reason = String(req.body?.reason || 'Refund requested within 14-day period').trim();
      const result = store.refundCheckout(req.params.checkoutId, reason, req.auth!.userId);
      res.json({ ok: true, ...result });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Refund failed' });
    }
  });

  app.post('/api/staff/disputes/:id/resolve', requireStaff, (req: AuthedRequest, res) => {
    const db = store.getDb();
    const dispute = db.disputes.find((d) => d.id === req.params.id);
    if (!dispute) {
      res.status(404).json({ error: 'Dispute not found' });
      return;
    }
    dispute.status = req.body?.resolution === 'uphold' ? 'resolved_upheld' : 'resolved_rejected';
    dispute.resolvedAt = new Date().toISOString();
    store.recordAudit({
      actorId: req.auth!.userId,
      actorRole: req.auth!.role,
      action: 'resolved_claim_dispute',
      entityType: 'dispute',
      entityId: dispute.id,
      changes: { status: dispute.status },
    });
    store.save();
    res.json({ ok: true, dispute });
  });

  app.post('/api/staff/corrections/:id/resolve', requireStaff, (req: AuthedRequest, res) => {
    const db = store.getDb();
    const corr = db.corrections.find((c) => c.id === req.params.id);
    if (!corr) {
      res.status(404).json({ error: 'Correction request not found' });
      return;
    }
    const action = req.body?.action;
    const business = db.businesses.find((b) => b.id === corr.businessId);
    if (action === 'suppress' && business) {
      business.suppressionStatus = 'removed';
      corr.status = 'suppressed';
    } else if (action === 'apply') {
      corr.status = 'applied';
    } else {
      corr.status = 'dismissed';
    }
    corr.resolvedAt = new Date().toISOString();
    store.save();
    res.json({ ok: true, correction: corr });
  });

  app.post('/api/staff/import-dry-run', requireStaff, (req, res) => {
    const candidates = Array.isArray(req.body?.candidates)
      ? req.body.candidates
      : [
          {
            source: 'Companies House Filing Adapter',
            businessName: 'Harrow Apex Heating Ltd',
            category: 'plumbers',
            operatingAddressLine1: '88 College Road',
            town: 'Harrow',
            postcode: 'HA1 1BQ',
            telephone: '020 8901 4422',
            companyNumber: '14928172',
            thirdPartyDescription: 'Copied marketing paragraph that must be stripped.',
          },
          {
            source: 'Trade Registry Feed',
            businessName: 'Harrow Thames Plumbing & Heating',
            category: 'plumbers',
            operatingAddressLine1: '14 Station Road',
            town: 'Harrow',
            postcode: 'HA1 1AT',
            telephone: store.getDb().businesses[0]?.telephone || '020 8100 1000',
          },
          {
            source: 'Unverified Directory Export',
            businessName: 'Missing Phone Builders',
            category: 'builders',
            town: 'Richmond',
            postcode: '',
          },
        ];

    const report = store.runScraperDryRun(candidates);
    res.json({ ok: true, report });
  });

  app.get('/api/staff/commissions/export', requireStaff, (_req, res) => {
    const db = store.getDb();
    const header = 'CommissionID,Salesperson,Business,Package,AmountGBP,Status,EligibleAfter,CreatedAt,ReversalReason\n';
    const rows = db.commissions
      .map((c) =>
        [
          c.id,
          `"${c.salespersonName}"`,
          `"${c.businessName}"`,
          c.packageId,
          (c.amountPence / 100).toFixed(2),
          c.status,
          c.eligibleAfter,
          c.createdAt,
          `"${c.reversalReason || ''}"`,
        ].join(',')
      )
      .join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="siteworks-commissions.csv"');
    res.send(header + rows);
  });

  // ---------------------------------------------------------------------------
  // VITE / STATIC SPA SERVING
  // ---------------------------------------------------------------------------
  const httpServer = http.createServer(app);
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
        hmr: process.env.DISABLE_HMR !== 'true' ? { server: httpServer } : false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build.');
      }
    });
  }

  const port = Number(process.env.PORT || 3000);
  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`SiteWorks server running on http://0.0.0.0:${port}`);
  });
}

createServer();
