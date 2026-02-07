
const aws = require("aws-sdk");
const PDFDocument = require("pdfkit");
const Jimp = require('jimp');
const https = require("https");
const { v4: uuidv4 } = require("uuid");
const mongoose = require("mongoose");
require("dotenv").config();

// Configure AWS S3
aws.config.update({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: "ap-south-1",
});

const s3 = new aws.S3();

// Generate unique invoice number
const generateInvoiceNumber = async () => {
  const date = new Date();
  const year = date.getFullYear().toString().slice(-2);
  const month = (date.getMonth() + 1).toString().padStart(2, "0");

  const count = await mongoose.model("Invoice").countDocuments({
    createdAt: {
      $gte: new Date(date.getFullYear(), date.getMonth(), 1),
      $lt: new Date(date.getFullYear(), date.getMonth() + 1, 1),
    },
  });

  const uuidSegment = uuidv4().slice(0, 4).toUpperCase();
  return `INV${year}${month}${(count + 1).toString().padStart(4, "0")}-${uuidSegment}`;
};

// Fetch image buffer from URL
const fetchImageBuffer = (url) => {
  return new Promise((resolve, reject) => {
    https
      .get(url, (response) => {
        const chunks = [];
        response.on("data", (chunk) => chunks.push(chunk));
        response.on("end", () => resolve(Buffer.concat(chunks)));
        response.on("error", reject);
      })
      .on("error", reject);
  });
};





const processImageForPDF = async (imageBuffer) => {
  console.log("Processing image buffer:", imageBuffer ? "Valid" : "Null/Undefined");
  try {
    if (!Jimp || typeof Jimp.read !== 'function') {
      throw new Error('Jimp.read is not available in this version or module');
    }
    const image = await Jimp.read(imageBuffer);
    console.log("Jimp.read successful, width:", image.bitmap.width);
    const processedBuffer = await image
      .resize(100, 100, Jimp.RESIZE_BEZIER)
      .getBufferAsync(Jimp.MIME_PNG);
    return processedBuffer;
  } catch (error) {
    console.error("Error in Jimp processing:", error.message, error.stack);
    return null;
  }
};

