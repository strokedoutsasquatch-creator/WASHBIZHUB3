/**
 * EMAIL TEMPLATES
 * 
 * Transactional email templates for WashBizHub
 * Uses Resend for email delivery
 */

import { db } from './db';
import { users } from '@shared/schema';
import { eq } from 'drizzle-orm';

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const BASE_URL = process.env.VITE_BASE_URL || 'https://washbizhub.com';

interface EmailResult {
  success: boolean;
  error?: string;
}

/**
 * Send email via Resend
 */
async function sendEmail(params: {
  to: string;
  subject: string;
  html: string;
  text?: string;
}): Promise<EmailResult> {
  if (!RESEND_API_KEY) {
    console.error('Resend API key not configured');
    return { success: false, error: 'Email service not configured' };
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'WashBizHub <noreply@washbizhub.com>',
        to: params.to,
        subject: params.subject,
        html: params.html,
        text: params.text,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      return { success: false, error };
    }

    return { success: true };
  } catch (err) {
    return { success: false, error: String(err) };
  }
}

/**
 * Get user email by ID
 */
async function getUserEmail(userId: string): Promise<string | null> {
  try {
    const [user] = await db
      .select({ email: users.email })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    
    return user?.email || null;
  } catch {
    return null;
  }
}

/**
 * Send listing expiration warning email
 */
export async function sendExpirationWarningEmail(
  userId: string,
  listingId: string,
  listingTitle: string,
  daysUntilExpiry: number
): Promise<EmailResult> {
  const email = await getUserEmail(userId);
  if (!email) {
    return { success: false, error: 'User email not found' };
  }

  const urgencyText = daysUntilExpiry <= 3 ? '⚠️ URGENT: ' : '';
  const subject = `${urgencyText}Your listing "${listingTitle}" expires in ${daysUntilExpiry} day${daysUntilExpiry > 1 ? 's' : ''}`;

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f5f5f5;">
  <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); border-radius: 12px; padding: 32px; text-align: center;">
      <h1 style="color: #C8A661; margin: 0 0 8px 0; font-size: 28px;">WashBizHub</h1>
      <p style="color: #ffffff; margin: 0; opacity: 0.8;">The #1 Laundromat Resource</p>
    </div>
    
    <div style="background: #ffffff; border-radius: 12px; padding: 32px; margin-top: 20px;">
      <h2 style="color: #1a1a2e; margin: 0 0 16px 0;">Your Listing is Expiring Soon</h2>
      
      <div style="background: ${daysUntilExpiry <= 3 ? '#fef3cd' : '#e8f4fd'}; border-radius: 8px; padding: 16px; margin-bottom: 24px;">
        <p style="margin: 0; color: ${daysUntilExpiry <= 3 ? '#856404' : '#0c5460'}; font-weight: 600;">
          ${daysUntilExpiry <= 3 ? '⚠️' : '📅'} "${listingTitle}" will expire in <strong>${daysUntilExpiry} day${daysUntilExpiry > 1 ? 's' : ''}</strong>
        </p>
      </div>
      
      <p style="color: #666; line-height: 1.6; margin: 0 0 24px 0;">
        Your free listing has been active for nearly 90 days. To keep your laundromat visible to buyers, you have two options:
      </p>
      
      <div style="margin-bottom: 24px;">
        <h3 style="color: #1a1a2e; margin: 0 0 12px 0; font-size: 16px;">Option 1: Renew for Free</h3>
        <p style="color: #666; margin: 0 0 16px 0; font-size: 14px;">
          Reactivate your listing for another 90 days at no cost.
        </p>
        <a href="${BASE_URL}/seller-dashboard?action=renew&listing=${listingId}" 
           style="display: inline-block; background: #22c55e; color: #fff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600;">
          Renew Free Listing
        </a>
      </div>
      
      <div style="margin-bottom: 24px; padding-top: 24px; border-top: 1px solid #eee;">
        <h3 style="color: #1a1a2e; margin: 0 0 12px 0; font-size: 16px;">Option 2: Upgrade for More Visibility</h3>
        <p style="color: #666; margin: 0 0 16px 0; font-size: 14px;">
          Get featured placement, priority search, and unlimited listing duration.
        </p>
        <a href="${BASE_URL}/list-your-laundromat?upgrade=${listingId}" 
           style="display: inline-block; background: #C8A661; color: #1a1a2e; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600;">
          Upgrade to Showcase ($99/mo)
        </a>
      </div>
      
      <p style="color: #999; font-size: 12px; margin: 24px 0 0 0; text-align: center;">
        After expiration, your listing will be hidden from search results but not deleted. You can reactivate it anytime.
      </p>
    </div>
    
    <div style="text-align: center; padding: 20px; color: #999; font-size: 12px;">
      <p style="margin: 0;">© ${new Date().getFullYear()} WashBizHub. All rights reserved.</p>
      <p style="margin: 8px 0 0 0;">
        <a href="${BASE_URL}/seller-dashboard" style="color: #C8A661; text-decoration: none;">Manage Listings</a> |
        <a href="${BASE_URL}/help-center" style="color: #C8A661; text-decoration: none;">Help Center</a>
      </p>
    </div>
  </div>
