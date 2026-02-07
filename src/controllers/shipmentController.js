

const axios = require("axios");
const Shipment = require("../models/Shipment");
const Order = require("../models/order");
const Kukuit = require("../models/kukuit");
const Giveaway = require("../models/Giveaway");
const {
  notifyShipmentScheduled,
  notifyDeliveryScheduled,
  notifyReverseShipment,
} = require("../utils/notificationService");

const baseUrl = process.env.BASE_URL;
const headers = {
  "X-API-KEY": process.env.X_API_KEY,
  client_key: process.env.CLIENT_KEY,
  "Content-Type": "application/json",
};

const createShipment = async (req, res) => {
  try {
    const payload = req.body;
    console.log("Received Payload:", payload);
    console.log("Headers Being Sent:", headers);
    console.log("Full Request to Jeebly:", {
      url: `${baseUrl}/customer/create_shipment`,
      data: payload,
      headers,
    });

    // Validate required fields
    const requiredFields = [
      "origin_address_name",
      "origin_address_city",
      "destination_address_name",
      "destination_address_city",
    ];
    for (const field of requiredFields) {
      if (!payload[field]) {
        return res.status(400).json({
          success: false,
          message: `Missing required field: ${field}`,
        });
      }
    }

    // Validate pickup date
    const pickupDate = new Date(payload.pickup_date);
    if (isNaN(pickupDate.getTime()) || pickupDate < new Date()) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid or past pickup date" });
    }

    const response = await axios.post(
      `${baseUrl}/customer/create_shipment`,
      payload,
      {
        headers,
        timeout: 10000, // 10-second timeout
      }
    );
    console.log("Jeebly Response:", response.data);
    const awbNo = response.data["AWB No"];

    const shipmentData = {
      awbNo,
      delivery_type: payload.delivery_type,
      load_type: payload.load_type,
      consignment_type: payload.consignment_type,
      description: payload.description,
      weight: payload.weight,
      payment_type: payload.payment_type,
      cod_amount: payload.payment_type === "COD" ? payload.cod_amount : null,
      num_pieces: payload.num_pieces,
      customer_reference_number: payload.customer_reference_number,
      origin_address_name: payload.origin_address_name,
      origin_address_mob_no_country_code:
        payload.origin_address_mob_no_country_code,
      origin_address_mobile_number: payload.origin_address_mobile_number,
      origin_address_house_no: payload.origin_address_house_no,
      origin_address_building_name: payload.origin_address_building_name,
      origin_address_area: payload.origin_address_area,
      origin_address_landmark: payload.origin_address_landmark,
      origin_address_city: payload.origin_address_city,
      origin_address_type: payload.origin_address_type,
      destination_address_name: payload.destination_address_name,
      destination_address_mob_no_country_code:
        payload.destination_address_mob_no_country_code,
      destination_address_mobile_number:
        payload.destination_address_mobile_number,
      destination_address_house_no: payload.destination_address_house_no,
      destination_address_building_name:
        payload.destination_address_building_name,
      destination_address_area: payload.destination_address_area,
      destination_address_landmark: payload.destination_address_landmark,
      destination_address_city: payload.destination_address_city,
      destination_address_type: payload.destination_address_type,
      pickup_date: pickupDate,
      rejectionReason: payload.rejectionReason || null,
      uploadphotos: payload.uploadphotos || "",
    };

    const shipment = new Shipment(shipmentData);
    await shipment.save();

    const orderId = payload.customer_reference_number;
    console.log("Fetching order with ID:", orderId);
    const order = await Order.findById(orderId)
      .populate({
        path: "products.product",
        populate: { path: "seller" },
      })
      .populate("buyer");
    if (!order) {
      console.log("Order not found for ID:", orderId);
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    }
    console.log("Order fetched:", order);
    const sellerEmail =
      order.products[0]?.product?.seller?.email || "default@example.com";

    // Initialize ShipmentLink
    const ShipmentLink = require("../models/shipmentLink");
    let shipmentLink = await ShipmentLink.findOne({ orderId });
    if (!shipmentLink) {
      shipmentLink = new ShipmentLink({ orderId, awbs: [] });
    }

    // Update order and ShipmentLink based on context
    if (payload.rejectionReason) {
      // Quality fail: kukuwarehouse to seller (REVERSE)
      await Order.findByIdAndUpdate(
        orderId,
        {
          $set: {
            "processingDetails.qcRejectedItemDetail.trackingNumber": awbNo,
            "processingDetails.qcRejectedItemDetail.rejectedStatus":
              "Pickup Scheduled",
            "processingDetails.qcRejectedItemDetail.qcRejectedItemDetailHistory":
              [
                ...(order.processingDetails?.qcRejectedItemDetail
                  ?.qcRejectedItemDetailHistory || []),
                { status: "Pickup Scheduled", timestamp: new Date() },
              ],
            orderStatus: "QC-Rejected Pickup Scheduled",
            orderStatusHistory: [
              ...(order.orderStatusHistory || []),
              { status: "QC-Rejected Pickup Scheduled", timestamp: new Date() },
            ],
          },
        },
        { new: true }
      );

      // Add qcReject AWB to ShipmentLink
      if (!shipmentLink.awbs.some((awb) => awb.awbNumber === awbNo)) {
        shipmentLink.awbs.push({
          type: "qcReject",
          awbNumber: awbNo,
          createdAt: new Date(),
        });
      }

      console.log(
        "Attempting to send reverse shipment notification for order:",
        orderId
      );
      await notifyReverseShipment(sellerEmail, orderId, awbNo);
      console.log("Reverse shipment notification sent for order:", orderId);
    } else {
      // Quality pass: kukuwarehouse to buyer (FORWARD)
      await Order.findByIdAndUpdate(
        orderId,
        {
          $set: {
            "processingDetails.deliveryDetails.trackingNumber": awbNo,
            "processingDetails.deliveryDetails.deliveryStatus":
              "Scheduled For Delivery",
            "processingDetails.deliveryDetails.deliveryStatusHistory": [
              ...(order.processingDetails?.deliveryDetails
                ?.deliveryStatusHistory || []),
              { status: "Scheduled For Delivery", timestamp: new Date() },
            ],
            orderStatus: "Scheduled For Delivery",
            orderStatusHistory: [
              ...(order.orderStatusHistory || []),
              { status: "Scheduled For Delivery", timestamp: new Date() },
            ],
          },
        },
        { new: true }
      );

      // Add delivery AWB to ShipmentLink
      if (!shipmentLink.awbs.some((awb) => awb.awbNumber === awbNo)) {
        shipmentLink.awbs.push({
          type: "delivery",
          awbNumber: awbNo,
          createdAt: new Date(),
        });
      }

      const buyerEmail = order.buyer?.email || "defaultbuyer@example.com";
      console.log(
        "Attempting to send delivery scheduled notification for order:",
        orderId
      );
      await notifyDeliveryScheduled(buyerEmail, orderId, awbNo);
      console.log("Delivery scheduled notification sent for order:", orderId);
    }

    // Save ShipmentLink if modified
    if (shipmentLink.isModified("awbs")) {
      await shipmentLink.save();
      console.log("ShipmentLink updated:", shipmentLink);
    }

    res.status(200).json({
      success: true,
      awbNo,
      consignment_type: payload.consignment_type,
    });
  } catch (error) {
    console.log("Error Details:", {
      message: error.message,
      status: error.response?.status,
      data: error.response?.data,
      headers: error.response?.headers,
    });
    const status = error.response?.status || 500;
    res.status(status).json({
      success: false,
      error: error.response?.data?.error || error.message,
    });
  }
};

