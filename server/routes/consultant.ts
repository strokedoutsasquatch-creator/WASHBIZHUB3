import { Router } from 'express';
import { z } from 'zod';

const router = Router();

const inquirySchema = z.object({
  firstName: z.string().min(2),
  lastName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(10),
  businessName: z.string().min(3),
  inquiryType: z.enum(['new-business', 'expansion', 'optimization', 'troubleshooting', 'financing', 'other']),
  message: z.string().min(20),
  budget: z.string().optional(),
  timeline: z.string().optional(),
});

// Consultation request schema (from consultation page)
const consultationSchema = z.object({
  packageType: z.string().min(1),
  consultationType: z.string().min(1),
  businessStage: z.string().min(1),
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional(),
  location: z.string().optional(),
  budget: z.string().optional(),
  timeline: z.string().optional(),
  message: z.string().min(10),
  preferredDate: z.string().optional(),
});

// Send email via Resend to consult@washbizhub.com
async function sendConsultationEmail(subject: string, htmlContent: string, textContent: string): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error('Resend API key not configured');
    return false;
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'WashBizHub Consultations <consultations@washbizhub.com>',
        to: ['consult@washbizhub.com', 'nick@washbizhub.com'],
        subject,
        text: textContent,
        html: htmlContent,
      }),
    });

    if (response.ok) {
      console.log('✅ Consultation email sent to consult@washbizhub.com');
      return true;
    } else {
      const error = await response.text();
      console.error('❌ Failed to send consultation email:', error);
      return false;
    }
  } catch (error) {
    console.error('❌ Error sending consultation email:', error);
    return false;
  }
}

// Submit consultant inquiry - routes to consult@washbizhub.com
router.post('/inquiry', async (req, res) => {
  try {
    const data = inquirySchema.parse(req.body);
    
    const textContent = `
New Consultant Inquiry from ${data.firstName} ${data.lastName}

Contact Information:
- Email: ${data.email}
- Phone: ${data.phone}
- Business: ${data.businessName}

Inquiry Type: ${data.inquiryType}
Budget: ${data.budget || 'Not specified'}
Timeline: ${data.timeline || 'Not specified'}

Message:
${data.message}
    `;

    const htmlContent = `
<div style="font-family: system-ui, -apple-system, sans-serif; max-width: 600px; margin: 0 auto;">
  <div style="background: linear-gradient(135deg, #0A1628 0%, #1e3a5f 100%); padding: 24px; border-radius: 8px 8px 0 0;">
    <h1 style="color: #C8A661; margin: 0; font-size: 24px;">🎯 New Consultation Inquiry</h1>
  </div>
  <div style="background: #fff; padding: 24px; border: 1px solid #e5e5e5; border-top: none; border-radius: 0 0 8px 8px;">
    <h2 style="color: #0A1628; margin-top: 0;">From: ${data.firstName} ${data.lastName}</h2>
    
    <div style="background: #f8f9fa; padding: 16px; border-radius: 8px; margin: 16px 0;">
      <h3 style="color: #1e3a5f; margin-top: 0;">Contact Information</h3>
      <p style="margin: 8px 0;"><strong>Email:</strong> <a href="mailto:${data.email}">${data.email}</a></p>
      <p style="margin: 8px 0;"><strong>Phone:</strong> <a href="tel:${data.phone}">${data.phone}</a></p>
      <p style="margin: 8px 0;"><strong>Business:</strong> ${data.businessName}</p>
    </div>
    
    <div style="background: #f8f9fa; padding: 16px; border-radius: 8px; margin: 16px 0;">
      <h3 style="color: #1e3a5f; margin-top: 0;">Inquiry Details</h3>
      <p style="margin: 8px 0;"><strong>Type:</strong> ${data.inquiryType}</p>
      <p style="margin: 8px 0;"><strong>Budget:</strong> ${data.budget || 'Not specified'}</p>
      <p style="margin: 8px 0;"><strong>Timeline:</strong> ${data.timeline || 'Not specified'}</p>
    </div>
    
    <div style="background: #f8f9fa; padding: 16px; border-radius: 8px; margin: 16px 0;">
      <h3 style="color: #1e3a5f; margin-top: 0;">Message</h3>
      <p style="margin: 0; white-space: pre-wrap;">${data.message}</p>
    </div>
    
    <p style="color: #666; font-size: 12px; margin-top: 24px;">
      Submitted at ${new Date().toLocaleString('en-US', { timeZone: 'America/Chicago' })} CT
    </p>
  </div>
</div>`;

    console.log('📧 Consultation Inquiry received:', data.email);
    
    await sendConsultationEmail(
      `🎯 New Consultation Inquiry: ${data.firstName} ${data.lastName} - ${data.businessName}`,
      htmlContent,
      textContent
    );
    
    res.json({
      success: true,
      message: 'Inquiry received. We will contact you within 24 hours.',
      inquiryId: 'inquiry-' + Date.now(),
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ errors: error.errors });
    }
    res.status(500).json({ error: 'Failed to process inquiry' });
  }
});

