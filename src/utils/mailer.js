



const nodemailer = require("nodemailer");
require("dotenv").config();

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  secure: true,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});



const sendComplaintEmailToCompany = async (userEmail, message) => {
  const mailOptions = {
    from: `"Kuku Support" <${process.env.SMTP_USER}>`,  
    to: process.env.COMPANY_SUPPORT,
    subject: `New Message from ${userEmail}`,
    replyTo: userEmail,
    text: `User Email: ${userEmail}\n\nMessage: ${message}`,
    html: `
      <div style="font-family: Arial, sans-serif; padding: 20px; background: #f4f4f4; border-radius: 10px;">
        <h3 style="color: #e4086f;">New Message Received ⚡</h3>
        <p><strong>From User:</strong> ${userEmail}</p>
        <p><strong>Message:</strong></p>
        <blockquote style="background:#fde504; padding:15px; border-radius:8px; color:#000;">
          ${message.replace(/\n/g, "<br>")}
        </blockquote>
        <p style="background:#fff; padding:10px; border-left:4px solid #e4086f;">
          🔥 <strong>Reply directly to user:</strong> Just hit Reply – it will go to ${userEmail}
        </p>
      </div>
    `,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log("✅ Email sent to company:", info.response);
  } catch (error) {
    console.error("❌ Failed to send email to company:", error);
  }
};

// Confirmation Email to User
const sendConfirmationEmailToUser = async (userEmail, message) => {
  const mailOptions = {
    from: `"Kuku Support" <${process.env.SMTP_USER}>`,
    to: userEmail,
    subject: "We've Received Your Message! 🎉",
    html: `
      <div style="font-family: Arial, sans-serif; background: #f9f9f9; padding: 30px; border-radius: 15px; max-width: 600px; margin: auto;">
        <h2 style="color: #e4086f;">Hello! 👋</h2>
        <p>Thank you for contacting <strong>KUKU</strong>!</p>
        <p><strong>Your message:</strong></p>
        <div style="background: #fde504; padding: 20px; border-radius: 10px; margin: 20px 0; color: #000;">
          ${message.replace(/\n/g, "<br>")}
        </div>
        <p>Our team will get back to you within <strong>24 hours</strong>.</p>
        <p>Team KUKU 💖</p>
        <hr style="border: 1px solid #ddd;">
        <small>Need help? Reply to this email or write to <a href="mailto:Support@letskuku.com">Support@letskuku.com</a></small>
      </div>
    `,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log("✅ Confirmation email sent to user:", info.response);
  } catch (error) {
    console.error("❌ Failed to send confirmation email:", error);
  }
};



const sendReplyEmailToUser = async (userEmail, adminMessage, complaintId) => {
  // const ticketLink = `http://localhost:3001/support?ticket=${complaintId}`;
  const ticketLink = `https://kuku.moshimoshi.cloud/support?ticket=${complaintId}`;

  await transporter.sendMail({
    from: '"KUKU Support" <support@letskuku.com>', // ← YE FIXED
    to: userEmail,
    subject: "Re: Your Support Ticket – We Replied!",
    text: `Hi!\n\nAdmin replied: "${adminMessage}"\n\nView full thread: ${ticketLink}\n\nThanks,\nKUKU Support Team`,
    html: `
      <h2>Hi!</h2>
      <p>Our support team replied to your ticket:</p>
      <blockquote style="background:#f0f0f0;padding:15px;border-left:5px solid #e4086f;">
        ${adminMessage}
      </blockquote>
      <p><a href="${ticketLink}" style="background:#e4086f;color:white;padding:10px 20px;text-decoration:none;border-radius:5px;">View Full Conversation</a></p>
      <p>Thanks,<br><strong>KUKU Support Team</strong></p>
      <hr>
      <small>Ticket ID: ${complaintId}</small>
    `,
  });

  console.log("✅ Reply email sent to user:", userEmail);
};

module.exports = { 
  sendComplaintEmailToCompany, 
  sendConfirmationEmailToUser,
  sendReplyEmailToUser
};