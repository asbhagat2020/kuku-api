const HomePageBanner = require("../models/homepageBanner");

const getBanner = async (req, res) => {
  try {
    const banners = await HomePageBanner.find();
    res.status(200).json({ success: true, data: banners });
  } catch (error) {
    res.status(500).json({ success: false, message: "Error fetching banners", error: error.message });
  }
};

const addBanner = async (req, res) => {
    try {
      const { bannerImage, title } = req.body;
      if (!bannerImage || !title) {
        return res.status(400).json({ success: false, message: "Banner image and title are required" });
      }
      const newBanner = new HomePageBanner({ bannerImage, title });
      await newBanner.save();
      res.status(201).json({ success: true, message: "Banner added successfully", data: newBanner });
    } catch (error) {
      res.status(500).json({ success: false, message: "Error adding banner", error: error.message });
    }
  };

  const editBanner = async (req, res) => {
    try {
      const { id } = req.params;
      const { bannerImage, title } = req.body;
      const updatedBanner = await HomePageBanner.findByIdAndUpdate(id, { bannerImage, title }, { new: true });
      if (!updatedBanner) {
        return res.status(404).json({ success: false, message: "Banner not found" });
      }
      res.status(200).json({ success: true, message: "Banner updated successfully", data: updatedBanner });
    } catch (error) {
      res.status(500).json({ success: false, message: "Error updating banner", error: error.message });
    }
  };
  
  const deleteBanner = async (req, res) => {
    try {
      const { id } = req.params;
      const deletedBanner = await HomePageBanner.findByIdAndDelete(id);
      if (!deletedBanner) {
        return res.status(404).json({ success: false, message: "Banner not found" });
      }
      res.status(200).json({ success: true, message: "Banner deleted successfully" });
    } catch (error) {
      res.status(500).json({ success: false, message: "Error deleting banner", error: error.message });
    }
  };
  
  module.exports = { getBanner, addBanner, editBanner, deleteBanner };