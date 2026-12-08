import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { generateSiteConfigForBusiness } from '../shared/siteGenerator.ts';
import {
  AgreementRecord,
  AnalyticsEvent,
  AuditLogEntry,
  BusinessAsset,
  BusinessRecord,
  CallLogEntry,
  CallOutcome,
  CategorySlug,
  CheckoutSession,
  ClaimDispute,
  ClaimRecord,
  CommissionLedgerEntry,
  ContentUpdateRequest,
  CorrectionRequest,
  EventName,
  InvoiceRecord,
  LeadEnquiry,
  PACKAGES,
  PaidPackageId,
  SiteGenerationConfig,
  SubscriptionRecord,
  TerritorySlug,
  UserRole,
} from '../shared/types.ts';
import { SEED_SALESPEOPLE, buildInitialDataset } from './seed.ts';

export interface OwnerCredential {
  email: string;
  passwordHash: string;
  businessId: string;
  ownerName: string;
  createdAt: string;
}

export interface SiteWorksDatabase {
  businesses: BusinessRecord[];
  siteConfigs: SiteGenerationConfig[];
  claims: ClaimRecord[];
  disputes: ClaimDispute[];
  corrections: CorrectionRequest[];
  agreements: AgreementRecord[];
  checkouts: CheckoutSession[];
  subscriptions: SubscriptionRecord[];
  invoices: InvoiceRecord[];
  commissions: CommissionLedgerEntry[];
  callLogs: CallLogEntry[];
  events: AnalyticsEvent[];
  enquiries: LeadEnquiry[];
  contentRequests: ContentUpdateRequest[];
  assets: BusinessAsset[];
  auditLogs: AuditLogEntry[];
  ownerCredentials: OwnerCredential[];
  staffPasscodeHash: string | null;
  processedWebhookKeys: string[];
}

export interface AuthSessionPayload {
  userId: string;
  role: UserRole;
  name: string;
  businessId?: string;
  salespersonId?: string;
  exp: number;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'siteworks-store.json');

const EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32).toString('hex');
const EPHEMERAL_WEBHOOK_SECRET = crypto.randomBytes(32).toString('hex');

function getSessionSecret(): string {
  return process.env.SITEWORKS_SESSION_SECRET?.trim() || EPHEMERAL_SESSION_SECRET;
}

export function getWebhookSecret(): string {
  return process.env.SITEWORKS_WEBHOOK_SECRET?.trim() || EPHEMERAL_WEBHOOK_SECRET;
}

