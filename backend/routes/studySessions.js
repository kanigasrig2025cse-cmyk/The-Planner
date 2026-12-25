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

// CREATE Study Session
router.post("/", verifyToken, (req, res) => {
    const {
        subject,
        topic,
        study_date,
        start_time,
        end_time
    } = req.body;

    if (!subject || !topic || !study_date) {
        return res.status(400).json({
            success: false,
            message: "Subject, topic and study date are required."
        });
    }

    const sql = `
        INSERT INTO study_sessions
        (user_id, subject, topic, study_date, start_time, end_time)
        VALUES (?, ?, ?, ?, ?, ?)
    `;

    db.query(
        sql,
        [
            req.user.userId,
            subject,
            topic,
            study_date,
            start_time || null,
            end_time || null
        ],
        (err, result) => {
            if (err) {
                console.error(err);
                return res.status(500).json({
                    success: false,
                    message: "Failed to create study session."
                });
            }

            res.status(201).json({
                success: true,
                message: "Study session created successfully!",
                id: result.insertId
            });
        }
    );
});

// READ Study Sessions
router.get("/", verifyToken, (req, res) => {
    const sql = `
        SELECT * FROM study_sessions
        WHERE user_id = ?
        ORDER BY study_date, start_time
    `;

    db.query(sql, [req.user.userId], (err, results) => {
        if (err) {
            return res.status(500).json({
                success: false,
                message: "Failed to fetch study sessions."
            });
        }

        res.json({
            success: true,
            sessions: results
        });
    });
});

// UPDATE Study Session
router.put("/:id", verifyToken, (req, res) => {
    const {
        subject,
        topic,
        study_date,
        start_time,
        end_time,
        completed
    } = req.body;

    const sql = `
        UPDATE study_sessions
        SET subject = ?,
            topic = ?,
            study_date = ?,
            start_time = ?,
            end_time = ?,
            completed = ?
        WHERE id = ? AND user_id = ?
    `;

    db.query(
        sql,
        [
            subject,
            topic,
            study_date,
            start_time || null,
            end_time || null,
            completed ? 1 : 0,
            req.params.id,
            req.user.userId
        ],
        (err, result) => {
            if (err) {
                return res.status(500).json({
                    success: false,
                    message: "Failed to update study session."
                });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Study session not found."
                });
            }

            res.json({
                success: true,
                message: "Study session updated successfully!"
            });
        }
    );
});

// DELETE Study Session
router.delete("/:id", verifyToken, (req, res) => {
    const sql = `
        DELETE FROM study_sessions
        WHERE id = ? AND user_id = ?
    `;

    db.query(
        sql,
        [req.params.id, req.user.userId],
        (err, result) => {
            if (err) {
                return res.status(500).json({
                    success: false,
                    message: "Failed to delete study session."
                });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Study session not found."
                });
            }

            res.json({
                success: true,
                message: "Study session deleted successfully!"
            });
        }
    );
});

module.exports = router;