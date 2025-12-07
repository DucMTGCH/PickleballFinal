const nodemailer = require("nodemailer");
require("dotenv").config();

let transporter = null;

if (process.env.EMAIL_USER && process.env.EMAIL_PASSWORD) {
  transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER, 
      pass: process.env.EMAIL_PASSWORD,
    },
  });
  
  transporter.verify((error, success) => {
    if (error) {
      console.error("❌ Email service verification failed:", error.message);
    } else {
      console.log("✓ Email service configured successfully");
    }
  });
} else {
  console.warn("⚠️ Email service not configured (missing EMAIL_USER or EMAIL_PASSWORD)");
}

const sendBookingReminder = async (bookingInfo) => {
  const {
    userEmail,
    userName,
    fieldName,
    location,
    bookingDate,
    startTime,
    endTime,
    amount,
    minutesUntil,
  } = bookingInfo;

  // Format ngày
  const dateStr = new Date(bookingDate).toLocaleDateString("vi-VN", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  // Template email HTML
  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <style>
        body {
          font-family: Arial, sans-serif;
          line-height: 1.6;
          color: #333;
          max-width: 600px;
          margin: 0 auto;
          padding: 20px;
        }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>Court Booking Reminder</h1>
        <p>PackBall - Sports Court Booking System</p>
      </div>
      
      <div class="content">
        <p>Hello <strong>${userName}</strong>,</p>
        
        <div class="reminder-badge">
           ${minutesUntil} minutes until your booking time!
        </div>
        
        <div class="info-box">
          <h3 style="margin-top: 0; color: #1c4532;">Booking Information</h3>
          <div class="info-row">
            <span class="label">Court Name:</span>
            <span class="value">${fieldName}</span>
          </div>
          <div class="info-row">
            <span class="label">Address:</span>
            <span class="value">${location}</span>
          </div>
          <div class="info-row">
            <span class="label">Booking Date:</span>
            <span class="value">${dateStr}</span>
          </div>
          <div class="info-row">
            <span class="label">Time Slot:</span>
            <span class="value">${startTime} - ${endTime}</span>
          </div>
          <div class="info-row">
            <span class="label">Amount:</span>
            <span class="value">${amount.toLocaleString("vi-VN")} VND</span>
          </div>
        </div>
        
        <p style="margin-top: 25px;">
          <strong>Note:</strong> Please arrive on time to avoid affecting your booking and other customers.
        </p>
        
        <p>Have a great game!</p>
      </div>
      
      <div class="footer">
        <p>Best regards,<br>The PackBall Team</p>
        <p>This is an automated email, please do not reply.</p>
      </div>
    </body>
    </html>
  `;

  // Text version (fallback)
  const textContent = `
    Court Booking Reminder - PackBall
    
    Hello ${userName},
    
    ${minutesUntil} minutes until your booking time!
    
    Booking Information:
    - Court Name: ${fieldName}
    - Address: ${location}
    - Booking Date: ${dateStr}
    - Time Slot: ${startTime} - ${endTime}
    - Amount: ${amount.toLocaleString("vi-VN")} VND
    
    Please arrive on time to avoid affecting your booking.
    
    Have a great game!
    
    Best regards,
    The PackBall Team
  `;

  const mailOptions = {
    from: `"PackBall" <${process.env.EMAIL_USER}>`,
    to: userEmail,
    subject: `Reminder: ${minutesUntil} minutes until your booking at ${fieldName}`,
    text: textContent,
    html: htmlContent,
  };

  try {
    if (!transporter) {
      console.warn(`Cannot send email to ${userEmail}: Email service not configured`);
      return { success: false, error: "Email service not configured" };
    }
    
    const info = await transporter.sendMail(mailOptions);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error(`Error sending email to ${userEmail}:`, error);
    return { success: false, error: error.message };
  }
};

const sendOwnerApprovalEmail = async ({ ownerEmail, businessName }) => {
  if (!ownerEmail) {
    return { success: false, error: "No owner email provided" };
  }

  const htmlContent = `
    <!DOCTYPE html>
    <html lang="vi">
    <head>
      <meta charset="UTF-8" />
      <style>
        body { font-family: "Segoe UI", Arial, sans-serif; color: #1f2937; }
        .container { max-width: 640px; margin: 0 auto; padding: 24px; background: #f9fafb; border-radius: 16px; border: 1px solid #e5e7eb; }
        .header { text-align: center; padding-bottom: 16px; border-bottom: 1px solid #e5e7eb; }
        .badge { display: inline-block; padding: 6px 16px; border-radius: 999px; background: #d1fae5; color: #047857; font-weight: 600; font-size: 14px; margin-top: 12px; }
        .content { padding: 24px 0; line-height: 1.8; }
        .cta { margin-top: 24px; text-align: center; }
        .cta a { padding: 12px 24px; border-radius: 999px; background: #2563eb; color: white; text-decoration: none; font-weight: 600; display: inline-block; }
        .footer { margin-top: 24px; font-size: 12px; color: #6b7280; text-align: center; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h2>Congratulations ${businessName || "Field Owner"}</h2>
          <div class="badge">Your account has been approved</div>
        </div>
        <div class="content">
          <p>Hello ${businessName || "Field Owner"},</p>
          <p>
            The PackBall team notifies that your field owner account has been <strong>approved by admin</strong>.
            You can now log in and start managing fields, opening schedules to receive bookings right on the system.
          </p>
          <p>
            If you have any questions during use, please reply to this email for support.
          </p>
        </div>
        <div class="cta">
          <a href="${process.env.CLIENT_URL || "http://localhost:5173"}" target="_blank">Login Now</a>
        </div>
        <div class="footer">
          This is an automated email from PackBall system. Please do not reply directly to this email.
        </div>
      </div>
    </body>
    </html>
  `;

  const mailOptions = {
    from: `"PackBall" <${process.env.EMAIL_USER}>`,
    to: ownerEmail,
    subject: "PackBall - Field Owner Account Approved",
    html: htmlContent,
    text: `Congratulations, field owner account ${businessName || ""} has been approved. You can now log in to the PackBall system.`,
  };

  try {
    if (!transporter) {
      return { success: false, error: "Email service not configured" };
    }

    const info = await transporter.sendMail(mailOptions);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

module.exports = { sendBookingReminder, sendOwnerApprovalEmail };