const createReverseShipment = async (req, res) => {
  try {
    const payload = req.body;
    console.log("Received Reverse Payload:", payload);

    if (payload.consignment_type !== "REVERSE") {
      return res.status(400).json({
        success: false,
        error: "Invalid consignment type for reverse shipment",
      });
    }

    const requiredFields = [
      "origin_address_name",
      "origin_address_city",
      "destination_address_name",
      "destination_address_city",
    ];
    for (const field of requiredFields) {
      if (!payload[field]) {
        return res.status(400).json({
          success: false,
          message: `Missing required field: ${field}`,
        });
      }
    }

    const pickupDate = new Date(payload.pickup_date || new Date());
    if (isNaN(pickupDate.getTime()) || pickupDate < new Date()) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid or past pickup date" });
    }

    const response = await axios.post(
      `${baseUrl}/customer/create_shipment`,
      payload,
      {
        headers,
        timeout: 10000,
      }
    );
    console.log("Jeebly Response:", response.data);
    const awbNo = response.data["AWB No"];

    const shipmentData = {
      awbNo,
      delivery_type: payload.delivery_type || "Next Day",
      load_type: payload.load_type || "Non-document",
      consignment_type: "REVERSE",
      description:
        payload.description ||
        `Pickup/Return for Order #${payload.customer_reference_number}`,
      weight: payload.weight || 1,
      payment_type: payload.payment_type || "PREPAID",
      cod_amount: payload.cod_amount || 0,
      num_pieces: payload.num_pieces || 1,
      customer_reference_number: payload.customer_reference_number,
      origin_address_name: payload.origin_address_name,
      origin_address_mob_no_country_code:
        payload.origin_address_mob_no_country_code || "971",
      origin_address_mobile_number: payload.origin_address_mobile_number,
      origin_address_house_no: payload.origin_address_house_no,
      origin_address_building_name: payload.origin_address_building_name,
      origin_address_area: payload.origin_address_area,
      origin_address_landmark: payload.origin_address_landmark,
      origin_address_city: payload.origin_address_city,
      origin_address_type: payload.origin_address_type || "Normal",
      destination_address_name: payload.destination_address_name,
      destination_address_mob_no_country_code:
        payload.destination_address_mob_no_country_code || "971",
      destination_address_mobile_number:
        payload.destination_address_mobile_number,
      destination_address_house_no: payload.destination_address_house_no,
      destination_address_building_name:
        payload.destination_address_building_name,
      destination_address_area: payload.destination_address_area,
      destination_address_landmark: payload.destination_address_landmark,
      destination_address_city: payload.destination_address_city,
      destination_address_type: payload.destination_address_type || "Normal",
      pickup_date: pickupDate,
      rejectionReason: payload.rejectionReason || null,
      uploadphotos: payload.uploadphotos || "",
    };

    const shipment = new Shipment(shipmentData);
    await shipment.save();

    const orderId = payload.customer_reference_number;
    const order = await Order.findById(orderId)
      .populate({
        path: "products.product",
        populate: { path: "seller" },
      })
      .populate("buyer");
    if (!order) {
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    }

    const isRentalOrder = order.products.some((p) => p.isRental);

    // ✅ NEW: Check if this is initial pickup or actual rental return
    const isInitialPickup = !order.processingDetails?.pickupDetails?.awbNumber;
    const isActualRentalReturn =
      isRentalOrder &&
      !isInitialPickup &&
      (order.orderStatus === "Delivered" ||
        order.orderStatus === "Out for delivery");

    // Initialize ShipmentLink
    const ShipmentLink = require("../models/shipmentLink");
    let shipmentLink = await ShipmentLink.findOne({ orderId });
    if (!shipmentLink) {
      shipmentLink = new ShipmentLink({ orderId, awbs: [] });
    }

    // Update order and ShipmentLink based on context
    if (payload.rejectionReason) {
      // Quality fail: kukuwarehouse to seller (REVERSE)
      await Order.findByIdAndUpdate(
        orderId,
        {
          $set: {
            "processingDetails.qcRejectedItemDetail.trackingNumber": awbNo,
            "processingDetails.qcRejectedItemDetail.rejectedStatus":
              "Pickup Scheduled",
            "processingDetails.qcRejectedItemDetail.qcRejectedItemDetailHistory":
              [
                ...(order.processingDetails?.qcRejectedItemDetail
                  ?.qcRejectedItemDetailHistory || []),
                { status: "Pickup Scheduled", timestamp: new Date() },
              ],
            orderStatus: "QC-Rejected Pickup Scheduled",
            orderStatusHistory: [
              ...(order.orderStatusHistory || []),
              { status: "QC-Rejected Pickup Scheduled", timestamp: new Date() },
            ],
          },
        },
        { new: true }
      );

      // Add qcReject AWB to ShipmentLink
      if (!shipmentLink.awbs.some((awb) => awb.awbNumber === awbNo)) {
        shipmentLink.awbs.push({
          type: "qcReject",
          awbNumber: awbNo,
          createdAt: new Date(),
        });
      }

      await notifyReverseShipment(
        order.products[0]?.product?.seller?.email || "default@example.com",
        orderId,
        awbNo
      );
    } else if (isActualRentalReturn) {
      // ✅ FIXED: Rented return (only after delivery completed)
      await Order.findByIdAndUpdate(
        orderId,
        {
          $set: {
            "processingDetails.returnDetails.trackingNumber": awbNo,
            "processingDetails.returnDetails.returnStatus": "Return Scheduled",
            "processingDetails.returnDetails.returnStatusHistory": [
              ...(order.processingDetails?.returnDetails?.returnStatusHistory ||
                []),
              { status: "Return Scheduled", timestamp: new Date() },
            ],
            orderStatus: "Rented Return Scheduled",
            orderStatusHistory: [
              ...(order.orderStatusHistory || []),
              { status: "Rented Return Scheduled", timestamp: new Date() },
            ],
          },
        },
        { new: true }
      );

      // Add rentedReturn AWB to ShipmentLink
      if (!shipmentLink.awbs.some((awb) => awb.awbNumber === awbNo)) {
        shipmentLink.awbs.push({
          type: "rentedReturn",
          awbNumber: awbNo,
          createdAt: new Date(),
        });
      }

      await notifyReverseShipment(
        order.products[0]?.product?.seller?.email || "default@example.com",
        orderId,
        awbNo
      );
    } else {
      // ✅ FIXED: Normal pickup (seller → warehouse) - For BOTH rental and non-rental initial pickup
      await Order.findByIdAndUpdate(
        orderId,
        {
          $set: {
            "processingDetails.pickupDetails.awbNumber": awbNo,
            "processingDetails.pickupDetails.pickupStatus": "Pickup Scheduled",
            "processingDetails.pickupDetails.pickupStatusHistory": [
              ...(order.processingDetails?.pickupDetails?.pickupStatusHistory ||
                []),
              { status: "Pickup Scheduled", timestamp: new Date() },
            ],
            orderStatus: "Assigned to Pickup",
            orderStatusHistory: [
              ...(order.orderStatusHistory || []),
              { status: "Assigned to Pickup", timestamp: new Date() },
            ],
          },
        },
        { new: true }
      );

      // Add pickup AWB to ShipmentLink
      if (!shipmentLink.awbs.some((awb) => awb.awbNumber === awbNo)) {
        shipmentLink.awbs.push({
          type: "pickup",
          awbNumber: awbNo,
          createdAt: new Date(),
        });
      }

      await notifyShipmentScheduled(
        order.products[0]?.product?.seller?.email || "default@example.com",
        orderId,
        awbNo
      );
    }

    // Save ShipmentLink if modified
    if (shipmentLink.isModified("awbs")) {
      await shipmentLink.save();
      console.log("ShipmentLink updated:", shipmentLink);
    }

    res.status(200).json({ success: true, awbNo, consignment_type: "REVERSE" });
  } catch (error) {
    console.log("Error Details:", {
      message: error.message,
      status: error.response?.status,
      data: error.response?.data,
    });
    const status = error.response?.status || 500;
    res.status(status).json({
      success: false,
      error: error.response?.data?.error || error.message,
    });
  }
};

