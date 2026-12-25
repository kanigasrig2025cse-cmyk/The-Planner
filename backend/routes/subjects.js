const express = require("express");
const router = express.Router();
const db = require("../config/db");
const jwt = require("jsonwebtoken");

// JWT Authentication
const verifyToken = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            success: false,
            message: "Access denied. No token provided."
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

// CREATE SUBJECT
router.post("/", verifyToken, (req, res) => {
    const { subject_name, description } = req.body;

    if (!subject_name || !subject_name.trim()) {
        return res.status(400).json({
            success: false,
            message: "Subject name is required."
        });
    }

    const sql = `
        INSERT INTO subjects (user_id, subject_name, description)
        VALUES (?, ?, ?)
    `;

    db.query(
        sql,
        [
            req.user.userId,
            subject_name.trim(),
            description || null
        ],
        (err, result) => {
            if (err) {
                if (err.code === "ER_DUP_ENTRY") {
                    return res.status(409).json({
                        success: false,
                        message: "This subject already exists."
                    });
                }

                console.error(err);

                return res.status(500).json({
                    success: false,
                    message: "Failed to create subject."
                });
            }

            res.status(201).json({
                success: true,
                message: "Subject created successfully!",
                id: result.insertId
            });
        }
    );
});

// READ SUBJECTS
router.get("/", verifyToken, (req, res) => {
    const sql = `
        SELECT * FROM subjects
        WHERE user_id = ?
        ORDER BY created_at DESC
    `;

    db.query(sql, [req.user.userId], (err, results) => {
        if (err) {
            console.error(err);

            return res.status(500).json({
                success: false,
                message: "Failed to fetch subjects."
            });
        }

        res.json({
            success: true,
            subjects: results
        });
    });
});

// UPDATE SUBJECT
router.put("/:id", verifyToken, (req, res) => {
    const { subject_name, description } = req.body;

    if (!subject_name || !subject_name.trim()) {
        return res.status(400).json({
            success: false,
            message: "Subject name is required."
        });
    }

    const sql = `
        UPDATE subjects
        SET subject_name = ?, description = ?
        WHERE id = ? AND user_id = ?
    `;

    db.query(
        sql,
        [
            subject_name.trim(),
            description || null,
            req.params.id,
            req.user.userId
        ],
        (err, result) => {
            if (err) {
                if (err.code === "ER_DUP_ENTRY") {
                    return res.status(409).json({
                        success: false,
                        message: "This subject already exists."
                    });
                }

                console.error(err);

                return res.status(500).json({
                    success: false,
                    message: "Failed to update subject."
                });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Subject not found."
                });
            }

            res.json({
                success: true,
                message: "Subject updated successfully!"
            });
        }
    );
});

// DELETE SUBJECT
router.delete("/:id", verifyToken, (req, res) => {
    const sql = `
        DELETE FROM subjects
        WHERE id = ? AND user_id = ?
    `;

    db.query(
        sql,
        [req.params.id, req.user.userId],
        (err, result) => {
            if (err) {
                console.error(err);

                return res.status(500).json({
                    success: false,
                    message: "Failed to delete subject."
                });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Subject not found."
                });
            }

            res.json({
                success: true,
                message: "Subject deleted successfully!"
            });
        }
    );
});

module.exports = router;