const generateInvoicePDF = async (order) => {
  return new Promise(async (resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: "A4",
        margin: 50,
        bufferPages: true,
      });

      const chunks = [];
      doc.on("data", (chunk) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      const layout = {
        logo: { x: 50, y: 45, width: 75 },
        companyName: { x: 150, y: 45, width: 400, align: "right" },
        companyDetails: { x: 150, y: 80, width: 400, align: "right" },
        billSection: {
          left: { x: 50, y: 200 },
          right: { x: 300, y: 200 },
        },
        table: {
          top: 300,
          imageSize: 40,
          rowHeight: 50,
          columns: {
            image: { x: 50, width: 50, label: "IMAGE" },
            productName: { x: 110, width: 150, label: "PRODUCT NAME" },
            size: { x: 270, width: 70, align: "center", label: "SIZE" },
            price: { x: 350, width: 70, align: "right", label: "PRICE" },
            quantity: { x: 430, width: 50, align: "center", label: "QTY" },
            total: { x: 490, width: 60, align: "right", label: "TOTAL" },
          },
        },
        totals: { x: 350, y: 500, valuesX: 450 },
      };

      const styles = {
        fonts: {
          normal: "Helvetica",
          bold: "Helvetica-Bold",
          italic: "Helvetica-Oblique",
        },
        colors: {
          primary: "#1A3C34",
          secondary: "#666666",
          accent: "#2E7D32",
          separator: "#E0E0E0",
        },
        fontSizes: {
          title: 24,
          header: 18,
          body: 10,
          small: 8,
        },
      };

      // Add company logo
      try {
        const logoUrl = "https://s3.ap-central-1.amazonaws.com/kukuweb/others/1736894596286_Logo%20PNG%20%281%29.png";
        const imageBuffer = await fetchImageBuffer(logoUrl);
        if (imageBuffer) {
          doc.image(imageBuffer, layout.logo.x, layout.logo.y, { width: layout.logo.width });
        }
      } catch (error) {
        console.warn("Error loading logo, skipping:", error);
      }

      // Company details
      doc
        .font(styles.fonts.bold)
        .fontSize(styles.fontSizes.title)
        .fillColor(styles.colors.primary)
        .text("Kuku", layout.companyName.x, layout.companyName.y, { align: layout.companyName.align, width: layout.companyName.width });

      doc
        .font(styles.fonts.normal)
        .fontSize(styles.fontSizes.body)
        .fillColor(styles.colors.secondary)
        .text(
          "Kuku Technologies FZ-LLC\nDubai Internet City, Building 3\nDubai, United Arab Emirates\nEmail: info@kuku.ae\nPhone: +971 4 123 4567",
          layout.companyDetails.x,
          layout.companyDetails.y,
          { align: layout.companyDetails.align, width: layout.companyDetails.width }
        );

      // Invoice title and separator
      doc
        .moveTo(50, 140)
        .lineTo(550, 140)
        .strokeColor(styles.colors.accent)
        .stroke();

      doc
        .font(styles.fonts.bold)
        .fontSize(styles.fontSizes.header)
        .fillColor(styles.colors.primary)
        .text("INVOICE", 50, 160);

      // Invoice and billing details
      doc
        .font(styles.fonts.bold)
        .fontSize(styles.fontSizes.small)
        .text("INVOICE DETAILS", layout.billSection.left.x, layout.billSection.left.y);

      doc
        .font(styles.fonts.normal)
        .fontSize(styles.fontSizes.body)
        .text(
          `Invoice Date: ${new Date().toLocaleDateString()}\nOrder ID: ${order._id}\nPayment Method: ${order.paymentMethod}`,
          layout.billSection.left.x,
          layout.billSection.left.y + 20
        );

      const shippingAddress = await mongoose.model("Address").findById(order.shippingAddress);
      if (shippingAddress) {
        doc
          .font(styles.fonts.bold)
          .fontSize(styles.fontSizes.small)
          .text("BILL TO", layout.billSection.right.x, layout.billSection.right.y);

        doc
          .font(styles.fonts.normal)
          .fontSize(styles.fontSizes.body)
          .text(
            `${order.buyerName}\n${shippingAddress.street || ""}\n${shippingAddress.apartmentName ? `${shippingAddress.apartmentName}, ${shippingAddress.apartmentDetails || ""}` : ""}\n${shippingAddress.city}, ${shippingAddress.state}, ${shippingAddress.country} ${shippingAddress.postalCode}\nPhone: ${shippingAddress.phoneNumber}\nEmail: ${order.buyer.email || "N/A"}`,
            layout.billSection.right.x,
            layout.billSection.right.y + 20
          );
        // Add gap after billing address
        doc.moveDown(1);
      }

      // Table headers
      const tableTop = layout.table.top;
      doc.font(styles.fonts.bold).fontSize(styles.fontSizes.small).fillColor(styles.colors.primary);

      Object.entries(layout.table.columns).forEach(([key, column]) => {
        doc.text(column.label, column.x, tableTop, { width: column.width, align: column.align || "left" });
      });

      doc
        .moveTo(50, tableTop + 15)
        .lineTo(550, tableTop + 15)
        .stroke();

      // Table rows
      let y = tableTop + 30;
      doc.font(styles.fonts.normal).fontSize(styles.fontSizes.body);

      for (const item of order.products) {
        if (y > 700) {
          doc.addPage();
          y = 50;
        }

        const product = await mongoose.model("Product").findById(item.product);
        if (product && product.images && product.images.length > 0) {
          try {
            const imageBuffer = await fetchImageBuffer(product.images[0]); // Use the first image
            const processedImage = await processImageForPDF(imageBuffer);
            if (processedImage) {
              doc.image(processedImage, layout.table.columns.image.x, y, { width: layout.table.imageSize, height: layout.table.imageSize });
            }
          } catch (error) {
            console.warn("Skipping product image due to error:", error);
          }
        }

        doc.text(item.productName, layout.table.columns.productName.x, y, { width: layout.table.columns.productName.width, align: "left" });
        doc.text(item.size || "", layout.table.columns.size.x, y, { width: layout.table.columns.size.width, align: "center" });
        doc.text(item.price.toFixed(2), layout.table.columns.price.x, y, { width: layout.table.columns.price.width, align: "right" });
        doc.text(item.quantity.toString(), layout.table.columns.quantity.x, y, { width: layout.table.columns.quantity.width, align: "center" });
        doc.text((item.price * item.quantity).toFixed(2), layout.table.columns.total.x, y, { width: layout.table.columns.total.width, align: "right" });

        y += layout.table.rowHeight;
        doc.moveTo(50, y).lineTo(550, y).strokeColor(styles.colors.separator).stroke();
      }

      // Totals section
      y = layout.totals.y;
      doc.font(styles.fonts.normal).fontSize(styles.fontSizes.body);
      doc.text("Subtotal:", layout.totals.x, y).text(order.totalAmount.toFixed(2), layout.totals.valuesX, y, { width: 70, align: "right" });

      if (order.discount > 0) {
        y += 20;
        doc.text("Discount:", layout.totals.x, y).text(`- ${order.discount.toFixed(2)}`, layout.totals.valuesX, y, { width: 70, align: "right" });
      }

      if (order.taxDetails && (order.taxDetails.gst > 0 || order.taxDetails.vat > 0 || order.taxDetails.otherTaxes > 0)) {
        y += 20;
        const totalTax = (order.taxDetails.gst || 0) + (order.taxDetails.vat || 0) + (order.taxDetails.otherTaxes || 0);
        doc.text("Taxes:", layout.totals.x, y).text(totalTax.toFixed(2), layout.totals.valuesX, y, { width: 70, align: "right" });
      }

      y += 25;
      doc.font(styles.fonts.bold).fontSize(styles.fontSizes.body + 2).text("TOTAL:", layout.totals.x, y).text(order.finalAmount.toFixed(2), layout.totals.valuesX, y, { width: 70, align: "right" });

      // Footer
      y += 40;
      doc.font(styles.fonts.italic).fontSize(styles.fontSizes.small).fillColor(styles.colors.secondary)
        .text("Thank you for your business!", 50, y, { align: "center", width: 500 })
        .text("This is a computer-generated invoice, no signature required.", 50, y + 20, { align: "center", width: 500 });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};

// Upload PDF to S3
const uploadToS3 = async (pdfBuffer, fileName) => {
  const params = {
    Bucket: process.env.S3_BUCKET_NAME,
    Key: `invoices/${fileName}`,
    Body: pdfBuffer,
    ContentType: "application/pdf",
  };

  try {
    const uploadResult = await s3.upload(params).promise();
    return uploadResult.Location;
  } catch (error) {
    console.error("S3 Upload Error:", error);
    throw error;
  }
};

module.exports = {
  generateInvoiceNumber,
  generateInvoicePDF,
  uploadToS3,
};