const createReturnReverseShipment = async (req, res) => {
  try {
    const payload = req.body;
    console.log("Received Return Reverse Payload:", payload);

    if (payload.consignment_type !== "REVERSE") {
      return res.status(400).json({
        success: false,
        error: "Invalid consignment type for return reverse shipment",
      });
    }

    const requiredFields = [
      "origin_address_name",
      "origin_address_city",
      "destination_address_name",
      "destination_address_city",
    ];
    for (const field of requiredFields) {
      if (!payload[field]) {
        return res.status(400).json({
          success: false,
          message: `Missing required field: ${field}`,
        });
      }
    }

    // const pickupDate = new Date(payload.pickup_date || new Date());
    // if (isNaN(pickupDate.getTime()) || pickupDate < new Date()) {
    //   return res
    //     .status(400)
    //     .json({ success: false, message: "Invalid or past pickup date" });
    // }

    // Use this block in ALL 4 functions
    const [year, month, day] = (payload.pickup_date || "")
      .split("-")
      .map(Number);
    if (!year || !month || !day) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid pickup_date" });
    }

    const pickupDate = new Date(year, month - 1, day, 9, 0, 0); // 9 AM GST
    pickupDate.setHours(pickupDate.getHours() - 4); // to UTC

    const nowDubai = new Date(Date.now() + 4 * 60 * 60 * 1000);
    const todayDubai = new Date(
      nowDubai.getFullYear(),
      nowDubai.getMonth(),
      nowDubai.getDate()
    );
    const pickupDay = new Date(
      pickupDate.getFullYear(),
      pickupDate.getMonth(),
      pickupDate.getDate()
    );

    if (pickupDay < todayDubai) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid or past pickup date" });
    }

    const response = await axios.post(
      `${baseUrl}/customer/create_shipment`,
      payload,
      {
        headers,
        timeout: 10000,
      }
    );
    console.log("Jeebly Response for Return Reverse:", response.data);
    const awbNo = response.data["AWB No"];

    const shipmentData = {
      awbNo,
      delivery_type: payload.delivery_type || "Next Day",
      load_type: payload.load_type || "Non-document",
      consignment_type: "REVERSE",
      description:
        payload.description ||
        `Return Pickup for Order #${payload.customer_reference_number}`,
      weight: payload.weight || 1,
      payment_type: payload.payment_type || "PREPAID",
      cod_amount: payload.cod_amount || 0,
      num_pieces: payload.num_pieces || 1,
      customer_reference_number: payload.customer_reference_number,
      origin_address_name: payload.origin_address_name,
      origin_address_mob_no_country_code:
        payload.origin_address_mob_no_country_code || "971",
      origin_address_mobile_number: payload.origin_address_mobile_number,
      origin_address_house_no: payload.origin_address_house_no,
      origin_address_building_name: payload.origin_address_building_name,
      origin_address_area: payload.origin_address_area,
      origin_address_landmark: payload.origin_address_landmark,
      origin_address_city: payload.origin_address_city,
      origin_address_type: payload.origin_address_type || "Normal",
      destination_address_name: payload.destination_address_name,
      destination_address_mob_no_country_code:
        payload.destination_address_mob_no_country_code || "971",
      destination_address_mobile_number:
        payload.destination_address_mobile_number,
      destination_address_house_no: payload.destination_address_house_no,
      destination_address_building_name:
        payload.destination_address_building_name,
      destination_address_area: payload.destination_address_area,
      destination_address_landmark: payload.destination_address_landmark,
      destination_address_city: payload.destination_address_city,
      destination_address_type: payload.destination_address_type || "Normal",
      pickup_date: pickupDate,
      rejectionReason: payload.rejectionReason || null,
      uploadphotos: payload.uploadphotos || "",
    };

    const shipment = new Shipment(shipmentData);
    await shipment.save();

    const orderId = payload.customer_reference_number;
    const order = await Order.findById(orderId)
      .populate({
        path: "products.product",
        populate: { path: "seller" },
      })
      .populate("buyer");
    if (!order) {
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    }

    const sellerEmail =
      order.products[0]?.product?.seller?.email || "default@example.com";

    // Initialize ShipmentLink
    const ShipmentLink = require("../models/shipmentLink");
    let shipmentLink = await ShipmentLink.findOne({ orderId });
    if (!shipmentLink) {
      shipmentLink = new ShipmentLink({ orderId, awbs: [] });
    }

    // For ReturnNormalOrder: Always update returnProcessingDetails.buyerPickup (for customer care approve)
    // Or sellerDelivery (for QC Fail) based on payload.returnStep
    const returnStep = payload.returnStep; // e.g., 'customerCare' or 'qualityFail' - pass from frontend
    if (returnStep === "customerCare") {
      await Order.findByIdAndUpdate(
        orderId,
        {
          $set: {
            "returnProcessingDetails.buyerPickup.trackingNumber": awbNo,
            "returnProcessingDetails.buyerPickup.pickupStatus":
              "Pickup Scheduled",
            "returnProcessingDetails.buyerPickup.pickupStatusHistory": [
              ...(order.returnProcessingDetails?.buyerPickup
                ?.pickupStatusHistory || []),
              {
                status: "Pickup Scheduled",
                timestamp: new Date(),
                updatedBy: payload.updatedBy || null,
                notes: payload.notes || "",
              },
            ],
            "returnProcessingDetails.buyerPickup.assignedAt": new Date(),
            "returnProcessingDetails.warehouseId": payload.warehouseId || null,
            orderStatus: "Return In Progress",
            orderStatusHistory: [
              ...(order.orderStatusHistory || []),
              { status: "Return In Progress", timestamp: new Date() },
            ],
          },
        },
        { new: true }
      );

      // Add AWB to ShipmentLink
      if (!shipmentLink.awbs.some((awb) => awb.awbNumber === awbNo)) {
        shipmentLink.awbs.push({
          type: "returnBuyerPickup",
          awbNumber: awbNo,
          createdAt: new Date(),
        });
      }

      await notifyReverseShipment(sellerEmail, orderId, awbNo);
    } else if (returnStep === "qualityFail") {
      await Order.findByIdAndUpdate(
        orderId,
        {
          $set: {
            "returnProcessingDetails.sellerDelivery.trackingNumber": awbNo,
            "returnProcessingDetails.sellerDelivery.deliveryStatus":
              "Pickup Scheduled",
            "returnProcessingDetails.sellerDelivery.deliveryStatusHistory": [
              ...(order.returnProcessingDetails?.sellerDelivery
                ?.deliveryStatusHistory || []),
              {
                status: "Pickup Scheduled",
                timestamp: new Date(),
                updatedBy: payload.updatedBy || null,
                notes: payload.notes || "",
              },
            ],
            "returnProcessingDetails.sellerDelivery.assignedAt": new Date(),
            orderStatus: "Return Delivered to Seller",
            orderStatusHistory: [
              ...(order.orderStatusHistory || []),
              { status: "Return Delivered to Seller", timestamp: new Date() },
            ],
          },
        },
        { new: true }
      );

      // Add AWB to ShipmentLink
      if (!shipmentLink.awbs.some((awb) => awb.awbNumber === awbNo)) {
        shipmentLink.awbs.push({
          type: "returnSellerDelivery",
          awbNumber: awbNo,
          createdAt: new Date(),
        });
      }

      await notifyReverseShipment(sellerEmail, orderId, awbNo);
    } else {
      return res
        .status(400)
        .json({ success: false, message: "Invalid returnStep provided" });
    }

    // Save ShipmentLink if modified
    if (shipmentLink.isModified("awbs")) {
      await shipmentLink.save();
      console.log("ShipmentLink updated for return reverse:", shipmentLink);
    }

    res.status(200).json({ success: true, awbNo, consignment_type: "REVERSE" });
  } catch (error) {
    console.log("Error in createReturnReverseShipment:", {
      message: error.message,
      status: error.response?.status,
      data: error.response?.data,
    });
    const status = error.response?.status || 500;
    res.status(status).json({
      success: false,
      error: error.response?.data?.error || error.message,
    });
  }
};

