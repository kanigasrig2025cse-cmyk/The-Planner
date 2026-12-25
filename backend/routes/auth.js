const express = require("express");
const bcrypt = require("bcrypt");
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
// USER REGISTRATION
// =====================================

router.post("/register", async (req, res) => {
  try {
    const { fullName, email, password } = req.body;

    if (!fullName || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "All fields are required."
      });
    }

    if (fullName.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid full name."
      });
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address."
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters."
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    db.query(
      "SELECT id FROM users WHERE email = ?",
      [normalizedEmail],
      async (err, results) => {
        if (err) {
          console.error(err);

          return res.status(500).json({
            success: false,
            message: "Database error."
          });
        }

        if (results.length > 0) {
          return res.status(409).json({
            success: false,
            message: "Email already registered."
          });
        }

        try {
          const passwordHash = await bcrypt.hash(password, 10);

          db.query(
            "INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)",
            [fullName.trim(), normalizedEmail, passwordHash],
            (insertError, result) => {
              if (insertError) {
                console.error(insertError);

                return res.status(500).json({
                  success: false,
                  message: "Registration failed."
                });
              }

              res.status(201).json({
                success: true,
                message: "Account created successfully!",
                userId: result.insertId
              });
            }
          );
        } catch (error) {
          console.error(error);

          return res.status(500).json({
            success: false,
            message: "Password processing failed."
          });
        }
      }
    );

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Internal server error."
    });
  }
});


// =====================================
// USER LOGIN
// =====================================

router.post("/login", (req, res) => {

  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: "Email and password are required."
    });
  }

  if (!process.env.JWT_SECRET) {
    console.error("JWT_SECRET is missing from .env");

    return res.status(500).json({
      success: false,
      message: "Server authentication is not configured."
    });
  }

  const normalizedEmail = email.trim().toLowerCase();

  db.query(
    "SELECT id, full_name, email, password_hash FROM users WHERE email = ?",
    [normalizedEmail],
    async (err, results) => {

      if (err) {
        console.error(err);

        return res.status(500).json({
          success: false,
          message: "Database error."
        });
      }

      if (results.length === 0) {
        return res.status(401).json({
          success: false,
          message: "Invalid email or password."
        });
      }

      const user = results[0];

      try {
        const isPasswordValid = await bcrypt.compare(
          password,
          user.password_hash
        );

        if (!isPasswordValid) {
          return res.status(401).json({
            success: false,
            message: "Invalid email or password."
          });
        }

        const token = jwt.sign(
          {
            userId: user.id,
            email: user.email
          },
          process.env.JWT_SECRET,
          {
            expiresIn: "1h"
          }
        );

        return res.status(200).json({
          success: true,
          message: "Login successful!",
          token: token,
          user: {
            id: user.id,
            fullName: user.full_name,
            email: user.email
          }
        });

      } catch (error) {
        console.error(error);

        return res.status(500).json({
          success: false,
          message: "Login failed. Please try again."
        });
      }
    }
  );
});


// =====================================
// GET USER PROFILE
// GET /api/auth/profile
// =====================================

router.get("/profile", verifyToken, (req, res) => {

  const sql = `
    SELECT id, full_name, email, created_at
    FROM users
    WHERE id = ?
  `;

  db.query(sql, [req.user.userId], (err, results) => {

    if (err) {
      console.error(err);

      return res.status(500).json({
        success: false,
        message: "Unable to fetch profile."
      });
    }

    if (results.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found."
      });
    }

    const user = results[0];

    return res.status(200).json({
      success: true,
      user: {
        id: user.id,
        fullName: user.full_name,
        email: user.email,
        createdAt: user.created_at
      }
    });

  });
});


// =====================================
// UPDATE USER PROFILE
// PUT /api/auth/profile
// =====================================

router.put("/profile", verifyToken, (req, res) => {

  const { fullName } = req.body;

  if (!fullName || typeof fullName !== "string" || !fullName.trim()) {
    return res.status(400).json({
      success: false,
      message: "Full name is required."
    });
  }

  if (fullName.trim().length < 2) {
    return res.status(400).json({
      success: false,
      message: "Name must contain at least 2 characters."
    });
  }

  const sql = `
    UPDATE users
    SET full_name = ?
    WHERE id = ?
  `;

  db.query(
    sql,
    [fullName.trim(), req.user.userId],
    (err, result) => {

      if (err) {
        console.error(err);

        return res.status(500).json({
          success: false,
          message: "Unable to update profile."
        });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({
          success: false,
          message: "User not found."
        });
      }

      return res.status(200).json({
        success: true,
        message: "Profile updated successfully!",
        fullName: fullName.trim()
      });

    }
  );

});


module.exports = router;