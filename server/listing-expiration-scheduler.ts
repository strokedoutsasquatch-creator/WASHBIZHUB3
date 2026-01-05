/**
 * LISTING EXPIRATION SCHEDULER
 * 
 * Manages automatic expiration of listings based on tier:
 * - Free tier: 90 days from creation
 * - Showcase ($99/mo): Active while subscription is active
 * - Diamond ($299/mo): Active while subscription is active
 * 
 * Features:
 * - Daily cleanup job to mark expired listings
 * - 14-day and 3-day expiration warning emails
 * - Subscription status sync with Stripe
 */

import { db } from './db';
import { listings } from '@shared/schema';
import { eq, lt, and, isNull, or, sql } from 'drizzle-orm';
import { sendExpirationWarningEmail } from './email-templates';

// Listing duration by tier (in days)
export const LISTING_DURATIONS = {
  free: 90,      // 90 days for free listings
  basic: 90,     // 90 days for basic (legacy, same as free)
  showcase: null, // Unlimited while subscription active
  diamond: null,  // Unlimited while subscription active
} as const;

// Warning email intervals (days before expiration)
const WARNING_INTERVALS = [14, 3, 1];

/**
 * Calculate expiration date for a new listing based on tier
 */
export function calculateExpirationDate(tier: string, startDate: Date = new Date()): Date | null {
  const duration = LISTING_DURATIONS[tier as keyof typeof LISTING_DURATIONS];
  
  if (duration === null) {
    // Subscription-based tier - no fixed expiration
    return null;
  }
  
  const expirationDate = new Date(startDate);
  expirationDate.setDate(expirationDate.getDate() + duration);
  return expirationDate;
}

/**
 * Mark expired listings as "expired" status
 * Runs daily via scheduler
 */
export async function expireOldListings(): Promise<{ expired: number; errors: string[] }> {
  const now = new Date();
  const errors: string[] = [];
  let expiredCount = 0;
  
  try {
    // Find all active listings that have passed their expiration date
    // Only for free/basic tiers (subscription tiers don't expire by date)
    const expiredListings = await db
      .select({ id: listings.id, title: listings.title, userId: listings.userId })
      .from(listings)
      .where(
        and(
          eq(listings.status, 'active'),
          or(
            eq(listings.subscriptionTier, 'free'),
            eq(listings.subscriptionTier, 'basic')
          ),
          lt(listings.expiresAt, now)
        )
      );
    
    // Mark each as expired
    for (const listing of expiredListings) {
      try {
        await db
          .update(listings)
          .set({ 
            status: 'expired',
            featured: false,
            prioritySearch: false,
            visibilityBoost: 0
          })
          .where(eq(listings.id, listing.id));
        
        expiredCount++;
        console.log(`📅 Listing expired: ${listing.title} (${listing.id})`);
      } catch (err) {
        errors.push(`Failed to expire listing ${listing.id}: ${err}`);
      }
    }
    
    if (expiredCount > 0) {
      console.log(`✅ Expired ${expiredCount} listings`);
    }
    
  } catch (err) {
    errors.push(`Database error during expiration check: ${err}`);
  }
  
  return { expired: expiredCount, errors };
}

/**
 * Send warning emails for listings about to expire
 */
export async function sendExpirationWarnings(): Promise<{ sent: number; errors: string[] }> {
  const now = new Date();
  const errors: string[] = [];
  let sentCount = 0;
  
  for (const daysBeforeExpiry of WARNING_INTERVALS) {
    const targetDate = new Date(now);
    targetDate.setDate(targetDate.getDate() + daysBeforeExpiry);
    
    // Find the start and end of the target day
    const dayStart = new Date(targetDate);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(targetDate);
    dayEnd.setHours(23, 59, 59, 999);
    
    try {
      // Find listings expiring on this target day
      const expiringListings = await db
        .select({
          id: listings.id,
          title: listings.title,
          userId: listings.userId,
          expiresAt: listings.expiresAt,
          subscriptionTier: listings.subscriptionTier
        })
        .from(listings)
        .where(
          and(
            eq(listings.status, 'active'),
            or(
              eq(listings.subscriptionTier, 'free'),
              eq(listings.subscriptionTier, 'basic')
            ),
            sql`${listings.expiresAt} >= ${dayStart}`,
            sql`${listings.expiresAt} <= ${dayEnd}`
          )
        );
      
      for (const listing of expiringListings) {
        try {
          await sendExpirationWarningEmail(
            listing.userId!,
            listing.id,
            listing.title,
            daysBeforeExpiry
          );
          sentCount++;
        } catch (err) {
          errors.push(`Failed to send warning for ${listing.id}: ${err}`);
        }
      }
      
    } catch (err) {
      errors.push(`Database error checking ${daysBeforeExpiry}-day warnings: ${err}`);
    }
  }
  
  if (sentCount > 0) {
    console.log(`📧 Sent ${sentCount} expiration warning emails`);
  }
  
  return { sent: sentCount, errors };
}