const createReturnForwardShipment = async (req, res) => {
  try {
    const payload = req.body;
    console.log("Received Return Forward Payload:", payload);

    if (payload.consignment_type !== "FORWARD") {
      return res.status(400).json({
        success: false,
        error: "Invalid consignment type for return forward shipment",
      });
    }

    const requiredFields = [
      "origin_address_name",
      "origin_address_city",
      "destination_address_name",
      "destination_address_city",
      "origin_address_mobile_number", // ← ADD THIS
      "destination_address_mobile_number", // ← ADD THIS
    ];
    for (const field of requiredFields) {
      if (!payload[field]) {
        return res.status(400).json({
          success: false,
          message: `Missing required field: ${field}`,
        });
      }
    }

    const pickupDate = new Date(payload.pickup_date || new Date());
    if (isNaN(pickupDate.getTime()) || pickupDate < new Date()) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid or past pickup date" });
    }

    const response = await axios.post(
      `${baseUrl}/customer/create_shipment`,
      payload,
      {
        headers,
        timeout: 10000,
      }
    );
    console.log("Jeebly Response for Return Forward:", response.data);
    const awbNo = response.data["AWB No"];

    const shipmentData = {
      awbNo,
      delivery_type: payload.delivery_type || "Next Day",
      load_type: payload.load_type || "Non-document",
      consignment_type: "FORWARD",
      description:
        payload.description ||
        `Return Delivery to Seller for Order #${payload.customer_reference_number}`,
      weight: payload.weight || 1,
      payment_type: payload.payment_type || "PREPAID",
      cod_amount: payload.cod_amount || 0,
      num_pieces: payload.num_pieces || 1,
      customer_reference_number: payload.customer_reference_number,
      origin_address_name: payload.origin_address_name,
      origin_address_mob_no_country_code:
        payload.origin_address_mob_no_country_code || "971",
      origin_address_mobile_number: payload.origin_address_mobile_number, // ← FIXED
      origin_address_house_no: payload.origin_address_house_no,
      origin_address_building_name: payload.origin_address_building_name,
      origin_address_area: payload.origin_address_area,
      origin_address_landmark: payload.origin_address_landmark,
      origin_address_city: payload.origin_address_city,
      origin_address_type: payload.origin_address_type || "Normal",
      destination_address_name: payload.destination_address_name,
      destination_address_mob_no_country_code:
        payload.destination_address_mob_no_country_code || "971",
      destination_address_mobile_number:
        payload.destination_address_mobile_number,
      destination_address_house_no: payload.destination_address_house_no,
      destination_address_building_name:
        payload.destination_address_building_name,
      destination_address_area: payload.destination_address_area,
      destination_address_landmark: payload.destination_address_landmark,
      destination_address_city: payload.destination_address_city,
      destination_address_type: payload.destination_address_type || "Normal",
      pickup_date: pickupDate,
      rejectionReason: payload.rejectionReason || null,
      uploadPhotos: payload.uploadphotos || "",
    };

    const shipment = new Shipment(shipmentData);
    await shipment.save();

    const orderId = payload.customer_reference_number;
    const order = await Order.findById(orderId)
      .populate({
        path: "products.product",
        populate: { path: "seller" },
      })
      .populate("buyer");
    if (!order) {
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    }

    const sellerEmail =
      order.products[0]?.product?.seller?.email || "default@example.com";

    const ShipmentLink = require("../models/shipmentLink");
    let shipmentLink = await ShipmentLink.findOne({ orderId });
    if (!shipmentLink) {
      shipmentLink = new ShipmentLink({ orderId, awbs: [] });
    }

    const returnStep = payload.returnStep;
    if (returnStep === "qualityCheckComplete") {
      await Order.findByIdAndUpdate(
        orderId,
        {
          $set: {
            "returnProcessingDetails.sellerDelivery.trackingNumber": awbNo,
            "returnProcessingDetails.sellerDelivery.deliveryStatus":
              "Pickup Scheduled",
            "returnProcessingDetails.sellerDelivery.deliveryStatusHistory": [
              ...(order.returnProcessingDetails?.sellerDelivery
                ?.deliveryStatusHistory || []),
              {
                status: "Pickup Scheduled",
                timestamp: new Date(),
                updatedBy: payload.updatedBy || null,
                notes: payload.notes || "",
              },
            ],
            "returnProcessingDetails.sellerDelivery.assignedAt": new Date(),
            orderStatus: "Return In Progress",
            orderStatusHistory: [
              ...(order.orderStatusHistory || []),
              { status: "Return In Progress", timestamp: new Date() },
            ],
          },
        },
        { new: true }
      );

      if (!shipmentLink.awbs.some((awb) => awb.awbNumber === awbNo)) {
        shipmentLink.awbs.push({
          type: "returnSellerDelivery",
          awbNumber: awbNo,
          createdAt: new Date(),
        });
      }

      await notifyReverseShipment(sellerEmail, orderId, awbNo);
    } else {
      return res
        .status(400)
        .json({ success: false, message: "Invalid returnStep" });
    }

    if (shipmentLink.isModified("awbs")) {
      await shipmentLink.save();
    }

    res.status(200).json({ success: true, awbNo, consignment_type: "FORWARD" });
  } catch (error) {
    console.log("Error in createReturnForwardShipment:", {
      message: error.message,
      status: error.response?.status,
      data: error.response?.data,
    });
    const status = error.response?.status || 500;
    res.status(status).json({
      success: false,
      error: error.response?.data?.error || error.message,
    });
  }
};

