const express = require("express");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const { PDFParse } = require("pdf-parse");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const db = require("../config/db");

const router = express.Router();

// =====================================
// AUTHENTICATION MIDDLEWARE
// =====================================

const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Access denied. Please login."
    });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();

  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token."
    });
  }
};


// =====================================
// MULTER CONFIGURATION
// =====================================

const uploadFolder = path.join(__dirname, "../uploads");

if (!fs.existsSync(uploadFolder)) {
  fs.mkdirSync(uploadFolder, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadFolder);
  },

  filename: (req, file, cb) => {
    const uniqueName = `${crypto.randomUUID()}.pdf`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,

  limits: {
    fileSize: 10 * 1024 * 1024
  },

  fileFilter: (req, file, cb) => {
    const isPDF =
      file.mimetype === "application/pdf" &&
      path.extname(file.originalname).toLowerCase() === ".pdf";

    if (!isPDF) {
      return cb(new Error("Only PDF files are allowed."));
    }

    cb(null, true);
  }
});


// =====================================
// UPLOAD PDF AND EXTRACT TEXT
// POST /api/study-materials/upload
// =====================================

router.post(
  "/upload",
  verifyToken,
  upload.single("pdf"),
  async (req, res) => {

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select a PDF file."
      });
    }

    const filePath = req.file.path;

    let parser;

    try {

      // Verify that the file has a PDF signature.
      const buffer = await fs.promises.readFile(filePath);

      if (buffer.subarray(0, 5).toString() !== "%PDF-") {
        await fs.promises.unlink(filePath);

        return res.status(400).json({
          success: false,
          message: "The uploaded file is not a valid PDF."
        });
      }

      // Extract PDF text using pdf-parse v2.
      parser = new PDFParse({
        data: buffer
      });

      const result = await parser.getText();

      const extractedText = result.text.trim();

      if (!extractedText) {
        await fs.promises.unlink(filePath);

        return res.status(422).json({
          success: false,
          message: "No readable text found in this PDF."
        });
      }

      // Save PDF details and extracted text in MySQL.
      const sql = `
        INSERT INTO study_materials
        (user_id, file_name, file_path, extracted_text)
        VALUES (?, ?, ?, ?)
      `;

      const relativePath = `uploads/${req.file.filename}`;

      db.query(
        sql,
        [
          req.user.userId,
          req.file.originalname,
          relativePath,
          extractedText
        ],
        async (err, result) => {

          if (err) {
            console.error("Database error:", err);

            try {
              await fs.promises.unlink(filePath);
            } catch (cleanupError) {
              console.error("File cleanup error:", cleanupError);
            }

            return res.status(500).json({
              success: false,
              message: "Unable to save study material."
            });
          }

          res.status(201).json({
            success: true,
            message: "PDF uploaded and processed successfully!",
            materialId: result.insertId,
            fileName: req.file.originalname,
            extractedCharacters: extractedText.length
          });

        }
      );

    } catch (error) {

      console.error("PDF processing error:", error);

      try {
        await fs.promises.unlink(filePath);
      } catch (cleanupError) {
        console.error("File cleanup error:", cleanupError);
      }

      return res.status(500).json({
        success: false,
        message: "Unable to process the PDF."
      });

    } finally {

      if (parser) {
        await parser.destroy().catch(console.error);
      }

    }

  }
);


// =====================================
// GET ALL USER STUDY MATERIALS
// GET /api/study-materials
// =====================================

router.get("/", verifyToken, (req, res) => {

  const sql = `
    SELECT
      id,
      file_name,
      created_at,
      CHAR_LENGTH(extracted_text) AS extracted_characters
    FROM study_materials
    WHERE user_id = ?
    ORDER BY created_at DESC
  `;

  db.query(sql, [req.user.userId], (err, results) => {

    if (err) {
      console.error(err);

      return res.status(500).json({
        success: false,
        message: "Unable to fetch study materials."
      });
    }

    res.json({
      success: true,
      materials: results
    });

  });

});


// =====================================
// GET EXTRACTED TEXT
// GET /api/study-materials/:id
// =====================================

router.get("/:id", verifyToken, (req, res) => {

  const sql = `
    SELECT id, file_name, extracted_text, created_at
    FROM study_materials
    WHERE id = ? AND user_id = ?
  `;

  db.query(
    sql,
    [req.params.id, req.user.userId],
    (err, results) => {

      if (err) {
        console.error(err);

        return res.status(500).json({
          success: false,
          message: "Unable to fetch study material."
        });
      }

      if (results.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Study material not found."
        });
      }

      res.json({
        success: true,
        material: results[0]
      });

    }
  );

});


// =====================================
// DELETE STUDY MATERIAL
// DELETE /api/study-materials/:id
// =====================================

router.delete("/:id", verifyToken, (req, res) => {

  const sql = `
    SELECT file_path
    FROM study_materials
    WHERE id = ? AND user_id = ?
  `;

  db.query(
    sql,
    [req.params.id, req.user.userId],
    (err, results) => {

      if (err) {
        console.error(err);

        return res.status(500).json({
          success: false,
          message: "Unable to find study material."
        });
      }

      if (results.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Study material not found."
        });
      }

      const absolutePath = path.join(
        __dirname,
        "..",
        results[0].file_path
      );

      db.query(
        "DELETE FROM study_materials WHERE id = ? AND user_id = ?",
        [req.params.id, req.user.userId],
        async (deleteError) => {

          if (deleteError) {
            console.error(deleteError);

            return res.status(500).json({
              success: false,
              message: "Unable to delete study material."
            });
          }

          try {
            await fs.promises.unlink(absolutePath);
          } catch (fileError) {
            if (fileError.code !== "ENOENT") {
              console.error("File deletion error:", fileError);
            }
          }

          res.json({
            success: true,
            message: "Study material deleted successfully!"
          });

        }
      );

    }
  );

});

module.exports = router;