export function hashPassword(plain: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plain, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(plain: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const derived = crypto.scryptSync(plain, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derived, expectedBuf);
}

export function signAuthToken(payload: Omit<AuthSessionPayload, 'exp'>, ttlHours = 24): string {
  const full: AuthSessionPayload = {
    ...payload,
    exp: Date.now() + ttlHours * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(full), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyAuthToken(token: string | undefined): AuthSessionPayload | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as AuthSessionPayload;
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function signWebhookPayload(rawBody: string): string {
  return crypto
    .createHmac('sha256', getWebhookSecret())
    .update(rawBody)
    .digest('hex');
}

export function verifyWebhookSignature(rawBody: string, signatureHex: string): boolean {
  const expected = signWebhookPayload(rawBody);
  const a = Buffer.from(signatureHex, 'hex');
  const b = Buffer.from(expected, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

class SiteWorksStore {
  private db: SiteWorksDatabase;

  constructor() {
    this.db = this.loadOrSeed();
  }

  private loadOrSeed(): SiteWorksDatabase {
    try {
      if (fs.existsSync(DB_PATH)) {
        const raw = fs.readFileSync(DB_PATH, 'utf8');
        const parsed = JSON.parse(raw) as SiteWorksDatabase;
        if (parsed && Array.isArray(parsed.businesses) && parsed.businesses.length > 0) {
          const fresh = buildInitialDataset();
          const existingIds = new Set(parsed.businesses.map((b) => b.id));
          let changed = false;
          for (const biz of fresh.businesses) {
            if (!existingIds.has(biz.id)) {
              parsed.businesses.push(biz);
              changed = true;
            }
          }
          const existingScIds = new Set(parsed.siteConfigs.map((sc) => sc.id));
          for (const sc of fresh.siteConfigs) {
            if (!existingScIds.has(sc.id)) {
              parsed.siteConfigs.push(sc);
              changed = true;
            }
          }
          const existingClaimTokens = new Set(parsed.claims.map((c) => c.token));
          for (const cl of fresh.claims) {
            if (!existingClaimTokens.has(cl.token)) {
              parsed.claims.push(cl);
              changed = true;
            }
          }
          if (changed) {
            this.persist(parsed);
          }
          return parsed;
        }
      }
    } catch (err) {
      console.error('Failed to read existing store, re-seeding:', err);
    }

    const seeded = buildInitialDataset();
    const initial: SiteWorksDatabase = {
      businesses: seeded.businesses,
      siteConfigs: seeded.siteConfigs,
      claims: seeded.claims,
      disputes: [],
      corrections: [],
      agreements: [],
      checkouts: [],
      subscriptions: [],
      invoices: [],
      commissions: [],
      callLogs: [],
      events: [],
      enquiries: [],
      contentRequests: [],
      assets: [],
      auditLogs: [],
      ownerCredentials: [],
      staffPasscodeHash: null,
      processedWebhookKeys: [],
    };
    this.persist(initial);
    return initial;
  }

  private persist(target: SiteWorksDatabase = this.db): void {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const tmpPath = `${DB_PATH}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(target), 'utf8');
      fs.renameSync(tmpPath, DB_PATH);
    } catch (err) {
      console.error('Persist error:', err);
    }
  }

  public save(): void {
    this.persist(this.db);
  }

  public getDb(): SiteWorksDatabase {
    return this.db;
  }

  public getSalespeople() {
    return SEED_SALESPEOPLE;
  }

  public recordEvent(params: {
    eventType: EventName;
    business: BusinessRecord;
    salespersonId?: string | null;
    archetype?: SiteGenerationConfig['archetype'] | null;
    meta?: Record<string, string | number | boolean>;
  }): AnalyticsEvent {
    const evt: AnalyticsEvent = {
      id: `evt_${crypto.randomBytes(6).toString('hex')}`,
      eventType: params.eventType,
      businessId: params.business.id,
      territory: params.business.primaryTerritory,
      category: params.business.category,
      salespersonId: params.salespersonId ?? params.business.assignedSalespersonId,
      archetype: params.archetype ?? null,
      timestamp: new Date().toISOString(),
      meta: params.meta,
    };
    this.db.events.push(evt);
    this.save();
    return evt;
  }

  public recordAudit(params: {
    actorId: string;
    actorRole: UserRole;
    action: string;
    entityType: string;
    entityId: string;
    changes: Record<string, unknown>;
  }): AuditLogEntry {
    const entry: AuditLogEntry = {
      id: `aud_${crypto.randomBytes(6).toString('hex')}`,
      actorId: params.actorId,
      actorRole: params.actorRole,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      changes: params.changes,
      timestamp: new Date().toISOString(),
    };
    this.db.auditLogs.push(entry);
    this.save();
    return entry;
  }

  public ensurePreviewAndClaim(
    businessId: string,
    salespersonId: string
  ): { business: BusinessRecord; siteConfig: SiteGenerationConfig; claim: ClaimRecord } {
    const business = this.db.businesses.find((b) => b.id === businessId);
    if (!business) {
      throw new Error('Business not found');
    }

    let siteConfig = this.db.siteConfigs.find((sc) => sc.businessId === business.id);
    if (!siteConfig) {
      const sameBucket = this.db.siteConfigs.filter((sc) => {
        const b = this.db.businesses.find((item) => item.id === sc.businessId);
        return b && b.primaryTerritory === business.primaryTerritory && b.category === business.category;
      });
      siteConfig = generateSiteConfigForBusiness(business, sameBucket);
      this.db.siteConfigs.push(siteConfig);
      business.siteConfigId = siteConfig.id;
      if (business.websiteStatus === 'none') {
        business.websiteStatus = 'preview_ready';
      }
    }

    let claim = this.db.claims.find(
      (c) =>
        c.businessId === business.id &&
        (c.status === 'pending' || c.status === 'opened') &&
        new Date(c.expiresAt).getTime() > Date.now()
    );

    if (!claim) {
      const now = new Date();
      const expires = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
      claim = {
        token: `sw-${crypto.randomBytes(6).toString('hex')}`,
        businessId: business.id,
        createdBySalespersonId: salespersonId,
        createdAt: now.toISOString(),
        expiresAt: expires.toISOString(),
        status: 'pending',
        verificationMethod: null,
        verifiedContact: null,
        ownerName: null,
        authorityConfirmed: false,
        termsAcceptedAt: null,
        completedAt: null,
      };
      this.db.claims.push(claim);
    }

    this.save();
    return { business, siteConfig, claim };
  }

  public processPaymentCompletion(params: {
    checkoutId: string;
    outcome: 'succeed' | 'fail' | 'abandon';
    signatoryName: string;
    authorityConfirmed: boolean;
    vatNumber?: string;
    ipAddress: string;
    userAgent: string;
    cardLast4?: string;
    failureReason?: string;
  }): {
    checkout: CheckoutSession;
    agreement?: AgreementRecord;
    subscription?: SubscriptionRecord;
    invoice?: InvoiceRecord;
    commission?: CommissionLedgerEntry;
    ownerToken?: string;
  } {
    const checkout = this.db.checkouts.find((c) => c.id === params.checkoutId);
    if (!checkout) throw new Error('Checkout session not found');
    const business = this.db.businesses.find((b) => b.id === checkout.businessId);
    if (!business) throw new Error('Business not found');
    const siteConfig = this.db.siteConfigs.find((sc) => sc.businessId === business.id);
    const pkg = PACKAGES[checkout.packageId];
    const now = new Date().toISOString();

    if (params.outcome === 'abandon') {
      checkout.status = 'abandoned';
      checkout.updatedAt = now;
      this.recordEvent({
        eventType: 'checkout_abandoned',
        business,
        salespersonId: checkout.salespersonId,
        archetype: siteConfig?.archetype ?? null,
        meta: { packageId: checkout.packageId },
      });
      this.save();
      return { checkout };
    }

    if (!params.authorityConfirmed || !params.signatoryName.trim()) {
      throw new Error('Electronic agreement acceptance and signatory name are required prior to payment.');
    }

    // Record electronic agreement prior to payment capture
    const agreement: AgreementRecord = {
      id: `agr_${crypto.randomBytes(6).toString('hex')}`,
      businessId: business.id,
      packageId: checkout.packageId,
      version: '2026.1-UK',
      signatoryName: params.signatoryName.trim(),
      authorityConfirmed: true,
      acceptedAt: now,
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
      twelveMonthCommitment: pkg.minimumTermMonths >= 12,
      termsSummary: `${pkg.name} — Setup ${pkg.setupFeePence / 100} GBP + ${pkg.monthlyFeePence / 100} GBP/month (+ VAT). ${pkg.cancellationSummary}`,
    };
    this.db.agreements.push(agreement);
    checkout.agreementId = agreement.id;

    // Replay-safe idempotency check
    if (this.db.processedWebhookKeys.includes(checkout.idempotencyKey) && checkout.status === 'paid') {
      return { checkout, agreement };
    }

    if (params.outcome === 'fail') {
      checkout.status = 'failed';
      checkout.failureReason = params.failureReason || 'Card issuer declined authorisation (Sandbox 0002).';
      checkout.updatedAt = now;

      const failedSubtotal = checkout.setupFeePence + checkout.monthlyFeePence;
      const failedVat = Math.round(failedSubtotal * 0.2);
      const failedInvoice: InvoiceRecord = {
        id: `inv_${crypto.randomBytes(5).toString('hex')}`,
        businessId: business.id,
        checkoutId: checkout.id,
        receiptNumber: `SW-FAIL-${Date.now().toString().slice(-6)}`,
        description: `${pkg.name} — Attempted Initial Setup & Month 1`,
        subtotalPence: failedSubtotal,
        vatPence: failedVat,
        totalPence: failedSubtotal + failedVat,
        status: 'failed',
        issuedAt: now,
        cardLast4: params.cardLast4 || '0002',
      };
      this.db.invoices.push(failedInvoice);

      this.recordEvent({
        eventType: 'checkout_failed',
        business,
        salespersonId: checkout.salespersonId,
        archetype: siteConfig?.archetype ?? null,
        meta: { packageId: checkout.packageId, reason: checkout.failureReason },
      });
      this.recordAudit({
        actorId: business.ownerUserId || 'checkout_applicant',
        actorRole: 'owner',
        action: 'payment_failed',
        entityType: 'checkout',
        entityId: checkout.id,
        changes: { failureReason: checkout.failureReason },
      });
      this.save();
      return { checkout, agreement, invoice: failedInvoice };
    }

    // Payment succeeded
    checkout.status = 'paid';
    checkout.failureReason = null;
    checkout.updatedAt = now;
    this.db.processedWebhookKeys.push(checkout.idempotencyKey);

    const subtotal = checkout.setupFeePence + checkout.monthlyFeePence;
    const vat = Math.round(subtotal * 0.2);
    const invoice: InvoiceRecord = {
      id: `inv_${crypto.randomBytes(5).toString('hex')}`,
      businessId: business.id,
      checkoutId: checkout.id,
      receiptNumber: `SW-${new Date().getFullYear()}-${String(this.db.invoices.length + 1001)}`,
      description: `${pkg.name} — Initial Setup & First Monthly Service`,
      subtotalPence: subtotal,
      vatPence: vat,
      totalPence: subtotal + vat,
      status: 'paid',
      issuedAt: now,
      cardLast4: params.cardLast4 || '4242',
    };
    this.db.invoices.push(invoice);

    const nextMonth = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    const minTermEnd =
      pkg.minimumTermMonths >= 12
        ? new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
        : null;

    // Supersede any older subscription for the business
    this.db.subscriptions.forEach((s) => {
      if (s.businessId === business.id && s.status === 'active') {
        s.status = 'cancelled';
        s.cancellationRequestedAt = now;
      }
    });

    const subscription: SubscriptionRecord = {
      id: `sub_${crypto.randomBytes(6).toString('hex')}`,
      businessId: business.id,
      packageId: checkout.packageId,
      status: 'active',
      setupFeePence: checkout.setupFeePence,
      monthlyFeePence: checkout.monthlyFeePence,
      startedAt: now,
      nextBillingAt: nextMonth,
      minimumTermEndsAt: minTermEnd,
      cancellationRequestedAt: null,
      cancellationReason: null,
    };
    this.db.subscriptions.push(subscription);

    // Update business state -> verified & live website
    business.status = 'verified';
    business.verifiedAt = now;
    if (!business.claimedAt) business.claimedAt = now;
    business.ownerName = business.ownerName || params.signatoryName.trim();
    business.packageTier = checkout.packageId === 'leads' ? 'leads' : 'sites';
    business.featured = checkout.packageId === 'leads';
    business.websiteStatus = 'live';
    business.liveDomain = business.liveDomain || `https://${business.slug.replace(/-/g, '')}.siteworks.london`;

    if (siteConfig) {
      siteConfig.published = true;
      siteConfig.updatedAt = now;
    }

    // Attribution & Commission Ledger (eligible after 14-day refund window)
    const salesperson =
      SEED_SALESPEOPLE.find((sp) => sp.id === checkout.salespersonId) || SEED_SALESPEOPLE[0];
    const eligibleAfter = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();
    const commission: CommissionLedgerEntry = {
      id: `com_${crypto.randomBytes(5).toString('hex')}`,
      salespersonId: salesperson.id,
      salespersonName: salesperson.name,
      businessId: business.id,
      businessName: business.name,
      checkoutId: checkout.id,
      packageId: checkout.packageId,
      amountPence: pkg.commissionPence,
      status: 'pending_clearance',
      eligibleAfter,
      createdAt: now,
    };
    this.db.commissions.push(commission);

    // Ensure owner has a valid scoped Bearer token for immediate dashboard entry
    const ownerUserId = business.ownerUserId || `own_${business.id}`;
    business.ownerUserId = ownerUserId;
    const ownerToken = signAuthToken({
      userId: ownerUserId,
      role: 'owner',
      name: business.ownerName || params.signatoryName.trim(),
      businessId: business.id,
    });

    this.recordEvent({
      eventType: 'checkout_paid',
      business,
      salespersonId: salesperson.id,
      archetype: siteConfig?.archetype ?? null,
      meta: { packageId: checkout.packageId, totalPence: invoice.totalPence },
    });
    this.recordAudit({
      actorId: ownerUserId,
      actorRole: 'owner',
      action: 'checkout_completed_and_site_activated',
      entityType: 'business',
      entityId: business.id,
      changes: {
        packageId: checkout.packageId,
        agreementId: agreement.id,
        invoiceId: invoice.id,
        commissionId: commission.id,
      },
    });
    this.save();

    return { checkout, agreement, subscription, invoice, commission, ownerToken };
  }

  public refundCheckout(checkoutId: string, reason: string, actorId: string): {
    checkout: CheckoutSession;
    commissionReversed: boolean;
  } {
    const checkout = this.db.checkouts.find((c) => c.id === checkoutId);
    if (!checkout) throw new Error('Checkout transaction not found');
    if (checkout.status !== 'paid') throw new Error('Only paid transactions can be refunded');

    const now = new Date().toISOString();
    checkout.status = 'refunded';
    checkout.updatedAt = now;

    const business = this.db.businesses.find((b) => b.id === checkout.businessId);
    if (business) {
      business.packageTier = 'free';
      business.featured = false;
      business.websiteStatus = 'preview_ready';
      // Revert verified paid badge back to claimed (not verified customer)
      if (business.status === 'verified') {
        business.status = 'claimed';
      }
      const sc = this.db.siteConfigs.find((s) => s.businessId === business.id);
      if (sc) sc.published = false;

      this.recordEvent({
        eventType: 'checkout_refunded',
        business,
        salespersonId: checkout.salespersonId,
        meta: { reason },
      });
    }

    this.db.invoices.forEach((inv) => {
      if (inv.checkoutId === checkout.id) inv.status = 'refunded';
    });
    this.db.subscriptions.forEach((sub) => {
      if (sub.businessId === checkout.businessId && sub.status === 'active') {
        sub.status = 'refunded';
        sub.cancellationRequestedAt = now;
        sub.cancellationReason = reason;
      }
    });

    let commissionReversed = false;
    this.db.commissions.forEach((com) => {
      if (com.checkoutId === checkout.id && com.status !== 'reversed') {
        com.status = 'reversed';
        com.reversalReason = reason || 'Refund processed';
        commissionReversed = true;
      }
    });

    this.recordAudit({
      actorId,
      actorRole: 'admin',
      action: 'checkout_refunded',
      entityType: 'checkout',
      entityId: checkout.id,
      changes: { reason, commissionReversed },
    });
    this.save();
    return { checkout, commissionReversed };
  }

  public runScraperDryRun(
    rawCandidates: Array<{
      source: string;
      businessName?: string;
      category?: string;
      operatingAddressLine1?: string;
      town?: string;
      postcode?: string;
      serviceAreas?: string[];
      telephone?: string;
      officialWebsite?: string;
      companyNumber?: string;
      thirdPartyDescription?: string;
    }>
  ) {
    const report = {
      processed: rawCandidates.length,
      validReady: [] as Array<{ normalizedName: string; territory: string; category: string; postcode: string; provenanceNote: string }>,
      duplicatesDetected: [] as Array<{ candidateName: string; matchedBusinessId: string; matchReason: string }>,
      exceptions: [] as Array<{ candidateName: string; issue: string }>,
    };

    const normalizePhone = (p?: string) => (p || '').replace(/\D/g, '');

    for (const row of rawCandidates) {
      const name = (row.businessName || '').trim();
      const phone = normalizePhone(row.telephone);
      const postcode = (row.postcode || '').trim().toUpperCase();

      if (!name || !phone || !postcode || !row.category) {
        report.exceptions.push({
          candidateName: name || '(Unnamed record)',
          issue: 'Incomplete required fields (business name, telephone, postcode, or category missing). Rejected without guessing.',
        });
        continue;
      }

      const duplicate = this.db.businesses.find(
        (b) =>
          (row.companyNumber && b.companyNumber === row.companyNumber) ||
          normalizePhone(b.telephone) === phone ||
          (b.name.toLowerCase() === name.toLowerCase() && b.operatingAddress.postcode.toUpperCase() === postcode)
      );

      if (duplicate) {
        report.duplicatesDetected.push({
          candidateName: name,
          matchedBusinessId: duplicate.id,
          matchReason:
            duplicate.suppressionStatus !== 'none'
              ? `Suppressed record (${duplicate.suppressionStatus.toUpperCase()}) — blocked from re-import`
              : 'Canonical match on telephone / company number / name+postcode',
        });
        continue;
      }

      const policyNote = row.thirdPartyDescription
        ? 'Stripped third-party website copy to preserve IP compliance; marked unclaimed.'
        : 'Normalized canonical fields; marked unclaimed until verified.';

      report.validReady.push({
        normalizedName: name,
        territory: (row.town || 'harrow').toLowerCase(),
        category: row.category.toLowerCase(),
        postcode,
        provenanceNote: `${row.source} · ${policyNote}`,
      });
    }

    return report;
  }
}

export const store = new SiteWorksStore();