const createRentedReturnReverseShipment = async (req, res) => {
  try {
    const payload = req.body;
    console.log("Received Rented Return Reverse Payload:", payload);

    if (payload.consignment_type !== "REVERSE") {
      return res.status(400).json({
        success: false,
        error: "Invalid consignment type for rented return reverse shipment",
      });
    }

    const requiredFields = [
      "origin_address_name",
      "origin_address_city",
      "destination_address_name",
      "destination_address_city",
    ];
    for (const field of requiredFields) {
      if (!payload[field]) {
        return res.status(400).json({
          success: false,
          message: `Missing required field: ${field}`,
        });
      }
    }

    // Use this block in ALL 4 functions
    const [year, month, day] = (payload.pickup_date || "")
      .split("-")
      .map(Number);
    if (!year || !month || !day) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid pickup_date" });
    }

    const pickupDate = new Date(year, month - 1, day, 9, 0, 0); // 9 AM GST
    pickupDate.setHours(pickupDate.getHours() - 4); // to UTC

    const nowDubai = new Date(Date.now() + 4 * 60 * 60 * 1000);
    const todayDubai = new Date(
      nowDubai.getFullYear(),
      nowDubai.getMonth(),
      nowDubai.getDate()
    );
    const pickupDay = new Date(
      pickupDate.getFullYear(),
      pickupDate.getMonth(),
      pickupDate.getDate()
    );

    if (pickupDay < todayDubai) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid or past pickup date" });
    }

    const response = await axios.post(
      `${baseUrl}/customer/create_shipment`,
      payload,
      {
        headers,
        timeout: 10000,
      }
    );
    console.log("Jeebly Response for Rented Return Reverse:", response.data);
    const awbNo = response.data["AWB No"];

    const shipmentData = {
      awbNo,
      delivery_type: payload.delivery_type || "Next Day",
      load_type: payload.load_type || "Non-document",
      consignment_type: "REVERSE",
      description:
        payload.description ||
        `Rented Return Pickup for Order #${payload.customer_reference_number}`,
      weight: payload.weight || 1,
      payment_type: payload.payment_type || "PREPAID",
      cod_amount: payload.cod_amount || 0,
      num_pieces: payload.num_pieces || 1,
      customer_reference_number: payload.customer_reference_number,
      origin_address_name: payload.origin_address_name,
      origin_address_mob_no_country_code:
        payload.origin_address_mob_no_country_code || "971",
      origin_address_mobile_number: payload.origin_address_mobile_number,
      origin_address_house_no: payload.origin_address_house_no,
      origin_address_building_name: payload.origin_address_building_name,
      origin_address_area: payload.origin_address_area,
      origin_address_landmark: payload.origin_address_landmark,
      origin_address_city: payload.origin_address_city,
      origin_address_type: payload.origin_address_type || "Normal",
      destination_address_name: payload.destination_address_name,
      destination_address_mob_no_country_code:
        payload.destination_address_mob_no_country_code || "971",
      destination_address_mobile_number:
        payload.destination_address_mobile_number,
      destination_address_house_no: payload.destination_address_house_no,
      destination_address_building_name:
        payload.destination_address_building_name,
      destination_address_area: payload.destination_address_area,
      destination_address_landmark: payload.destination_address_landmark,
      destination_address_city: payload.destination_address_city,
      destination_address_type: payload.destination_address_type || "Normal",
      pickup_date: pickupDate,
      rejectionReason: payload.rejectionReason || null,
      uploadphotos: payload.uploadphotos || "",
    };

    const shipment = new Shipment(shipmentData);
    await shipment.save();

    const orderId = payload.customer_reference_number;
    const order = await Order.findById(orderId)
      .populate({
        path: "products.product",
        populate: { path: "seller" },
      })
      .populate("buyer");
    if (!order) {
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    }

    const sellerEmail =
      order.products[0]?.product?.seller?.email || "default@example.com";

    // Initialize ShipmentLink
    const ShipmentLink = require("../models/shipmentLink");
    let shipmentLink = await ShipmentLink.findOne({ orderId });
    if (!shipmentLink) {
      shipmentLink = new ShipmentLink({ orderId, awbs: [] });
    }

    // For RentedReturnNormalOrder: Always update RentedReturnProcessingDetails.buyerPickup (for customer care approve)
    // Or sellerDelivery (for QC Fail) based on payload.returnStep
    const returnStep = payload.returnStep; // e.g., 'customerCare' or 'qualityFail' - pass from frontend
    if (returnStep === "customerCare") {
      await Order.findByIdAndUpdate(
        orderId,
        {
          $set: {
            "RentedReturnProcessingDetails.buyerPickup.trackingNumber": awbNo,
            "RentedReturnProcessingDetails.buyerPickup.pickupStatus":
              "Pickup Scheduled",
            "RentedReturnProcessingDetails.buyerPickup.pickupStatusHistory": [
              ...(order.RentedReturnProcessingDetails?.buyerPickup
                ?.pickupStatusHistory || []),
              {
                status: "Pickup Scheduled",
                timestamp: new Date(),
                updatedBy: payload.updatedBy || null,
                notes: payload.notes || "",
              },
            ],
            "RentedReturnProcessingDetails.buyerPickup.assignedAt": new Date(),
            "RentedReturnProcessingDetails.warehouseId":
              payload.warehouseId || null,
            orderStatus: "Rented Return Scheduled",
            orderStatusHistory: [
              ...(order.orderStatusHistory || []),
              { status: "Rented Return Scheduled", timestamp: new Date() },
            ],
          },
        },
        { new: true }
      );

      // Add AWB to ShipmentLink
      if (!shipmentLink.awbs.some((awb) => awb.awbNumber === awbNo)) {
        shipmentLink.awbs.push({
          type: "rentedReturnBuyerPickup",
          awbNumber: awbNo,
          createdAt: new Date(),
        });
      }

      await notifyReverseShipment(sellerEmail, orderId, awbNo);
    } else if (returnStep === "qualityFail") {
      await Order.findByIdAndUpdate(
        orderId,
        {
          $set: {
            "RentedReturnProcessingDetails.sellerDelivery.trackingNumber":
              awbNo,
            "RentedReturnProcessingDetails.sellerDelivery.deliveryStatus":
              "Pickup Scheduled",
            "RentedReturnProcessingDetails.sellerDelivery.deliveryStatusHistory":
              [
                ...(order.RentedReturnProcessingDetails?.sellerDelivery
                  ?.deliveryStatusHistory || []),
                {
                  status: "Pickup Scheduled",
                  timestamp: new Date(),
                  updatedBy: payload.updatedBy || null,
                  notes: payload.notes || "",
                },
              ],
            "RentedReturnProcessingDetails.sellerDelivery.assignedAt":
              new Date(),
            orderStatus: "Rented Return Delivered",
            orderStatusHistory: [
              ...(order.orderStatusHistory || []),
              { status: "Rented Return Delivered", timestamp: new Date() },
            ],
          },
        },
        { new: true }
      );

      // Add AWB to ShipmentLink
      if (!shipmentLink.awbs.some((awb) => awb.awbNumber === awbNo)) {
        shipmentLink.awbs.push({
          type: "rentedReturnSellerDelivery",
          awbNumber: awbNo,
          createdAt: new Date(),
        });
      }

      await notifyReverseShipment(sellerEmail, orderId, awbNo);
    } else {
      return res
        .status(400)
        .json({ success: false, message: "Invalid returnStep provided" });
    }

    // Save ShipmentLink if modified
    if (shipmentLink.isModified("awbs")) {
      await shipmentLink.save();
      console.log(
        "ShipmentLink updated for rented return reverse:",
        shipmentLink
      );
    }

    res.status(200).json({ success: true, awbNo, consignment_type: "REVERSE" });
  } catch (error) {
    console.log("Error in createRentedReturnReverseShipment:", {
      message: error.message,
      status: error.response?.status,
      data: error.response?.data,
    });
    const status = error.response?.status || 500;
    res.status(status).json({
      success: false,
      error: error.response?.data?.error || error.message,
    });
  }
};

// const createRentedReturnForwardShipment = async (req, res) => {
//   try {
//     const payload = req.body;
//     console.log("Received Rented Return Forward Payload:", payload);

//     if (payload.consignment_type !== "FORWARD") {
//       return res.status(400).json({
//         success: false,
//         error: "Invalid consignment type for rented return forward shipment",
//       });
//     }

//     const requiredFields = [
//       "origin_address_name",
//       "origin_address_city",
//       "destination_address_name",
//       "destination_address_city",
//       "origin_address_mobile_number", // ← ADD THIS
//       "destination_address_mobile_number", // ← ADD THIS
//     ];
//     for (const field of requiredFields) {
//       if (!payload[field]) {
//         return res.status(400).json({
//           success: false,
//           message: `Missing required field: ${field}`,
//         });
//       }
//     }

//       // ============ JEEBLY PICKUP DATE VALIDATION (UAEDST - NO BUG) ============
//     const pickupDateStr = payload.pickup_date?.trim();
//     if (!pickupDateStr || !/^\d{4}-\d{2}-\d{2}$/.test(pickupDateStr)) {
//       return res.status(400).json({
//         success: false,
//         message: "pickup_date missing or invalid format (YYYY-MM-DD)",
//       });
//     }

//     // Parse directly as Dubai date (no time conversion)
//     const [year, month, day] = pickupDateStr.split("-").map(Number);
//     const pickupDateDubai = new Date(year, month - 1, day); // Midnight Dubai

//     // Current Dubai time (UTC+4)
//     const nowDubai = new Date(Date.now() + 4 * 60 * 60 * 1000);
//     const todayDubai = new Date(nowDubai.getFullYear(), nowDubai.getMonth(), nowDubai.getDate());

//     // Compare only date part
//     if (pickupDateDubai < todayDubai) {
//       return res.status(400).json({
//         success: false,
//         message: "Pickup date cannot be in the past",
//       });
//     }

//     // Sunday check (0 = Sunday)
//     if (pickupDateDubai.getDay() === 0) {
//       return res.status(400).json({
//         success: false,
//         message: "Sunday pickup not allowed by Jeebly",
//       });
//     }

//     // 4 PM cutoff (same day)
//     if (
//       pickupDateDubai.getTime() === todayDubai.getTime() &&
//       nowDubai.getHours() >= 16
//     ) {
//       return res.status(400).json({
//         success: false,
//         message: "After 4 PM Dubai time → next working day only",
//       });
//     }

//     // Valid → attach clean date (for DB)
//     payload.pickup_date_obj = pickupDateDubai;
//     // =====================================================================

//     const response = await axios.post(
//       `${baseUrl}/customer/create_shipment`,
//       payload,
//       {
//         headers,
//         timeout: 10000,
//       }
//     );
//     console.log("Jeebly Response for Rented Return Forward:", response.data);
//     const awbNo = response.data["AWB No"];

//     const shipmentData = {
//       awbNo,
//       delivery_type: payload.delivery_type || "Next Day",
//       load_type: payload.load_type || "Non-document",
//       consignment_type: "FORWARD",
//       description:
//         payload.description ||
//         `Rented Return Delivery to Seller for Order #${payload.customer_reference_number}`,
//       weight: payload.weight || 1,
//       payment_type: payload.payment_type || "PREPAID",
//       cod_amount: payload.cod_amount || 0,
//       num_pieces: payload.num_pieces || 1,
//       customer_reference_number: payload.customer_reference_number,
//       origin_address_name: payload.origin_address_name,
//       origin_address_mob_no_country_code:
//         payload.origin_address_mob_no_country_code || "971",
//       origin_address_mobile_number: payload.origin_address_mobile_number, // ← FIXED
//       origin_address_house_no: payload.origin_address_house_no,
//       origin_address_building_name: payload.origin_address_building_name,
//       origin_address_area: payload.origin_address_area,
//       origin_address_landmark: payload.origin_address_landmark,
//       origin_address_city: payload.origin_address_city,
//       origin_address_type: payload.origin_address_type || "Normal",
//       destination_address_name: payload.destination_address_name,
//       destination_address_mob_no_country_code:
//         payload.destination_address_mob_no_country_code || "971",
//       destination_address_mobile_number:
//         payload.destination_address_mobile_number,
//       destination_address_house_no: payload.destination_address_house_no,
//       destination_address_building_name:
//         payload.destination_address_building_name,
//       destination_address_area: payload.destination_address_area,
//       destination_address_landmark: payload.destination_address_landmark,
//       destination_address_city: payload.destination_address_city,
//       destination_address_type: payload.destination_address_type || "Normal",
//       pickup_date: pickupDate,
//       rejectionReason: payload.rejectionReason || null,
//       uploadPhotos: payload.uploadphotos || "",
//     };