// Submit consultation request (from Larry Larsen consultation page)
router.post('/consultation', async (req, res) => {
  try {
    const data = consultationSchema.parse(req.body);
    
    const packageNames: Record<string, string> = {
      quick_call: 'Quick Call ($197)',
      strategy_session: 'Strategy Session ($397)',
      vip_annual: 'VIP Annual ($1,997/year)',
      enterprise: 'Enterprise Retainer ($4,997/year)',
    };

    const textContent = `
🎯 NEW LARRY LARSEN CONSULTATION REQUEST

Package: ${packageNames[data.packageType] || data.packageType}
Consultation Type: ${data.consultationType}
Business Stage: ${data.businessStage}

Contact Information:
- Name: ${data.name}
- Email: ${data.email}
- Phone: ${data.phone || 'Not provided'}
- Location: ${data.location || 'Not provided'}

Project Details:
- Budget: ${data.budget || 'Not specified'}
- Timeline: ${data.timeline || 'Not specified'}
- Preferred Date: ${data.preferredDate || 'Flexible'}

Message:
${data.message}

Submitted: ${new Date().toLocaleString('en-US', { timeZone: 'America/Chicago' })} CT
    `;

    const htmlContent = `
<div style="font-family: system-ui, -apple-system, sans-serif; max-width: 600px; margin: 0 auto;">
  <div style="background: linear-gradient(135deg, #0A1628 0%, #C8A661 100%); padding: 24px; border-radius: 8px 8px 0 0;">
    <h1 style="color: #fff; margin: 0; font-size: 24px;">🎯 Larry Larsen Consultation Request</h1>
    <p style="color: #fff; opacity: 0.9; margin: 8px 0 0;">${packageNames[data.packageType] || data.packageType}</p>
  </div>
  <div style="background: #fff; padding: 24px; border: 1px solid #e5e5e5; border-top: none; border-radius: 0 0 8px 8px;">
    
    <div style="background: #C8A661; color: #fff; padding: 12px 16px; border-radius: 8px; margin-bottom: 16px;">
      <strong>Package:</strong> ${packageNames[data.packageType] || data.packageType}
    </div>
    
    <div style="background: #f8f9fa; padding: 16px; border-radius: 8px; margin: 16px 0;">
      <h3 style="color: #1e3a5f; margin-top: 0;">Contact Information</h3>
      <p style="margin: 8px 0;"><strong>Name:</strong> ${data.name}</p>
      <p style="margin: 8px 0;"><strong>Email:</strong> <a href="mailto:${data.email}">${data.email}</a></p>
      <p style="margin: 8px 0;"><strong>Phone:</strong> ${data.phone ? `<a href="tel:${data.phone}">${data.phone}</a>` : 'Not provided'}</p>
      <p style="margin: 8px 0;"><strong>Location:</strong> ${data.location || 'Not provided'}</p>
    </div>
    
    <div style="background: #f8f9fa; padding: 16px; border-radius: 8px; margin: 16px 0;">
      <h3 style="color: #1e3a5f; margin-top: 0;">Consultation Details</h3>
      <p style="margin: 8px 0;"><strong>Type:</strong> ${data.consultationType}</p>
      <p style="margin: 8px 0;"><strong>Business Stage:</strong> ${data.businessStage}</p>
      <p style="margin: 8px 0;"><strong>Budget:</strong> ${data.budget || 'Not specified'}</p>
      <p style="margin: 8px 0;"><strong>Timeline:</strong> ${data.timeline || 'Not specified'}</p>
      <p style="margin: 8px 0;"><strong>Preferred Date:</strong> ${data.preferredDate || 'Flexible'}</p>
    </div>
    
    <div style="background: #f8f9fa; padding: 16px; border-radius: 8px; margin: 16px 0;">
      <h3 style="color: #1e3a5f; margin-top: 0;">Client Message</h3>
      <p style="margin: 0; white-space: pre-wrap;">${data.message}</p>
    </div>
    
    <div style="background: #22c55e; color: #fff; padding: 12px 16px; border-radius: 8px; text-align: center;">
      <strong>ACTION REQUIRED:</strong> Follow up within 24 hours
    </div>
    
    <p style="color: #666; font-size: 12px; margin-top: 24px;">
      Submitted at ${new Date().toLocaleString('en-US', { timeZone: 'America/Chicago' })} CT
    </p>
  </div>
</div>`;

    console.log('📧 Larry Larsen Consultation Request:', data.email, data.packageType);
    
    await sendConsultationEmail(
      `🎯 Larry Larsen Consultation: ${data.name} - ${packageNames[data.packageType] || data.packageType}`,
      htmlContent,
      textContent
    );
    
    res.json({
      success: true,
      message: 'Consultation request received! Larry will contact you within 24 hours to schedule your session.',
      requestId: 'consult-' + Date.now(),
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ errors: error.errors });
    }
    console.error('Consultation error:', error);
    res.status(500).json({ error: 'Failed to process consultation request' });
  }
});

export default router;
