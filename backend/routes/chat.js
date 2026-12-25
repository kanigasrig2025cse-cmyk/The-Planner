const express = require("express");
const jwt = require("jsonwebtoken");
const db = require("../config/db");

const router = express.Router();

// Authentication middleware
function verifyToken(req, res, next) {
  const token = req.headers.authorization?.split(" ")[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Access token required."
    });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({
        success: false,
        message: "Invalid or expired token."
      });
    }

    req.user = decoded;
    next();
  });
}

router.use(verifyToken);

// Helper: create assistant responses
function generateAssistantResponse(message) {
  const text = message.toLowerCase();

  if (text.includes("schedule") || text.includes("timetable")) {
    return "To create an effective study schedule, list your subjects, identify important topics, and divide your available time into focused study sessions. You can also use the Study Plan Generator in ThePlanner to automatically schedule sessions.";
  }

  if (text.includes("exam") || text.includes("preparation")) {
    return "For exam preparation, start by reviewing your syllabus. Divide topics into smaller sections, practise questions regularly, and revise important concepts. Remember to include short breaks in your study routine.";
  }

  if (text.includes("assignment") || text.includes("task")) {
    return "Try dividing your assignments into smaller tasks. Prioritize them by deadline and importance. Use the Tasks section in ThePlanner to organize and track your progress.";
  }

  if (text.includes("time management") || text.includes("manage time")) {
    return "A useful time-management strategy is to plan your day in advance. Choose three important tasks, allocate focused study periods, and take regular breaks. Review your progress at the end of the day.";
  }

  if (text.includes("motivation") || text.includes("focus")) {
    return "Start with one small, achievable study goal. Remove distractions, study in focused intervals, and celebrate your progress. Consistency is more important than trying to finish everything at once.";
  }

  if (text.includes("hello") || text.includes("hi")) {
    return "Hello! Welcome to ThePlanner. I can help you with study schedules, exam preparation, assignments, and time management. What would you like help with?";
  }

  return "That's a good question! Try breaking the topic into smaller parts, identifying what you already understand, and practising with examples. I can help with study planning, exam preparation, assignments, and time management. Please share a little more detail so I can give you a more relevant suggestion.";
}

// GET: Fetch all conversations
router.get("/conversations", (req, res) => {
  const userId = req.user.userId;

  const sql = `
    SELECT id, title, created_at, updated_at
    FROM chat_conversations
    WHERE user_id = ?
    ORDER BY updated_at DESC
  `;

  db.query(sql, [userId], (err, results) => {
    if (err) {
      console.error("FETCH CONVERSATIONS ERROR:", err);

      return res.status(500).json({
        success: false,
        message: "Unable to fetch conversations."
      });
    }

    res.json({
      success: true,
      conversations: results
    });
  });
});

// POST: Create a conversation
router.post("/conversations", (req, res) => {
  const userId = req.user.userId;

  db.query(
    "INSERT INTO chat_conversations (user_id, title) VALUES (?, ?)",
    [userId, "New Conversation"],
    (err, result) => {
      if (err) {
        console.error("CREATE CONVERSATION ERROR:", err);

        return res.status(500).json({
          success: false,
          message: "Unable to create conversation."
        });
      }

      res.status(201).json({
        success: true,
        conversationId: result.insertId,
        message: "Conversation created successfully."
      });
    }
  );
});

// GET: Fetch messages from a conversation
router.get("/conversations/:id/messages", (req, res) => {
  const userId = req.user.userId;
  const conversationId = req.params.id;

  const sql = `
    SELECT id, role, message, created_at
    FROM chat_messages
    WHERE conversation_id = ?
    AND conversation_id IN (
      SELECT id FROM chat_conversations WHERE user_id = ?
    )
    ORDER BY created_at ASC, id ASC
  `;

  db.query(sql, [conversationId, userId], (err, results) => {
    if (err) {
      console.error("FETCH MESSAGES ERROR:", err);

      return res.status(500).json({
        success: false,
        message: "Unable to fetch messages."
      });
    }

    res.json({
      success: true,
      messages: results
    });
  });
});

// POST: Send a message
router.post("/conversations/:id/messages", (req, res) => {
  const userId = req.user.userId;
  const conversationId = req.params.id;
  const message = req.body.message?.trim();

  if (!message) {
    return res.status(400).json({
      success: false,
      message: "Message cannot be empty."
    });
  }

  if (message.length > 4000) {
    return res.status(400).json({
      success: false,
      message: "Message is too long."
    });
  }

  const ownershipSql = `
    SELECT id, title
    FROM chat_conversations
    WHERE id = ? AND user_id = ?
  `;

  db.query(
    ownershipSql,
    [conversationId, userId],
    (err, conversations) => {
      if (err) {
        return res.status(500).json({
          success: false,
          message: "Database error."
        });
      }

      if (conversations.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Conversation not found."
        });
      }

      const conversation = conversations[0];
      const assistantReply = generateAssistantResponse(message);

      db.query(
        `INSERT INTO chat_messages
         (conversation_id, role, message)
         VALUES (?, 'user', ?), (?, 'assistant', ?)`,
        [conversationId, message, conversationId, assistantReply],
        (insertErr) => {
          if (insertErr) {
            console.error("SAVE MESSAGE ERROR:", insertErr);

            return res.status(500).json({
              success: false,
              message: "Unable to save messages."
            });
          }

          const title = conversation.title === "New Conversation"
            ? message.slice(0, 60)
            : conversation.title;

          db.query(
            `UPDATE chat_conversations
             SET title = ?, updated_at = CURRENT_TIMESTAMP
             WHERE id = ? AND user_id = ?`,
            [title, conversationId, userId],
            (updateErr) => {
              if (updateErr) {
                console.error("UPDATE CONVERSATION ERROR:", updateErr);
              }

              res.json({
                success: true,
                reply: assistantReply
              });
            }
          );
        }
      );
    }
  );
});

// DELETE: Delete a conversation
router.delete("/conversations/:id", (req, res) => {
  const userId = req.user.userId;
  const conversationId = req.params.id;

  db.query(
    "DELETE FROM chat_conversations WHERE id = ? AND user_id = ?",
    [conversationId, userId],
    (err, result) => {
      if (err) {
        console.error("DELETE CONVERSATION ERROR:", err);

        return res.status(500).json({
          success: false,
          message: "Unable to delete conversation."
        });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({
          success: false,
          message: "Conversation not found."
        });
      }

      res.json({
        success: true,
        message: "Conversation deleted successfully."
      });
    }
  );
});

module.exports = router;