//     const shipment = new Shipment(shipmentData);
//     await shipment.save();

//     const orderId = payload.customer_reference_number;
//     const order = await Order.findById(orderId)
//       .populate({
//         path: "products.product",
//         populate: { path: "seller" },
//       })
//       .populate("buyer");
//     if (!order) {
//       return res
//         .status(404)
//         .json({ success: false, message: "Order not found" });
//     }

//     const sellerEmail =
//       order.products[0]?.product?.seller?.email || "default@example.com";

//     const ShipmentLink = require("../models/shipmentLink");
//     let shipmentLink = await ShipmentLink.findOne({ orderId });
//     if (!shipmentLink) {
//       shipmentLink = new ShipmentLink({ orderId, awbs: [] });
//     }

//     const returnStep = payload.returnStep;
//     if (returnStep === "qualityCheckComplete") {
//       await Order.findByIdAndUpdate(
//         orderId,
//         {
//           $set: {
//             "RentedReturnProcessingDetails.sellerDelivery.trackingNumber":
//               awbNo,
//             "RentedReturnProcessingDetails.sellerDelivery.deliveryStatus":
//               "Pickup Scheduled",
//             "RentedReturnProcessingDetails.sellerDelivery.deliveryStatusHistory":
//               [
//                 ...(order.RentedReturnProcessingDetails?.sellerDelivery
//                   ?.deliveryStatusHistory || []),
//                 {
//                   status: "Pickup Scheduled",
//                   timestamp: new Date(),
//                   updatedBy: payload.updatedBy || null,
//                   notes: payload.notes || "",
//                 },
//               ],
//             "RentedReturnProcessingDetails.sellerDelivery.assignedAt":
//               new Date(),
//             orderStatus: "Rented Return Scheduled",
//             orderStatusHistory: [
//               ...(order.orderStatusHistory || []),
//               { status: "Rented Return Scheduled", timestamp: new Date() },
//             ],
//           },
//         },
//         { new: true }
//       );

//       if (!shipmentLink.awbs.some((awb) => awb.awbNumber === awbNo)) {
//         shipmentLink.awbs.push({
//           type: "rentedReturnSellerDelivery",
//           awbNumber: awbNo,
//           createdAt: new Date(),
//         });
//       }

//       await notifyReverseShipment(sellerEmail, orderId, awbNo);
//     } else {
//       return res
//         .status(400)
//         .json({ success: false, message: "Invalid returnStep" });
//     }

//     if (shipmentLink.isModified("awbs")) {
//       await shipmentLink.save();
//     }

//     res.status(200).json({ success: true, awbNo, consignment_type: "FORWARD" });
//   } catch (error) {
//     console.log("Error in createRentedReturnForwardShipment:", {
//       message: error.message,
//       status: error.response?.status,
//       data: error.response?.data,
//     });
//     const status = error.response?.status || 500;
//     res.status(status).json({
//       success: false,
//       error: error.response?.data?.error || error.message,
//     });
//   }
// };

const createRentedReturnForwardShipment = async (req, res) => {
  try {
    const payload = req.body;
    console.log("Received Rented Return Forward Payload:", payload);

    if (payload.consignment_type !== "FORWARD") {
      return res.status(400).json({
        success: false,
        error: "Invalid consignment type for rented return forward shipment",
      });
    }

    const requiredFields = [
      "origin_address_name",
      "origin_address_city",
      "destination_address_name",
      "destination_address_city",
      "origin_address_mobile_number",
      "destination_address_mobile_number",
    ];
    for (const field of requiredFields) {
      if (!payload[field]) {
        return res.status(400).json({
          success: false,
          message: `Missing required field: ${field}`,
        });
      }
    }

    // ============ JEEBLY PICKUP DATE VALIDATION (DUBAI TIME - ZERO BUG) ============
    const pickupDateStr = payload.pickup_date?.trim();
    if (!pickupDateStr || !/^\d{4}-\d{2}-\d{2}$/.test(pickupDateStr)) {
      return res.status(400).json({
        success: false,
        message: "pickup_date missing or invalid format (YYYY-MM-DD)",
      });
    }

    const [year, month, day] = pickupDateStr.split("-").map(Number);
    const pickupDateDubai = new Date(year, month - 1, day); // Midnight Dubai

    const nowDubai = new Date(Date.now() + 4 * 60 * 60 * 1000); // UTC+4
    const todayDubai = new Date(nowDubai.getFullYear(), nowDubai.getMonth(), nowDubai.getDate());

    if (pickupDateDubai < todayDubai) {
      return res.status(400).json({
        success: false,
        message: "Pickup date cannot be in the past",
      });
    }

    if (pickupDateDubai.getDay() === 0) {
      return res.status(400).json({
        success: false,
        message: "Sunday pickup not allowed by Jeebly",
      });
    }

    // 4 PM cutoff → auto next working day
    let finalPickupDate = pickupDateStr;
    if (
      pickupDateDubai.getTime() === todayDubai.getTime() &&
      nowDubai.getHours() >= 16
    ) {
      const nextDay = new Date(todayDubai);
      nextDay.setDate(nextDay.getDate() + 1);
      while (nextDay.getDay() === 0) nextDay.setDate(nextDay.getDate() + 1);
      finalPickupDate = nextDay.toISOString().split("T")[0];
      console.log(`4 PM cutoff → auto changed to ${finalPickupDate}`);
    }

    payload.pickup_date = finalPickupDate;
    payload.pickup_date_obj = pickupDateDubai;
    // ==============================================================================

    // Fix uploadphotos → array (Jeebly expects array)
    if (payload.uploadphotos && !Array.isArray(payload.uploadphotos)) {
      payload.uploadphotos = [payload.uploadphotos];
    }
    if (!payload.uploadphotos) payload.uploadphotos = [];

    // Remove pickup_time (not allowed in create_shipment)
    delete payload.pickup_time;

    const response = await axios.post(
      `${baseUrl}/customer/create_shipment`,
      payload,
      {
        headers,
        timeout: 15000,
      }
    );

    console.log("Jeebly Response for Rented Return Forward:", response.data);

    if (response.data.success !== "true") {
      return res.status(400).json({
        success: false,
        message: response.data.message || "Jeebly rejected shipment",
        data: response.data,
      });
    }

    const awbNo = response.data["AWB No"];
    if (!awbNo) {
      return res.status(500).json({
        success: false,
        message: "AWB No not returned by Jeebly",
      });
    }

    const shipmentData = {
      awbNo,
      delivery_type: payload.delivery_type || "Next Day",
      load_type: payload.load_type || "Non-document",
      consignment_type: "FORWARD",
      description:
        payload.description ||
        `QC Passed - Rented Return to Seller #${payload.customer_reference_number}`,
      weight: payload.weight || 2,
      payment_type: payload.payment_type || "PREPAID",
      cod_amount: payload.cod_amount || 0,
      num_pieces: payload.num_pieces || 1,
      customer_reference_number: payload.customer_reference_number,
      origin_address_name: payload.origin_address_name,
      origin_address_mob_no_country_code: payload.origin_address_mob_no_country_code || "971",
      origin_address_mobile_number: payload.origin_address_mobile_number,
      origin_address_house_no: payload.origin_address_house_no || "",
      origin_address_building_name: payload.origin_address_building_name || "",
      origin_address_area: payload.origin_address_area || "",
      origin_address_landmark: payload.origin_address_landmark || "",
      origin_address_city: payload.origin_address_city,
      origin_address_type: payload.origin_address_type || "Normal",
      destination_address_name: payload.destination_address_name,
      destination_address_mob_no_country_code: payload.destination_address_mob_no_country_code || "971",
      destination_address_mobile_number: payload.destination_address_mobile_number,
      destination_address_house_no: payload.destination_address_house_no || "",
      destination_address_building_name: payload.destination_address_building_name || "",
      destination_address_area: payload.destination_address_area || "",
      destination_address_landmark: payload.destination_address_landmark || "",
      destination_address_city: payload.destination_address_city,
      destination_address_type: payload.destination_address_type || "Normal",
      pickup_date: finalPickupDate,
      rejectionReason: payload.rejectionReason || null,
      uploadPhotos: payload.uploadphotos,
    };

    const shipment = new Shipment(shipmentData);
    await shipment.save();

    const orderId = payload.customer_reference_number;
    const order = await Order.findById(orderId)
      .populate({
        path: "products.product",
        populate: { path: "seller" },
      })
      .populate("buyer");

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    const sellerEmail = order.products[0]?.product?.seller?.email || "default@example.com";

    const ShipmentLink = require("../models/shipmentLink");
    let shipmentLink = await ShipmentLink.findOne({ orderId });
    if (!shipmentLink) {
      shipmentLink = new ShipmentLink({ orderId, awbs: [] });
    }

    const returnStep = payload.returnStep;
    if (returnStep === "qualityCheckComplete") {
      await Order.findByIdAndUpdate(
        orderId,
        {
          $set: {
            "RentedReturnProcessingDetails.sellerDelivery.trackingNumber": awbNo,
            "RentedReturnProcessingDetails.sellerDelivery.deliveryStatus": "Pickup Scheduled",
            "RentedReturnProcessingDetails.sellerDelivery.deliveryStatusHistory": [
              ...(order.RentedReturnProcessingDetails?.sellerDelivery?.deliveryStatusHistory || []),
              {
                status: "Pickup Scheduled",
                timestamp: new Date(),
                updatedBy: payload.updatedBy || null,
                notes: payload.notes || "",
              },
            ],
            "RentedReturnProcessingDetails.sellerDelivery.assignedAt": new Date(),
            orderStatus: "Rented Return Scheduled",
            orderStatusHistory: [
              ...(order.orderStatusHistory || []),
              { status: "Rented Return Scheduled", timestamp: new Date() },
            ],
          },
        },
        { new: true }
      );

      if (!shipmentLink.awbs.some((awb) => awb.awbNumber === awbNo)) {
        shipmentLink.awbs.push({
          type: "rentedReturnSellerDelivery",
          awbNumber: awbNo,
          createdAt: new Date(),
        });
      }

      await notifyReverseShipment(sellerEmail, orderId, awbNo);
    } else {
      return res.status(400).json({ success: false, message: "Invalid returnStep" });
    }

    if (shipmentLink.isModified("awbs")) {
      await shipmentLink.save();
    }

    res.status(200).json({
      success: true,
      awbNo,
      pickup_date: finalPickupDate,
      message: "Created Successfully",
      consignment_type: "FORWARD",
    });
  } catch (error) {
    console.log("Error in createRentedReturnForwardShipment:", {
      message: error.message,
      status: error.response?.status,
      data: error.response?.data,
      stack: error.stack,
    });
    const status = error.response?.status || 500;
    res.status(status).json({
      success: false,
      error: error.response?.data?.message || error.message || "Server error",
    });
  }
};

