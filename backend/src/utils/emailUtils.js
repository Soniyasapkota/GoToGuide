const nodemailer = require('nodemailer');
const crypto = require('crypto');

// Create transporter
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  secure: false, // true for 465, false for other ports
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD
  }
});

// Verify email configuration
const verifyEmailConfig = async () => {
  try {
    await transporter.verify();
    console.log('Email server is ready to send messages');
  } catch (error) {
    console.error('Email configuration error:', error);
  }
};

// Generate verification token
const generateVerificationToken = () => {
  return crypto.randomBytes(32).toString('hex');
};

// Generate token expiry (24 hours from now)
const generateTokenExpiry = () => {
  return new Date(Date.now() + 24 * 60 * 60 * 1000);
};

// Send email verification
const sendVerificationEmail = async (email, name, token) => {
  const verificationUrl = `${process.env.FRONTEND_URL}/verify-email/${token}`;
  
  const mailOptions = {
    from: `"GoToGuide" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: 'Verify Your Email - GoToGuide',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #f97316 0%, #ea580c 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px; }
            .button { display: inline-block; background: #f97316; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; margin: 20px 0; font-weight: bold; }
            .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Welcome to GoToGuide!</h1>
            </div>
            <div class="content">
              <h2>Hi ${name},</h2>
              <p>Thank you for registering with GoToGuide. To complete your registration, please verify your email address by clicking the button below:</p>
              <div style="text-align: center;">
                <a href="${verificationUrl}" class="button">Verify Email Address</a>
              </div>
              <p>Or copy and paste this link into your browser:</p>
              <p style="word-break: break-all; color: #666; font-size: 14px;">${verificationUrl}</p>
              <p><strong>This link will expire in 24 hours.</strong></p>
              <p>If you didn't create an account with GoToGuide, please ignore this email.</p>
            </div>
            <div class="footer">
              <p>&copy; 2024 GoToGuide. All rights reserved.</p>
            </div>
          </div>
        </body>
      </html>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`✉️ Verification email sent to ${email}`);
  } catch (error) {
    console.error('Error sending verification email:', error);
    throw error;
  }
};

// Send guide verification notification to admin
const sendGuideVerificationNotification = async (guideName, guideEmail) => {
  const adminEmail = process.env.ADMIN_EMAIL || process.env.EMAIL_USER;
  
  const mailOptions = {
    from: `"GoToGuide" <${process.env.EMAIL_USER}>`,
    to: adminEmail,
    subject: 'New Guide Registration - Pending Verification',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #dc2626 0%, #f97316 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px; }
            .info-box { background: white; border-left: 4px solid #f97316; padding: 15px; margin: 20px 0; }
            .button { display: inline-block; background: #dc2626; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; margin: 20px 0; font-weight: bold; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🔔 New Guide Registration</h1>
            </div>
            <div class="content">
              <h2>Admin Action Required</h2>
              <p>A new guide has registered and requires verification:</p>
              <div class="info-box">
                <p><strong>Name:</strong> ${guideName}</p>
                <p><strong>Email:</strong> ${guideEmail}</p>
                <p><strong>Status:</strong> Pending Verification</p>
              </div>
              <p>Please review the guide's documents and approve or reject their application from the admin dashboard.</p>
              <div style="text-align: center;">
                <a href="${process.env.FRONTEND_URL}/admin/dashboard" class="button">Go to Admin Dashboard</a>
              </div>
            </div>
          </div>
        </body>
      </html>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`✉️ Admin notification sent for guide: ${guideName}`);
  } catch (error) {
    console.error('Error sending admin notification:', error);
    // Don't throw error - this is not critical
  }
};

// Send guide approval email
const sendGuideApprovalEmail = async (email, name) => {
  const mailOptions = {
    from: `"GoToGuide" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: '🎉 Your Guide Account Has Been Approved!',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #16a34a 0%, #15803d 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px; }
            .success-badge { background: #dcfce7; color: #166534; padding: 10px 20px; border-radius: 20px; display: inline-block; font-weight: bold; margin: 20px 0; }
            .button { display: inline-block; background: #16a34a; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; margin: 20px 0; font-weight: bold; }
            .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🎉 Congratulations!</h1>
            </div>
            <div class="content">
              <h2>Hi ${name},</h2>
              <div style="text-align: center;">
                <span class="success-badge">✓ ACCOUNT APPROVED</span>
              </div>
              <p>Great news! Your guide account has been approved by our admin team. You can now access all guide features and start creating tours.</p>
              <p><strong>What's next?</strong></p>
              <ul>
                <li>Log in to your guide dashboard</li>
                <li>Complete your profile</li>
                <li>Create your first tour</li>
                <li>Start connecting with tourists</li>
              </ul>
              <div style="text-align: center;">
                <a href="${process.env.FRONTEND_URL}/guide/dashboard" class="button">Go to Dashboard</a>
              </div>
              <p>If you have any questions, feel free to contact our support team.</p>
            </div>
            <div class="footer">
              <p>&copy; 2024 GoToGuide. All rights reserved.</p>
            </div>
          </div>
        </body>
      </html>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`✉️ Approval email sent to ${email}`);
  } catch (error) {
    console.error('Error sending approval email:', error);
    throw error;
  }
};

// Send guide rejection email
const sendGuideRejectionEmail = async (email, name, reason) => {
  const mailOptions = {
    from: `"GoToGuide" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: 'Guide Application Update - GoToGuide',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #dc2626 0%, #991b1b 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px; }
            .reason-box { background: #fee2e2; border-left: 4px solid #dc2626; padding: 20px; margin: 20px 0; border-radius: 5px; }
            .button { display: inline-block; background: #f97316; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; margin: 20px 0; font-weight: bold; }
            .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Guide Application Update</h1>
            </div>
            <div class="content">
              <h2>Hi ${name},</h2>
              <p>Thank you for your interest in becoming a guide on GoToGuide. After careful review, we regret to inform you that your guide application has not been approved at this time.</p>
              <div class="reason-box">
                <h3 style="margin-top: 0; color: #991b1b;">Reason for Rejection:</h3>
                <p style="margin-bottom: 0;">${reason}</p>
              </div>
              <p><strong>What can you do?</strong></p>
              <ul>
                <li>Review the reason provided above</li>
                <li>Prepare proper documentation addressing the concerns</li>
                <li>Resubmit your application with updated documents</li>
                <li>Contact our support team if you need clarification</li>
              </ul>
              <p>We encourage you to address the issues mentioned and resubmit your application. We look forward to potentially welcoming you as a guide in the future.</p>
              <div style="text-align: center;">
                <a href="${process.env.FRONTEND_URL}/guide/verification" class="button">Resubmit Application</a>
              </div>
            </div>
            <div class="footer">
              <p>&copy; 2024 GoToGuide. All rights reserved.</p>
              <p>Need help? Contact us at support@gotoguide.com</p>
            </div>
          </div>
        </body>
      </html>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`✉️ Rejection email sent to ${email}`);
  } catch (error) {
    console.error('Error sending rejection email:', error);
    throw error;
  }
};

// Send document submission notification to guide
const sendDocumentSubmissionConfirmation = async (email, name) => {
  const mailOptions = {
    from: `"GoToGuide" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: 'Documents Received - Under Review',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #f97316 0%, #ea580c 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px; }
            .status-badge { background: #fef3c7; color: #92400e; padding: 10px 20px; border-radius: 20px; display: inline-block; font-weight: bold; margin: 20px 0; }
            .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>📄 Documents Received</h1>
            </div>
            <div class="content">
              <h2>Hi ${name},</h2>
              <div style="text-align: center;">
                <span class="status-badge">⏳ UNDER REVIEW</span>
              </div>
              <p>We have successfully received your verification documents. Our admin team is currently reviewing them.</p>
              <p><strong>What happens next?</strong></p>
              <ul>
                <li>Our team will review your documents within 1-3 business days</li>
                <li>You'll receive an email notification once the review is complete</li>
                <li>If approved, you'll get immediate access to the guide dashboard</li>
                <li>If additional information is needed, we'll reach out to you</li>
              </ul>
              <p>Thank you for your patience. We're excited to have you join our community of guides!</p>
            </div>
            <div class="footer">
              <p>&copy; 2024 GoToGuide. All rights reserved.</p>
            </div>
          </div>
        </body>
      </html>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`✉️ Document submission confirmation sent to ${email}`);
  } catch (error) {
    console.error('Error sending document confirmation email:', error);
    // Don't throw - this is not critical
  }
};

// Send tour approval email
const sendTourApprovalEmail = async (email, guideName, tourTitle, tourId) => {
  const mailOptions = {
    from: `"GoToGuide" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: `🎉 Your Tour "${tourTitle}" Has Been Approved!`,
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #16a34a 0%, #15803d 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px; }
            .success-badge { background: #dcfce7; color: #166534; padding: 10px 20px; border-radius: 20px; display: inline-block; font-weight: bold; margin: 20px 0; }
            .button { display: inline-block; background: #16a34a; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; margin: 20px 0; font-weight: bold; }
            .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🎉 Tour Approved!</h1>
            </div>
            <div class="content">
              <h2>Hi ${guideName},</h2>
              <div style="text-align: center;">
                <span class="success-badge">✓ TOUR APPROVED</span>
              </div>
              <p>Great news! Your tour <strong>"${tourTitle}"</strong> has been approved by our admin team and is now visible to all tourists on the platform.</p>
              <p><strong>What's next?</strong></p>
              <ul>
                <li>Your tour is now live and bookable by tourists</li>
                <li>You'll receive notifications when tourists book your tour</li>
                <li>Manage bookings from your guide dashboard</li>
                <li>Keep your tour information up to date</li>
              </ul>
              <div style="text-align: center;">
                <a href="${process.env.FRONTEND_URL}/guide/tours/${tourId}" class="button">View Tour</a>
              </div>
              <p>Good luck with your bookings!</p>
            </div>
            <div class="footer">
              <p>&copy; 2024 GoToGuide. All rights reserved.</p>
            </div>
          </div>
        </body>
      </html>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`✉️ Tour approval email sent to ${email}`);
  } catch (error) {
    console.error('Error sending tour approval email:', error);
    throw error;
  }
};

// Send tour rejection email
const sendTourRejectionEmail = async (email, guideName, tourTitle, reason, tourId) => {
  const mailOptions = {
    from: `"GoToGuide" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: `Tour Review Update - "${tourTitle}"`,
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #dc2626 0%, #991b1b 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px; }
            .reason-box { background: #fee2e2; border-left: 4px solid #dc2626; padding: 20px; margin: 20px 0; border-radius: 5px; }
            .button { display: inline-block; background: #f97316; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; margin: 20px 0; font-weight: bold; }
            .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Tour Review Update</h1>
            </div>
            <div class="content">
              <h2>Hi ${guideName},</h2>
              <p>Thank you for submitting your tour <strong>"${tourTitle}"</strong>. After careful review, we need you to make some changes before we can approve it.</p>
              <div class="reason-box">
                <h3 style="margin-top: 0; color: #991b1b;">Reason for Request:</h3>
                <p style="margin-bottom: 0;">${reason}</p>
              </div>
              <p><strong>What to do next:</strong></p>
              <ul>
                <li>Review the feedback provided above</li>
                <li>Edit your tour to address the concerns</li>
                <li>Resubmit for review</li>
                <li>Contact support if you need clarification</li>
              </ul>
              <p>Once you make the necessary updates, we'll review your tour again as quickly as possible.</p>
              <div style="text-align: center;">
                <a href="${process.env.FRONTEND_URL}/guide/tours/edit/${tourId}" class="button">Edit Tour</a>
              </div>
            </div>
            <div class="footer">
              <p>&copy; 2024 GoToGuide. All rights reserved.</p>
              <p>Need help? Contact us at support@gotoguide.com</p>
            </div>
          </div>
        </body>
      </html>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`✉️ Tour rejection email sent to ${email}`);
  } catch (error) {
    console.error('Error sending tour rejection email:', error);
    throw error;
  }
};

const sendPasswordResetEmail = async (email, name, token) => {
  const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${token}`;

  const mailOptions = {
    from: `"TourNepal Support" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: 'Reset Your Password',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #ea580c;">Password Reset Request</h2>
        <p>Hi ${name},</p>
        <p>We received a request to reset your password. Click the button below to choose a new password:</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${resetUrl}" style="background-color: #ea580c; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
            Reset Password
          </a>
        </div>
        <p style="color: #666; font-size: 14px;">This link expires in <strong>1 hour</strong>.</p>
        <p style="color: #666; font-size: 14px;">If you did not request a password reset, please ignore this email — your password will remain unchanged.</p>
        <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;" />
        <p style="color: #999; font-size: 12px;">TourNepal — connecting travelers with local guides</p>
      </div>
    `
  };

  await transporter.sendMail(mailOptions);
};

const sendAccountLockedEmail = async (email, name, minutes) => {
  const mailOptions = {
    from: `"GoToGuide Security" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: '⚠️ Account Temporarily Locked — GoToGuide',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #dc2626;">Account Temporarily Locked</h2>
        <p>Hi ${name},</p>
        <p>Your GoToGuide account has been temporarily locked because there were <strong>5 failed login attempts</strong>.</p>
        <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 16px; margin: 20px 0;">
          <p style="margin: 0; color: #991b1b; font-weight: bold;">Account locked for ${minutes} minutes.</p>
          <p style="margin: 8px 0 0; color: #b91c1c; font-size: 14px;">You can try again after the lockout period expires.</p>
        </div>
        <p>If this wasn't you, your account may be under attack. We recommend:</p>
        <ul style="color: #374151;">
          <li>Resetting your password immediately after the lockout expires</li>
          <li>Using a strong, unique password</li>
          <li>Contacting support at support@gotoguide.com if you need help</li>
        </ul>
        <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;" />
        <p style="color: #999; font-size: 12px;">GoToGuide Security Team</p>
      </div>
    `
  };
  await transporter.sendMail(mailOptions);
};

module.exports = {
  verifyEmailConfig,
  generateVerificationToken,
  generateTokenExpiry,
  sendVerificationEmail,
  sendGuideVerificationNotification,
  sendGuideApprovalEmail,
  sendGuideRejectionEmail,
  sendDocumentSubmissionConfirmation,
  sendTourApprovalEmail,
  sendTourRejectionEmail,
  sendPasswordResetEmail,
  sendAccountLockedEmail
};