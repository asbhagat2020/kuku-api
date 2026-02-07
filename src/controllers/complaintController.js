

const {
  handleComplaint,
  addReply,
} = require("../services/complaintService");
const Complaint = require("../models/Complaint");

exports.submitComplaint = async (req, res) => {
  try {
    const { message } = req.body;
    if (!message?.trim()) {
      return res.status(400).json({ success: false, error: "Message is required" });
    }

    const userEmail = req.user?.email;
    if (!userEmail) {
      return res.status(401).json({ success: false, error: "User not authenticated" });
    }

    const complaint = await handleComplaint(userEmail, message.trim());

    return res.status(200).json({
      success: true,
      message: "Complaint submitted successfully",
      complaint,
    });
  } catch (error) {
    console.error("Error in submitComplaint:", error);
    return res.status(500).json({ success: false, error: error.message });
  }
};

exports.getAllComplaints = async (req, res) => {
  try {
    const complaints = await Complaint.find()
      .sort({ createdAt: -1 })
      .select("-__v");
    res.status(200).json(complaints);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

exports.getComplaintById = async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ success: false, error: "Complaint not found" });
    }
    res.status(200).json(complaint);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

exports.replyAndUpdateComplaint = async (req, res) => {
  try {
    const { adminMessage, status } = req.body;
    if (!adminMessage?.trim()) {
      return res.status(400).json({ success: false, error: "Reply message is required" });
    }

    const complaint = await addReply(req.params.id, adminMessage.trim());

    if (status && ["pending", "completed"].includes(status)) {
      complaint.status = status;
      await complaint.save();
    }

    res.status(200).json({
      success: true,
      message: "Reply sent and status updated",
      complaint,
    });
  } catch (error) {
    console.error("Error in replyAndUpdateComplaint:", error);
    res.status(500).json({ success: false, error: error.message });
  }
};

exports.deleteComplaint = async (req, res) => {
  try {
    const complaint = await Complaint.findByIdAndDelete(req.params.id);
    if (!complaint) {
      return res.status(404).json({ success: false, error: "Complaint not found" });
    }
    res.status(200).json({ success: true, message: "Complaint deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};