const createReverseShipmentKukuit = async (req, res) => {
  try {
    const payload = req.body;
    console.log("Kukuit Reverse Payload:", payload);

    if (payload.consignment_type !== "REVERSE") {
      return res
        .status(400)
        .json({ success: false, error: "Invalid consignment type" });
    }

    const requiredFields = [
      "origin_address_name",
      "origin_address_city",
      "destination_address_name",
      "destination_address_city",
    ];
    for (const field of requiredFields) {
      if (!payload[field]) {
        return res.status(400).json({
          success: false,
          message: `Missing required field: ${field}`,
        });
      }
    }

    const pickupDate = new Date(payload.pickup_date || new Date());
    if (isNaN(pickupDate.getTime()) || pickupDate < new Date()) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid or past pickup date" });
    }

    const response = await axios.post(
      `${baseUrl}/customer/create_shipment`,
      payload,
      { headers, timeout: 10000 }
    );
    const awbNo = response.data["AWB No"];

    const shipment = new Shipment({
      awbNo,
      delivery_type: payload.delivery_type || "Next Day",
      load_type: payload.load_type || "Non-document",
      consignment_type: "REVERSE",
      description:
        payload.description ||
        `Pickup/Return for Kukuit #${payload.customer_reference_number}`,
      weight: payload.weight || 1,
      payment_type: payload.payment_type || "PREPAID",
      cod_amount: payload.cod_amount || 0,
      num_pieces: payload.num_pieces || 1,
      customer_reference_number: payload.customer_reference_number,
      origin_address_name: payload.origin_address_name,
      origin_address_mob_no_country_code:
        payload.origin_address_mob_no_country_code || "971",
      origin_address_mobile_number: payload.origin_address_mobile_number,
      origin_address_house_no: payload.origin_address_house_no,
      origin_address_building_name: payload.origin_address_building_name,
      origin_address_area: payload.origin_address_area,
      origin_address_landmark: payload.origin_address_landmark,
      origin_address_city: payload.origin_address_city,
      origin_address_type: payload.origin_address_type || "Normal",
      destination_address_name: payload.destination_address_name,
      destination_address_mob_no_country_code:
        payload.destination_address_mob_no_country_code || "971",
      destination_address_mobile_number:
        payload.destination_address_mobile_number,
      destination_address_house_no: payload.destination_address_house_no,
      destination_address_building_name:
        payload.destination_address_building_name,
      destination_address_area: payload.destination_address_area,
      destination_address_landmark: payload.destination_address_landmark,
      destination_address_city: payload.destination_address_city,
      destination_address_type: payload.destination_address_type || "Normal",
      pickup_date: pickupDate,
      rejectionReason: payload.rejectionReason || null,
      uploadphotos: payload.uploadphotos || "",
    });
    await shipment.save();

    const referenceId = payload.customer_reference_number;
    const kukuit = await Kukuit.findById(referenceId).populate("seller");
    if (!kukuit) {
      return res
        .status(404)
        .json({ success: false, message: "Kukuit not found" });
    }

    // let shipmentLink = await ShipmentLink.findOne({ referenceId });
    // if (!shipmentLink)
    //   shipmentLink = new ShipmentLink({ referenceId, awbs: [] });

    const updateData = {
      "kukuitProcessingDetails.pickupDetails.awbNumber": awbNo,
      "kukuitProcessingDetails.pickupDetails.pickupStatus": "Pickup Scheduled",
      "kukuitProcessingDetails.pickupDetails.pickupStatusHistory": [
        ...(kukuit.kukuitProcessingDetails?.pickupDetails
          ?.pickupStatusHistory || []),
        { status: "Pickup Scheduled", timestamp: new Date() },
      ],
      kukuitStatusHistory: [
        ...(kukuit.kukuitStatusHistory || []),
        { status: "Assigned to Pickup", timestamp: new Date() },
      ],
      status: "Assigned to Pickup",
    };

    if (payload.warehouseId) {
      updateData["kukuitProcessingDetails.warehouseId"] = payload.warehouseId;
    }

    await Kukuit.findByIdAndUpdate(
      referenceId,
      { $set: updateData },
      { new: true }
    );

    // if (!shipmentLink.awbs.some((awb) => awb.awbNumber === awbNo)) {
    //   shipmentLink.awbs.push({
    //     type: "pickup",
    //     awbNumber: awbNo,
    //     createdAt: new Date(),
    //   });
    // }
    // if (shipmentLink.isModified("awbs")) await shipmentLink.save();

    await notifyShipmentScheduled(
      kukuit.seller?.email || "default@example.com",
      referenceId,
      awbNo
    );

    res.status(200).json({ success: true, awbNo, consignment_type: "REVERSE" });
  } catch (error) {
    console.error("Kukuit Reverse Error:", error.message);
    res.status(error.response?.status || 500).json({
      success: false,
      error: error.response?.data?.error || error.message,
    });
  }
};

