// controllers/geocodeController.js
const fetchAddress = async (req, res) => {
  const { latitude, longitude } = req.query;

  if (!latitude || !longitude) {
    return res.status(400).json({ error: 'Latitude and longitude are required' });
  }

   

  try {
    const response = await fetch(
      `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${process.env.GOOGLE_MAPS_API_KEY}`
    );
    const data = await response.json();
console.log("GOOGLE_MAPS_API_KEY.....", data);
    res.status(200).json(data);
  } catch (error) {
    res.status(500).json({ error: 'Error fetching address' });
  }
};

module.exports = { fetchAddress };