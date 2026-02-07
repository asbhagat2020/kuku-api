
const Complaint = require("../models/Complaint");
const {
  sendComplaintEmailToCompany,
  sendConfirmationEmailToUser,
  sendReplyEmailToUser,
} = require("../utils/mailer");

exports.handleComplaint = async (userEmail, message) => {
  try {
    if (!userEmail || !message?.trim()) {
      throw new Error("User email and message are required");
    }

    const complaint = new Complaint({
      userEmail: userEmail,
      status: "pending",
      messages: [
        {
          sender: "user",
          message: message.trim(),
          sentAt: new Date(),
        },
      ],
    });

    await complaint.save();
    console.log("Complaint saved successfully:", complaint._id);
    console.log("User message saved:", complaint.messages[0].message);

    await sendComplaintEmailToCompany(userEmail, message.trim());
    await sendConfirmationEmailToUser(userEmail, message.trim());

    return complaint;
  } catch (error) {
    console.error("Complaint Service Error:", error);
    throw new Error(`Failed to handle complaint: ${error.message}`);
  }
};

exports.addReply = async (complaintId, adminMessage) => {
  try {
    const complaint = await Complaint.findById(complaintId);
    if (!complaint) {
      throw new Error("Complaint not found");
    }

    complaint.messages.push({
      sender: "admin",
      message: adminMessage.trim(),
      sentAt: new Date(),
    });

    complaint.status = "completed";
    await complaint.save();

    console.log("Admin reply added to complaint:", complaintId);

    await sendReplyEmailToUser(complaint.userEmail, adminMessage.trim(), complaint._id);

    return complaint;
  } catch (error) {
    console.error("Add reply error:", error);
    throw error;
  }
};