/**
 * Check and sync subscription status with Stripe
 * Marks subscription-tier listings as expired if subscription is cancelled
 */
export async function syncSubscriptionListings(): Promise<{ synced: number; errors: string[] }> {
  const errors: string[] = [];
  let syncedCount = 0;
  
  try {
    // Find subscription-tier listings where subscription has ended
    const expiredSubscriptions = await db
      .select({ id: listings.id, title: listings.title })
      .from(listings)
      .where(
        and(
          eq(listings.status, 'active'),
          or(
            eq(listings.subscriptionTier, 'showcase'),
            eq(listings.subscriptionTier, 'diamond')
          ),
          lt(listings.subscriptionEndDate, new Date())
        )
      );
    
    for (const listing of expiredSubscriptions) {
      try {
        await db
          .update(listings)
          .set({ 
            status: 'expired',
            featured: false,
            prioritySearch: false,
            visibilityBoost: 0
          })
          .where(eq(listings.id, listing.id));
        
        syncedCount++;
        console.log(`📅 Subscription expired for: ${listing.title} (${listing.id})`);
      } catch (err) {
        errors.push(`Failed to expire subscription listing ${listing.id}: ${err}`);
      }
    }
    
  } catch (err) {
    errors.push(`Database error syncing subscriptions: ${err}`);
  }
  
  return { synced: syncedCount, errors };
}

/**
 * Reactivate a listing (reset expiration for free tier, or after payment)
 */
export async function reactivateListing(
  listingId: string, 
  tier: string = 'free'
): Promise<{ success: boolean; expiresAt: Date | null; error?: string }> {
  try {
    const expiresAt = calculateExpirationDate(tier);
    
    await db
      .update(listings)
      .set({
        status: 'active',
        subscriptionTier: tier,
        expiresAt,
        subscriptionStartDate: new Date()
      })
      .where(eq(listings.id, listingId));
    
    console.log(`✅ Reactivated listing ${listingId} with tier: ${tier}`);
    return { success: true, expiresAt };
    
  } catch (err) {
    return { success: false, expiresAt: null, error: String(err) };
  }
}

/**
 * Run all expiration tasks
 * Called by the daily scheduler
 */
export async function runExpirationTasks(): Promise<void> {
  console.log('🔄 Running listing expiration tasks...');
  
  const expireResult = await expireOldListings();
  const warningResult = await sendExpirationWarnings();
  const syncResult = await syncSubscriptionListings();
  
  console.log(`📊 Expiration tasks complete:
    - Expired: ${expireResult.expired} listings
    - Warnings sent: ${warningResult.sent} emails
    - Subscriptions synced: ${syncResult.synced}
    - Errors: ${expireResult.errors.length + warningResult.errors.length + syncResult.errors.length}
  `);
}

/**
 * Start the daily expiration scheduler
 * Runs at 2:00 AM server time
 */
export function startExpirationScheduler(): void {
  // Calculate time until next 2 AM
  const now = new Date();
  const next2AM = new Date(now);
  next2AM.setHours(2, 0, 0, 0);
  
  if (next2AM <= now) {
    next2AM.setDate(next2AM.getDate() + 1);
  }
  
  const msUntilNext2AM = next2AM.getTime() - now.getTime();
  
  // Schedule first run
  setTimeout(() => {
    runExpirationTasks();
    
    // Then run every 24 hours
    setInterval(runExpirationTasks, 24 * 60 * 60 * 1000);
  }, msUntilNext2AM);
  
  console.log(`⏰ Listing expiration scheduler started. Next run at ${next2AM.toISOString()}`);
}