const createReverseShipmentGiveaway = async (req, res) => {
  try {
    const payload = req.body;
    console.log("Giveaway Reverse Payload:", payload);

    // Validate consignment type
    if (payload.consignment_type !== "REVERSE") {
      return res
        .status(400)
        .json({ success: false, error: "Invalid consignment type" });
    }

    // Required fields for Jeebly
    const requiredFields = [
      "origin_address_name",
      "origin_address_city",
      "destination_address_name",
      "destination_address_city",
      "pickup_date",
      "pickup_time",
    ];
    for (const field of requiredFields) {
      if (!payload[field]) {
        return res.status(400).json({
          success: false,
          message: `Missing required field: ${field}`,
        });
      }
    }

    // Validate pickup_date format & future date
    const pickupDateStr = payload.pickup_date;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(pickupDateStr)) {
      return res.status(400).json({
        success: false,
        message: "pickup_date must be in YYYY-MM-DD format",
      });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const requestedDate = new Date(pickupDateStr + "T00:00:00");

    if (requestedDate < today) {
      return res.status(400).json({
        success: false,
        message: "Pickup date cannot be in the past",
      });
    }

    if (requestedDate.getDay() === 0) {
      return res.status(400).json({
        success: false,
        message: "Pickup cannot be scheduled on Sunday",
      });
    }

    // Prepare payload for Jeebly (add missing defaults)
    const jeeblyPayload = {
      ...payload,
      // Add missing fields with defaults
      origin_address_landmark: payload.origin_address_landmark || "",
      origin_address_type: payload.origin_address_type || "Normal",
      destination_address_mob_no_country_code:
        payload.destination_address_mob_no_country_code || "971",
      destination_address_house_no: payload.destination_address_house_no || "",
      destination_address_building_name:
        payload.destination_address_building_name || "",
      destination_address_landmark: payload.destination_address_landmark || "",
      destination_address_type: payload.destination_address_type || "Normal",
    };

    console.log("Sending to Jeebly:", jeeblyPayload);

    // Call Jeebly API
    const response = await axios.post(
      `${baseUrl}/customer/create_shipment`,
      jeeblyPayload,
      { headers, timeout: 30000 } // Increased timeout
    );

    console.log("Jeebly Response:", response.data);
    const awbNo = response.data["AWB No"];

    if (!awbNo) {
      return res.status(500).json({
        success: false,
        message: "AWB not received from Jeebly",
        jeeblyResponse: response.data,
      });
    }

    // Save Shipment (pickup_date as STRING)
    const shipment = new Shipment({
      awbNo,
      delivery_type: payload.delivery_type || "Next Day",
      load_type: payload.load_type || "Non-document",
      consignment_type: "REVERSE",
      description:
        payload.description ||
        `Giveaway Pickup #${payload.customer_reference_number}`,
      weight: payload.weight || 1,
      payment_type: payload.payment_type || "PREPAID",
      cod_amount: payload.cod_amount || 0,
      num_pieces: payload.num_pieces || 1,
      customer_reference_number: payload.customer_reference_number,
      origin_address_name: payload.origin_address_name,
      origin_address_mob_no_country_code:
        payload.origin_address_mob_no_country_code || "971",
      origin_address_mobile_number: payload.origin_address_mobile_number,
      origin_address_house_no: payload.origin_address_house_no || "",
      origin_address_building_name: payload.origin_address_building_name || "",
      origin_address_area: payload.origin_address_area || "",
      origin_address_landmark: payload.origin_address_landmark || "",
      origin_address_city: payload.origin_address_city,
      origin_address_type: payload.origin_address_type || "Normal",
      destination_address_name: payload.destination_address_name,
      destination_address_mob_no_country_code:
        payload.destination_address_mob_no_country_code || "971",
      destination_address_mobile_number:
        payload.destination_address_mobile_number,
      destination_address_house_no: payload.destination_address_house_no || "",
      destination_address_building_name:
        payload.destination_address_building_name || "",
      destination_address_area: payload.destination_address_area || "",
      destination_address_landmark: payload.destination_address_landmark || "",
      destination_address_city: payload.destination_address_city,
      destination_address_type: payload.destination_address_type || "Normal",
      pickup_date: pickupDateStr, // ← STRING, not Date object
      pickup_time: payload.pickup_time || "09:00",
      rejectionReason: payload.rejectionReason || null,
      uploadphotos: payload.uploadphotos || "",
    });
    await shipment.save();

    // Find & Update Giveaway
    const referenceId = payload.customer_reference_number;
    const giveaway = await Giveaway.findById(referenceId).populate("seller");
    if (!giveaway) {
      return res
        .status(404)
        .json({ success: false, message: "Giveaway not found" });
    }

    const updateData = {
      "giveawayProcessingDetails.pickupDetails.awbNumber": awbNo,
      "giveawayProcessingDetails.pickupDetails.pickupStatus":
        "Pickup Scheduled",
      "giveawayProcessingDetails.pickupDetails.pickupStatusHistory": [
        ...(giveaway.giveawayProcessingDetails?.pickupDetails
          ?.pickupStatusHistory || []),
        { status: "Pickup Scheduled", timestamp: new Date() },
      ],
      giveawayStatusHistory: [
        ...(giveaway.giveawayStatusHistory || []),
        { status: "Assigned to Pickup", timestamp: new Date() },
      ],
      status: "Assigned to Pickup",
    };

    if (payload.warehouseId) {
      updateData["giveawayProcessingDetails.warehouseId"] = payload.warehouseId;
    }

    await Giveaway.findByIdAndUpdate(
      referenceId,
      { $set: updateData },
      { new: true }
    );

    // Email notification
    await notifyShipmentScheduled(
      giveaway.seller?.email || "default@example.com",
      referenceId,
      awbNo,
      "Giveaway"
    );

    res.status(200).json({
      success: true,
      awbNo,
      consignment_type: "REVERSE",
      message: "Giveaway pickup scheduled successfully",
    });
  } catch (error) {
    console.error(
      "Giveaway Reverse Error:",
      error.response?.data || error.message
    );
    res.status(error.response?.status || 500).json({
      success: false,
      error:
        error.response?.data?.error ||
        error.response?.data?.message ||
        error.message,
      debug: error.response?.data, // For debugging
    });
  }
};

// Generate Single Label (dynamic reference_number)
const generateSingleLabel = async (req, res) => {
  try {
    const { reference_number } = req.body;
    const response = await axios.post(
      `${baseUrl}/customer/generate_single_label`,
      { reference_number },
      {
        headers,
        responseType: "arraybuffer",
        timeout: 10000, // 10-second timeout
      }
    );

    res.set("Content-Type", "application/pdf");
    res.send(response.data);
  } catch (error) {
    res
      .status(500)
      .json({ error: error.response?.data.error || error.message });
  }
};

// Track Shipment (dynamic reference_number)
const trackShipment = async (req, res) => {
  try {
    const { reference_number } = req.body;
    const response = await axios.post(
      `${baseUrl}/customer/track_shipment`,
      { reference_number },
      {
        headers,
        timeout: 10000, // 10-second timeout
      }
    );

    await Shipment.findOneAndUpdate(
      { awbNo: reference_number },
      { status: response.data.Tracking.last_status, updatedAt: new Date() },
      { new: true }
    );

    res.status(200).json(response.data);
  } catch (error) {
    res
      .status(500)
      .json({ error: error.response?.data.error || error.message });
  }
};

// Cancel Shipment (dynamic reference_number)
const cancelShipment = async (req, res) => {
  try {
    const { reference_number } = req.body;
    const response = await axios.post(
      `${baseUrl}/customer/cancel_shipment`,
      { reference_number },
      {
        headers,
        timeout: 10000, // 10-second timeout
      }
    );

    await Shipment.findOneAndUpdate(
      { awbNo: reference_number },
      { status: "Cancelled", updatedAt: new Date() },
      { new: true }
    );

    res.status(200).json(response.data);
  } catch (error) {
    res
      .status(500)
      .json({ error: error.response?.data.error || error.message });
  }
};

module.exports = {
  createShipment,
  createReverseShipment,
  createReverseShipmentKukuit,
  createReturnForwardShipment,
  createReturnReverseShipment,
  createReverseShipmentGiveaway,
  createRentedReturnReverseShipment,
  createRentedReturnForwardShipment,
  generateSingleLabel,
  trackShipment,
  cancelShipment,
};
