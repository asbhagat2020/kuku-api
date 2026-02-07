
const CO2 = require('../models/co2Model');
const mongoose = require('mongoose');

// Predefined CO2 data
const co2Data = {
  Tops: { emitted: 6.5, saved: 5.33 },
  Bottoms: { emitted: 11.5, saved: 9.43 },
  'Hoodies & Sweatshirts': { emitted: 17, saved: 13.94 },
  Outerwear: { emitted: 32, saved: 26.24 },
  Denim: { emitted: 20, saved: 16.4 },
  'Co-Ords': { emitted: 9, saved: 7.38 },
  Sweaters: { emitted: 17, saved: 13.94 },
  Suits: { emitted: 25, saved: 20.5 },
  Sleepwear: { emitted: 8, saved: 6.56 },
  Swimwear: { emitted: 5, saved: 4.1 },
  'Dresses & Jumpsuits': { emitted: 20, saved: 16.4 },
  'Arabian Wear': { emitted: 18, saved: 14.76 },
  Beachwear: { emitted: 5, saved: 4.1 },
  'Party Wear': { emitted: 25, saved: 20.5 },
  Wedding: { emitted: 50, saved: 41 },
  Maternity: { emitted: 10, saved: 8.2 },
  Activewear: { emitted: 9, saved: 7.38 },
  'Sleep & Lounge': { emitted: 8, saved: 6.56 },
};


// Get Monthly CO2 Savings for User
exports.getMonthlyCO2 = async (req, res) => {
  try {
    const userId = req.query.userId ? new mongoose.Types.ObjectId(req.query.userId) : req.user.id; // Allow query param override
    const monthYear = new Date().toLocaleString('default', { month: 'long', year: 'numeric' }); // "July 2025"
    const co2Type = req.query.type; // No default, optional

    const matchStage = { userId: userId, monthYear };
    if (co2Type) {
      matchStage.type = co2Type; // Only filter by type if provided
    }

    const co2Data = await CO2.aggregate([
      { 
        $match: matchStage
      },
      { 
        $group: { 
          _id: null, 
          totalCo2Saved: { $sum: '$co2Saved' } 
        }
      },
    ]);

    const totalCo2Saved = co2Data.length > 0 ? co2Data[0].totalCo2Saved : 0;
    res.json({ totalCo2Saved: totalCo2Saved.toFixed(2), monthYear });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
// Get Order-wise CO2 Data
exports.getOrderCO2 = async (req, res) => {
  try {
    const { orderId } = req.params;
    const co2Entry = await CO2.findOne({ orderId }).populate('orderId');
    if (!co2Entry) return res.status(404).json({ error: 'CO2 data not found' });
    res.json(co2Entry);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};