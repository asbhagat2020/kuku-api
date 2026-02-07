exports.calculatePercentageChange = (current, previous) => {
  if (!previous || previous === 0) {
    return current > 0 ? 100 : 0;
  }
  return ((current - previous) / previous) * 100;
};


exports.calculateRevenue = (orders) => {
  return orders.reduce((sum, order) => sum + (order.finalAmount || 0), 0);
};

/**
 * Calculate total products sold from orders
 */
exports.calculateProductsSold = (orders) => {
  return orders.reduce((total, order) => {
    const orderProductsCount = order.products.reduce((sum, product) => {
      return sum + (product.quantity || 0);
    }, 0);
    return total + orderProductsCount;
  }, 0);
};

/**
 * Get empty dashboard data when no orders/products exist
 */
exports.getEmptyDashboardData = (followersCount) => {
  return {
    revenueMessage: "No sales data available yet",
    overallRevenue: {
      current: 0,
      currentMonth: 0,
      lastMonth: 0,
      monthlyPercentageChange: 0,
      lastTwoWeeks: 0,
      twoWeeksPercentageChange: 0
    },
    newOrders: {
      count: 0,
      percentageChange: 0,
      fromLastWeeks: true
    },
    averageOrder: {
      value: 0,
      percentageChange: 0,
      fromLastWeeks: true
    },
    totalFollowers: {
      count: followersCount,
      percentageChange: 0,
      fromLastWeeks: true
    },
    productsSold: {
      count: 0,
      percentageChange: 0,
      fromLastWeeks: true
    },
    summary: {
      totalOrders: 0,
      totalProductsSold: 0,
      averageOrderValueAllTime: 0
    }
  };
};

/**
 * Get all time periods for calculations
 */
exports.getTimePeriods = () => {
  const now = new Date();
  
  return {
    // Last Week: Last 7 days
    lastWeekStart: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
    
    // Previous Week: 8-14 days ago
    prevWeekStart: new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000),
    prevWeekEnd: new Date(now.getTime() - 8 * 24 * 60 * 60 * 1000),
    
    // Last Two Weeks: Last 14 days
    lastTwoWeeksStart: new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000),
    
    // Previous Two Weeks: 15-28 days ago
    prevTwoWeeksStart: new Date(now.getTime() - 28 * 24 * 60 * 60 * 1000),
    prevTwoWeeksEnd: new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000),
    
    // Current Month
    currentMonthStart: new Date(now.getFullYear(), now.getMonth(), 1),
    
    // Last Month
    lastMonthStart: new Date(now.getFullYear(), now.getMonth() - 1, 1),
    lastMonthEnd: new Date(now.getFullYear(), now.getMonth(), 0)
  };
};