</body>
</html>
  `.trim();

  const text = `
Your listing "${listingTitle}" expires in ${daysUntilExpiry} day${daysUntilExpiry > 1 ? 's' : ''}

Your free listing has been active for nearly 90 days. To keep your laundromat visible to buyers:

Option 1: Renew for Free
Reactivate your listing for another 90 days at no cost.
${BASE_URL}/seller-dashboard?action=renew&listing=${listingId}

Option 2: Upgrade for More Visibility
Get featured placement, priority search, and unlimited duration.
${BASE_URL}/list-your-laundromat?upgrade=${listingId}

After expiration, your listing will be hidden but not deleted. You can reactivate it anytime.

- The WashBizHub Team
  `.trim();

  return sendEmail({ to: email, subject, html, text });
}

/**
 * Send listing published confirmation
 */
export async function sendListingPublishedEmail(
  userId: string,
  listingId: string,
  listingTitle: string,
  tier: string,
  expiresAt: Date | null
): Promise<EmailResult> {
  const email = await getUserEmail(userId);
  if (!email) {
    return { success: false, error: 'User email not found' };
  }

  const subject = `Your listing "${listingTitle}" is now live on WashBizHub!`;
  const tierName = tier === 'diamond' ? 'Diamond' : tier === 'showcase' ? 'Showcase' : 'Free';
  const expirationText = expiresAt 
    ? `Your free listing will be active until ${expiresAt.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })} (90 days).`
    : `Your ${tierName} listing is active as long as your subscription is active.`;

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f5f5f5;">
  <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); border-radius: 12px; padding: 32px; text-align: center;">
      <h1 style="color: #C8A661; margin: 0 0 8px 0; font-size: 28px;">WashBizHub</h1>
      <p style="color: #ffffff; margin: 0; opacity: 0.8;">The #1 Laundromat Resource</p>
    </div>
    
    <div style="background: #ffffff; border-radius: 12px; padding: 32px; margin-top: 20px;">
      <div style="text-align: center; margin-bottom: 24px;">
        <div style="width: 64px; height: 64px; background: #22c55e; border-radius: 50%; margin: 0 auto 16px; display: flex; align-items: center; justify-content: center;">
          <span style="font-size: 32px;">✓</span>
        </div>
        <h2 style="color: #1a1a2e; margin: 0;">Your Listing is Live!</h2>
      </div>
      
      <div style="background: #f8f9fa; border-radius: 8px; padding: 16px; margin-bottom: 24px;">
        <p style="margin: 0 0 8px 0; color: #1a1a2e; font-weight: 600;">${listingTitle}</p>
        <p style="margin: 0; color: #666; font-size: 14px;">Package: ${tierName}</p>
      </div>
      
      <p style="color: #666; line-height: 1.6; margin: 0 0 24px 0;">
        ${expirationText}
      </p>
      
      <div style="text-align: center;">
        <a href="${BASE_URL}/listing/${listingId}" 
           style="display: inline-block; background: #C8A661; color: #1a1a2e; padding: 14px 28px; border-radius: 8px; text-decoration: none; font-weight: 600;">
          View Your Listing
        </a>
      </div>
      
      <div style="margin-top: 32px; padding-top: 24px; border-top: 1px solid #eee;">
        <h3 style="color: #1a1a2e; margin: 0 0 16px 0; font-size: 16px;">Next Steps:</h3>
        <ul style="color: #666; margin: 0; padding-left: 20px; line-height: 1.8;">
          <li>Add more photos to attract buyers</li>
          <li>Complete your financial details for CLEANBI scoring</li>
          <li>Respond quickly to buyer inquiries</li>
        </ul>
      </div>
    </div>
    
    <div style="text-align: center; padding: 20px; color: #999; font-size: 12px;">
      <p style="margin: 0;">© ${new Date().getFullYear()} WashBizHub. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
  `.trim();

  return sendEmail({ to: email, subject, html });
}
