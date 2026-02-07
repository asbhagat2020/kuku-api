const Order = require('../models/order');
const Product = require('../models/product');
const User = require('../models/user');
const {
  calculatePercentageChange,
  calculateRevenue,
  calculateProductsSold,
  getEmptyDashboardData,
  getTimePeriods
} = require('../helpers/dashboardHelper');


exports.getSellerDashboard = async (req, res) => {
  try {
    const userId = req.user._id;

    // Fetch user data
    const user = await User.findById(userId)
      .select('followers username')
      .lean();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Find all products by seller
    const sellerProducts = await Product.find({ seller: userId })
      .select('_id')
      .lean();

    const productIds = sellerProducts.map(p => p._id);

    // If no products, return empty dashboard
    if (productIds.length === 0) {
      return res.status(200).json({
        success: true,
        data: getEmptyDashboardData(user.followers?.length || 0)
      });
    }

    // Fetch all orders containing seller's products
    const allOrders = await Order.find({
      'products.product': { $in: productIds },
      isPaid: true
    })
      .select('products totalAmount finalAmount createdAt orderStatus')
      .sort({ createdAt: -1 })
      .lean();

    // Filter valid orders (exclude rejected/cancelled)
    const validOrders = allOrders.filter(order => 
      !order.orderStatus.includes('Rejected') && 
      !order.orderStatus.includes('Cancelled')
    );

    // If no orders, return empty dashboard
    if (validOrders.length === 0) {
      return res.status(200).json({
        success: true,
        data: getEmptyDashboardData(user.followers?.length || 0)
      });
    }

    // Get time periods
    const timePeriods = getTimePeriods();

    // Filter orders by time periods
    const lastWeekOrders = validOrders.filter(
      order => new Date(order.createdAt) >= timePeriods.lastWeekStart
    );

    const prevWeekOrders = validOrders.filter(order => {
      const createdAt = new Date(order.createdAt);
      return createdAt >= timePeriods.prevWeekStart && createdAt <= timePeriods.prevWeekEnd;
    });

    const lastTwoWeeksOrders = validOrders.filter(
      order => new Date(order.createdAt) >= timePeriods.lastTwoWeeksStart
    );

    const prevTwoWeeksOrders = validOrders.filter(order => {
      const createdAt = new Date(order.createdAt);
      return createdAt >= timePeriods.prevTwoWeeksStart && createdAt < timePeriods.prevTwoWeeksEnd;
    });

    const currentMonthOrders = validOrders.filter(
      order => new Date(order.createdAt) >= timePeriods.currentMonthStart
    );

    const lastMonthOrders = validOrders.filter(order => {
      const createdAt = new Date(order.createdAt);
      return createdAt >= timePeriods.lastMonthStart && createdAt <= timePeriods.lastMonthEnd;
    });

    // Calculate statistics
    const newOrdersCount = lastWeekOrders.length;
    const prevOrdersCount = prevWeekOrders.length;
    const newOrdersPercentage = calculatePercentageChange(newOrdersCount, prevOrdersCount);

    const lastWeekRevenue = calculateRevenue(lastWeekOrders);
    const prevWeekRevenue = calculateRevenue(prevWeekOrders);

    const lastTwoWeeksRevenue = calculateRevenue(lastTwoWeeksOrders);
    const prevTwoWeeksRevenue = calculateRevenue(prevTwoWeeksOrders);
    const twoWeeksRevenuePercentage = calculatePercentageChange(lastTwoWeeksRevenue, prevTwoWeeksRevenue);

    const currentMonthRevenue = calculateRevenue(currentMonthOrders);
    const lastMonthRevenue = calculateRevenue(lastMonthOrders);
    const monthlyRevenuePercentage = calculatePercentageChange(currentMonthRevenue, lastMonthRevenue);

    const totalRevenue = calculateRevenue(validOrders);

    const avgOrderValueLast = newOrdersCount > 0 ? lastWeekRevenue / newOrdersCount : 0;
    const avgOrderValuePrev = prevOrdersCount > 0 ? prevWeekRevenue / prevOrdersCount : 0;
    const avgOrderPercentage = calculatePercentageChange(avgOrderValueLast, avgOrderValuePrev);

    const productsSoldLastWeek = calculateProductsSold(lastWeekOrders);
    const productsSoldPrevWeek = calculateProductsSold(prevWeekOrders);
    const productsSoldPercentage = calculatePercentageChange(productsSoldLastWeek, productsSoldPrevWeek);

    const totalProductsSold = calculateProductsSold(validOrders);
    const totalFollowers = user.followers?.length || 0;

    // Generate revenue message
    let revenueMessage = "";
    if (twoWeeksRevenuePercentage > 0) {
      revenueMessage = `Revenue was high up to ${twoWeeksRevenuePercentage.toFixed(2)}% in Last two weeks!`;
    } else if (twoWeeksRevenuePercentage < 0) {
      revenueMessage = `Revenue decreased by ${Math.abs(twoWeeksRevenuePercentage).toFixed(2)}% in Last two weeks`;
    } else {
      revenueMessage = "Revenue remained stable in Last two weeks";
    }

    // Prepare response
    const dashboardData = {
      success: true,
      data: {
        revenueMessage,
        overallRevenue: {
          current: parseFloat(totalRevenue.toFixed(2)),
          currentMonth: parseFloat(currentMonthRevenue.toFixed(2)),
          lastMonth: parseFloat(lastMonthRevenue.toFixed(2)),
          monthlyPercentageChange: parseFloat(monthlyRevenuePercentage.toFixed(1)),
          lastTwoWeeks: parseFloat(lastTwoWeeksRevenue.toFixed(2)),
          twoWeeksPercentageChange: parseFloat(twoWeeksRevenuePercentage.toFixed(2))
        },
        newOrders: {
          count: newOrdersCount,
          percentageChange: parseFloat(newOrdersPercentage.toFixed(2)),
          fromLastWeeks: true
        },
        averageOrder: {
          value: parseFloat(avgOrderValueLast.toFixed(2)),
          percentageChange: parseFloat(avgOrderPercentage.toFixed(2)),
          fromLastWeeks: true
        },
        totalFollowers: {
          count: totalFollowers,
          percentageChange: 0,
          fromLastWeeks: true
        },
        productsSold: {
          count: productsSoldLastWeek,
          percentageChange: parseFloat(productsSoldPercentage.toFixed(2)),
          fromLastWeeks: true
        },
        summary: {
          totalOrders: validOrders.length,
          totalProductsSold: totalProductsSold,
          averageOrderValueAllTime: validOrders.length > 0 
            ? parseFloat((totalRevenue / validOrders.length).toFixed(2))
            : 0
        }
      }
    };

    return res.status(200).json(dashboardData);

  } catch (error) {
    console.error('Dashboard API Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard data',
      error: error.message
    });
  }
};

