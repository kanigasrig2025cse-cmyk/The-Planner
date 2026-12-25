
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
// CREATE TASK
// POST /api/tasks
// =====================================

router.post("/", verifyToken, (req, res) => {

  const {
    title,
    description,
    priority,
    dueDate
  } = req.body;

  if (!title || !title.trim()) {
    return res.status(400).json({
      success: false,
      message: "Task title is required."
    });
  }

  const allowedPriorities = ["Low", "Medium", "High"];

  const taskPriority = priority || "Medium";

  if (!allowedPriorities.includes(taskPriority)) {
    return res.status(400).json({
      success: false,
      message: "Invalid task priority."
    });
  }

  const sql = `
    INSERT INTO tasks
    (user_id, title, description, priority, due_date)
    VALUES (?, ?, ?, ?, ?)
  `;

  db.query(
    sql,
    [
      req.user.userId,
      title.trim(),
      description || "",
      taskPriority,
      dueDate || null
    ],
    (err, result) => {

      if (err) {
        console.error(err);

        return res.status(500).json({
          success: false,
          message: "Unable to create task."
        });
      }

      res.status(201).json({
        success: true,
        message: "Task created successfully!",
        taskId: result.insertId
      });

    }
  );

});


// =====================================
// GET ALL USER TASKS
// GET /api/tasks
// =====================================

router.get("/", verifyToken, (req, res) => {

  const sql = `
    SELECT *
    FROM tasks
    WHERE user_id = ?
    ORDER BY created_at DESC
  `;

  db.query(sql, [req.user.userId], (err, results) => {

    if (err) {
      console.error(err);

      return res.status(500).json({
        success: false,
        message: "Unable to fetch tasks."
      });
    }

    res.status(200).json({
      success: true,
      tasks: results
    });

  });

});


// =====================================
// UPDATE TASK
// PUT /api/tasks/:id
// =====================================

router.put("/:id", verifyToken, (req, res) => {

  const { id } = req.params;

  const {
    title,
    description,
    priority,
    dueDate,
    completed
  } = req.body;

  if (!title || !title.trim()) {
    return res.status(400).json({
      success: false,
      message: "Task title is required."
    });
  }

  const allowedPriorities = ["Low", "Medium", "High"];

  if (!allowedPriorities.includes(priority)) {
    return res.status(400).json({
      success: false,
      message: "Invalid task priority."
    });
  }

  if (typeof completed !== "boolean") {
    return res.status(400).json({
      success: false,
      message: "Invalid completion status."
    });
  }

  const sql = `
    UPDATE tasks
    SET
      title = ?,
      description = ?,
      priority = ?,
      due_date = ?,
      completed = ?
    WHERE id = ? AND user_id = ?
  `;

  db.query(
    sql,
    [
      title.trim(),
      description || "",
      priority,
      dueDate || null,
      completed,
      id,
      req.user.userId
    ],
    (err, result) => {

      if (err) {
        console.error(err);

        return res.status(500).json({
          success: false,
          message: "Unable to update task."
        });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({
          success: false,
          message: "Task not found."
        });
      }

      res.json({
        success: true,
        message: "Task updated successfully!"
      });

    }
  );

});


// =====================================
// DELETE TASK
// DELETE /api/tasks/:id
// =====================================

router.delete("/:id", verifyToken, (req, res) => {

  const { id } = req.params;

  const sql = `
    DELETE FROM tasks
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
          message: "Unable to delete task."
        });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({
          success: false,
          message: "Task not found."
        });
      }

      res.json({
        success: true,
        message: "Task deleted successfully!"
      });

    }
  );

});

module.exports = router;
