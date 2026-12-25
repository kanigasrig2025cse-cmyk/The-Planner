const express = require("express");
const jwt = require("jsonwebtoken");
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
// CREATE DAILY GOAL
// POST /api/daily-goals
// =====================================

router.post("/", verifyToken, (req, res) => {

  const {
    goal_date,
    target_minutes,
    description
  } = req.body;

  if (!goal_date || !/^\d{4}-\d{2}-\d{2}$/.test(goal_date)) {
    return res.status(400).json({
      success: false,
      message: "Valid goal date is required (YYYY-MM-DD)."
    });
  }

  const date = new Date(`${goal_date}T00:00:00Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== goal_date
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid goal date."
    });
  }

  if (
    !Number.isInteger(target_minutes) ||
    target_minutes < 1 ||
    target_minutes > 1440
  ) {
    return res.status(400).json({
      success: false,
      message: "Target minutes must be between 1 and 1440."
    });
  }

  const sql = `
    INSERT INTO daily_goals
    (user_id, goal_date, target_minutes, description)
    VALUES (?, ?, ?, ?)
  `;

  db.query(
    sql,
    [
      req.user.userId,
      goal_date,
      target_minutes,
      description || ""
    ],
    (err, result) => {

      if (err) {
        if (err.code === "ER_DUP_ENTRY") {
          return res.status(409).json({
            success: false,
            message: "A goal already exists for this date."
          });
        }

        console.error(err);

        return res.status(500).json({
          success: false,
          message: "Unable to create daily goal."
        });
      }

      res.status(201).json({
        success: true,
        message: "Daily goal created successfully!",
        goalId: result.insertId
      });

    }
  );

});


// =====================================
// GET ALL DAILY GOALS
// GET /api/daily-goals
// =====================================

router.get("/", verifyToken, (req, res) => {

  const sql = `
    SELECT *
    FROM daily_goals
    WHERE user_id = ?
    ORDER BY goal_date DESC
  `;

  db.query(sql, [req.user.userId], (err, results) => {

    if (err) {
      console.error(err);

      return res.status(500).json({
        success: false,
        message: "Unable to fetch daily goals."
      });
    }

    res.status(200).json({
      success: true,
      goals: results
    });

  });

});


// =====================================
// UPDATE DAILY GOAL
// PUT /api/daily-goals/:id
// =====================================

router.put("/:id", verifyToken, (req, res) => {

  const { id } = req.params;

  const {
    target_minutes,
    completed_minutes,
    description
  } = req.body;

  if (
    !Number.isInteger(target_minutes) ||
    target_minutes < 1 ||
    target_minutes > 1440
  ) {
    return res.status(400).json({
      success: false,
      message: "Target minutes must be between 1 and 1440."
    });
  }

  if (
    !Number.isInteger(completed_minutes) ||
    completed_minutes < 0 ||
    completed_minutes > 1440
  ) {
    return res.status(400).json({
      success: false,
      message: "Completed minutes must be between 0 and 1440."
    });
  }

  const sql = `
    UPDATE daily_goals
    SET
      target_minutes = ?,
      completed_minutes = ?,
      description = ?
    WHERE id = ? AND user_id = ?
  `;

  db.query(
    sql,
    [
      target_minutes,
      completed_minutes,
      description || "",
      id,
      req.user.userId
    ],
    (err, result) => {

      if (err) {
        console.error(err);

        return res.status(500).json({
          success: false,
          message: "Unable to update daily goal."
        });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({
          success: false,
          message: "Daily goal not found."
        });
      }

      res.json({
        success: true,
        message: "Daily goal updated successfully!"
      });

    }
  );

});


// =====================================
// DELETE DAILY GOAL
// DELETE /api/daily-goals/:id
// =====================================

router.delete("/:id", verifyToken, (req, res) => {

  const { id } = req.params;

  const sql = `
    DELETE FROM daily_goals
    WHERE id = ? AND user_id = ?
  `;

  db.query(
    sql,
    [id, req.user.userId],
    (err, result) => {

      if (err) {
        console.error(err);

        return res.status(500).json({
          success: false,
          message: "Unable to delete daily goal."
        });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({
          success: false,
          message: "Daily goal not found."
        });
      }

      res.json({
        success: true,
        message: "Daily goal deleted successfully!"
      });

    }
  );

});

module.exports = router;