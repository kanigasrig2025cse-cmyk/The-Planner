const express = require("express");
const jwt = require("jsonwebtoken");
const db = require("../config/db");
const { generateQuiz } = require("../services/aiQuizService");

const router = express.Router();

// Authentication middleware
function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Access token required."
    });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({
        success: false,
        message: "Invalid or expired token."
      });
    }

    req.user = user;
    next();
  });
}

// Generate quiz from uploaded PDF
router.post("/generate", authenticateToken, (req, res) => {
  const {
    materialId,
    numberOfQuestions = 5,
    difficulty = "medium"
  } = req.body;

  if (!materialId || !Number.isInteger(Number(materialId)) || Number(materialId) < 1) {
    return res.status(400).json({
      success: false,
      message: "A valid study material ID is required."
    });
  }

  const count = Number(numberOfQuestions);
  const selectedDifficulty = String(difficulty).toLowerCase();

  if (!Number.isInteger(count) || count < 1 || count > 10) {
    return res.status(400).json({
      success: false,
      message: "Choose between 1 and 10 questions."
    });
  }

  if (!["easy", "medium", "hard"].includes(selectedDifficulty)) {
    return res.status(400).json({
      success: false,
      message: "Difficulty must be Easy, Medium or Hard."
    });
  }

  const sql = `
    SELECT extracted_text
    FROM study_materials
    WHERE id = ? AND user_id = ?
  `;

  db.query(sql, [materialId, req.user.userId], async (err, results) => {
    if (err) {
      console.error("QUIZ DATABASE ERROR:", err);

      return res.status(500).json({
        success: false,
        message: "Unable to retrieve study material."
      });
    }

    if (results.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Study material not found."
      });
    }

    try {
      const quiz = await generateQuiz(
        results[0].extracted_text,
        count,
        selectedDifficulty
      );

      return res.json({
        success: true,
        materialId: Number(materialId),
        ...quiz
      });

    } catch (error) {
      console.error("QUIZ GENERATION ERROR:", error);

      return res.status(400).json({
        success: false,
        message: error.message || "Quiz generation failed."
      });
    }
  });
});

// Save completed quiz attempt
router.post("/save-attempt", authenticateToken, (req, res) => {
  const {
    materialId,
    totalQuestions,
    correctAnswers
  } = req.body;

  if (
    !Number.isInteger(Number(materialId)) ||
    Number(materialId) < 1 ||
    !Number.isInteger(totalQuestions) ||
    totalQuestions < 1 ||
    !Number.isInteger(correctAnswers) ||
    correctAnswers < 0 ||
    correctAnswers > totalQuestions
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid quiz result details."
    });
  }

  const scorePercentage = Number(
    ((correctAnswers / totalQuestions) * 100).toFixed(2)
  );

  const checkMaterialSql = `
    SELECT id
    FROM study_materials
    WHERE id = ? AND user_id = ?
  `;

  db.query(
    checkMaterialSql,
    [materialId, req.user.userId],
    (err, materials) => {
      if (err) {
        console.error("MATERIAL CHECK ERROR:", err);

        return res.status(500).json({
          success: false,
          message: "Unable to verify study material."
        });
      }

      if (materials.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Study material not found."
        });
      }

      const insertSql = `
        INSERT INTO quiz_attempts
        (user_id, material_id, total_questions,
         correct_answers, score_percentage)
        VALUES (?, ?, ?, ?, ?)
      `;

      db.query(
        insertSql,
        [
          req.user.userId,
          materialId,
          totalQuestions,
          correctAnswers,
          scorePercentage
        ],
        (insertErr, result) => {
          if (insertErr) {
            console.error("QUIZ SAVE ERROR:", insertErr);

            return res.status(500).json({
              success: false,
              message: "Unable to save quiz attempt."
            });
          }

          return res.status(201).json({
            success: true,
            message: "Quiz attempt saved successfully!",
            attempt: {
              id: result.insertId,
              materialId: Number(materialId),
              totalQuestions,
              correctAnswers,
              scorePercentage
            }
          });
        }
      );
    }
  );
});

module.exports = router;