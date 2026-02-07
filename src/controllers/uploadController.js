

// const multer = require("multer");
// const multerS3 = require("multer-s3-v3");
// const s3 = require("../config/s3");
// const path = require("path");

// // Helper function to determine content type based on file extension
// const getContentType = (filename) => {
//   const ext = path.extname(filename).toLowerCase();
  
//   // Map file extensions to content types
//   const contentTypes = {
//     '.jpg': 'image/jpeg',
//     '.jpeg': 'image/jpeg',
//     '.png': 'image/png',
//     '.gif': 'image/gif',
//     '.webp': 'image/webp',
//     '.svg': 'image/svg+xml',
//     '.csv': 'text/csv'
//   };
  
//   return contentTypes[ext] || 'application/octet-stream';
// };

// const upload = multer({
//   storage: multerS3({
//     s3: s3,
//     bucket: 'kuku-bucket',
//     contentType: function(req, file, cb) {
//       // Explicitly set the content type based on file extension
//       const contentType = getContentType(file.originalname);
//       cb(null, contentType);
//     },
//     metadata: function(req, file, cb) {
//       cb(null, { fieldName: file.fieldname });
//     },
//     key: function (req, file, cb) {
//       const folder = req.body.folder || "others";
//       const fileName = `${Date.now()}_${file.originalname.replace(/\s+/g, '_')}`;
//       cb(null, `${folder}/${fileName}`);
//     },
//   }),
//   fileFilter: function (req, file, cb) {
//     // Allow only CSV files for bulk upload
//     if (file.fieldname === "file" && path.extname(file.originalname).toLowerCase() !== ".csv") {
//       return cb(new Error("Only CSV files are allowed."));
//     }
//     cb(null, true);
//   },
// });

// const uploadFile = async (req, res) => {
//   upload.single("file")(req, res, function (error) {
//     if (error) {
//       console.log(error);
//       return res
//         .status(400)
//         .json({ message: "File upload failed: " + error.message });
//     }

//     try {
//       if (!req.file) {
//         return res.status(400).json({ message: "File is missing." });
//       }
      
//       console.log("File uploaded with content type:", req.file.contentType);
//       console.log(req.file);
      
//       const fileUrl = req.file.location;

//       res.status(200).json({ fileUrl });
//     } catch (error) {
//       console.error(error);
//       res.status(500).json({ message: "Failed to upload file." });
//     }
//   });
// };

// // Similarly update the uploadMultipleFiles function
// const uploadMultipleFiles = async (req, res) => {
//   upload.array("files", 10)(req, res, function (error) {
//     if (error) {
//       return res
//         .status(400)
//         .json({ message: "File upload failed: " + error.message });
//     }

//     try {
//       if (!req.files || req.files.length === 0) {
//         return res.status(400).json({ message: "Files are missing." });
//       }

//       // Log content types for debugging
//       req.files.forEach(file => {
//         console.log(`File ${file.originalname} uploaded with content type: ${file.contentType}`);
//       });

//       const fileUrls = req.files.map((file) => file.location);

//       res.status(200).json({ fileUrls });
//     } catch (error) {
//       console.error(error);
//       res.status(500).json({ message: "Failed to upload files." });
//     }
//   });
// };

// module.exports = {
//   uploadFile,
//   uploadMultipleFiles,
// };









const multer = require("multer");
const multerS3 = require("multer-s3-v3");
const s3 = require("../config/s3");
const path = require("path");

// Helper function to determine content type based on file extension
const getContentType = (filename) => {
  const ext = path.extname(filename).toLowerCase();
  
  // Map file extensions to content types
  const contentTypes = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
    '.csv': 'text/csv'
  };
  
  return contentTypes[ext] || 'application/octet-stream';
};

const upload = multer({
  storage: multerS3({
    s3: s3,
    bucket: 'kukuweb',
    contentType: function(req, file, cb) {
      // Explicitly set the content type based on file extension
      const contentType = getContentType(file.originalname);
      cb(null, contentType);
    },
    metadata: function(req, file, cb) {
      cb(null, { fieldName: file.fieldname });
    },
    key: function (req, file, cb) {
      const folder = req.body.folder || "others";
      const fileName = `${Date.now()}_${file.originalname.replace(/\s+/g, '_')}`;
      cb(null, `${folder}/${fileName}`);
    },
  }),
  fileFilter: function (req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    
    // ✅ Allow both CSV and images - validate based on file extension only
    const allowedExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.csv'];
    
    if (!allowedExtensions.includes(ext)) {
      return cb(new Error("Invalid file type. Only images (JPG, PNG, GIF, WEBP, SVG) and CSV files are allowed."));
    }
    
    cb(null, true);
  },
});

const uploadFile = async (req, res) => {
  upload.single("file")(req, res, function (error) {
    if (error) {
      console.log("❌ Upload error:", error.message);
      return res
        .status(400)
        .json({ message: "File upload failed: " + error.message });
    }

    try {
      if (!req.file) {
        return res.status(400).json({ message: "File is missing." });
      }

      const folder = req.body.folder || "others";
      const ext = path.extname(req.file.originalname).toLowerCase();
      
      // ✅ Post-upload validation based on folder
      if (folder === "csv_uploads" && ext !== ".csv") {
        return res.status(400).json({ 
          success: false,
          message: "Only CSV files are allowed for bulk uploads." 
        });
      }
      
      if (folder !== "csv_uploads" && ext === ".csv") {
        return res.status(400).json({ 
          success: false,
          message: "CSV files are only allowed in csv_uploads folder." 
        });
      }
      
      console.log("✅ File uploaded successfully:");
      console.log("  - Folder:", folder);
      console.log("  - Filename:", req.file.originalname);
      console.log("  - Content Type:", req.file.contentType);
      console.log("  - Location:", req.file.location);
      
      const fileUrl = req.file.location;

      res.status(200).json({ 
        success: true,
        message: "File uploaded successfully!",
        fileUrl,
        folder: folder,
        filename: req.file.originalname,
        contentType: req.file.contentType
      });
    } catch (error) {
      console.error("❌ Error:", error);
      res.status(500).json({ 
        success: false,
        message: "Failed to upload file.",
        error: error.message 
      });
    }
  });
};

// Similarly update the uploadMultipleFiles function
const uploadMultipleFiles = async (req, res) => {
  upload.array("files", 10)(req, res, function (error) {
    if (error) {
      console.log("❌ Multiple upload error:", error.message);
      return res
        .status(400)
        .json({ message: "File upload failed: " + error.message });
    }

    try {
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({ message: "Files are missing." });
      }

      // Log content types for debugging
      console.log(`✅ ${req.files.length} files uploaded successfully:`);
      req.files.forEach((file, index) => {
        console.log(`  ${index + 1}. ${file.originalname} - ${file.contentType}`);
      });

      const fileUrls = req.files.map((file) => file.location);

      res.status(200).json({ 
        success: true,
        message: "Files uploaded successfully!",
        fileUrls,
        count: fileUrls.length
      });
    } catch (error) {
      console.error("❌ Error:", error);
      res.status(500).json({ 
        success: false,
        message: "Failed to upload files.",
        error: error.message 
      });
    }
  });
};

module.exports = {
  uploadFile,
  uploadMultipleFiles,
};