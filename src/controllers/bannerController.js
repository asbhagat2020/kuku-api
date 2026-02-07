const Banner=require('../models/banner')

exports.createBanner = async (req, res) => {
    try {
        const { title, imageUrl, linkUrl, startDate, endDate, isActive } = req.body;

        // Validate required fields
        if (!title || !imageUrl) {
          return res.status(400).json({
            success: false,
            message: 'Title and image URL are required'
          });
        }

        // Create new banner
        const newBanner = new Banner({
          title,
          imageUrl,
          linkUrl,
          startDate,
          endDate,
          isActive: isActive !== undefined ? isActive : true
        });

        // Save banner to database
        const savedBanner = await newBanner.save();

        return res.status(201).json({
          success: true,
          message: 'Banner created successfully',
          data: savedBanner
        });
      } catch (error) {
        console.error('Error creating banner:', error);
        return res.status(500).json({
          success: false,
          message: 'Error creating banner',
          error: error.message
        });
      }
};
exports.getAllBanner = async (req, res) => {
    try {
        const banners = await Banner.find({});

        return res.status(200).json({
          success: true,
          count: banners.length,
          data: banners
        });
      } catch (error) {
        console.error('Error fetching banners:', error);
        return res.status(500).json({
          success: false,
          message: 'Error fetching banners',
          error: error.message
        });
      }
};

exports.updateBanner = async (req, res) => {
  console.log("updateBanner")
  try {
    const { id } = req.params;
    const { title, imageUrl, linkUrl, startDate, endDate, isActive } = req.body;
    console.log("updateBanner",title, imageUrl, linkUrl, startDate, endDate, isActive)
    if (!title || !imageUrl) {
      return res.status(400).json({ success: false, message: "Title and image URL are required" });
    }

    const banner = await Banner.findById(id);
    if (!banner) {
      return res.status(404).json({ success: false, message: "Banner not found" });
    }

    banner.title = title;
    banner.imageUrl = imageUrl;
    banner.linkUrl = linkUrl || null;
    banner.startDate = startDate ? new Date(startDate) : null;
    banner.endDate = endDate ? new Date(endDate) : null;
    banner.isActive = isActive !== undefined ? isActive : banner.isActive;

    await banner.save();
    res.status(200).json({ success: true, data: banner });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

// Delete a banner
exports.deleteBanner = async (req, res) => {
  try {
    const { id } = req.params;
    console.log("deleteBanner",id)
    const banner = await Banner.findById(id);
    if (!banner) {
      return res.status(404).json({ success: false, message: "Banner not found" });
    }

    await banner.remove();
    res.status(200).json({ success: true, message: "Banner deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};