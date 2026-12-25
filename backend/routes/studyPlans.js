const express = require("express");
const router = express.Router();
const db = require("../config/db");
const jwt = require("jsonwebtoken");

// JWT Authentication
function verifyToken(req, res, next) {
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
}

// Convert time into minutes
function timeToMinutes(time) {
    const [hours, minutes] = time.split(":").map(Number);
    return hours * 60 + minutes;
}

// Convert minutes into time
function minutesToTime(minutes) {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;

    return (
        String(hours).padStart(2, "0") +
        ":" +
        String(mins).padStart(2, "0")
    );
}

// GENERATE STUDY PLAN
router.post("/generate", verifyToken, (req, res) => {

    const {
        subjectIds,
        startDate,
        examDate,
        dailyHours,
        sessionMinutes = 45,
        breakMinutes = 10,
        startTime = "16:00"
    } = req.body;

    // Validate subjects
    if (
        !Array.isArray(subjectIds) ||
        subjectIds.length === 0 ||
        subjectIds.some(id =>
            !Number.isInteger(Number(id)) || Number(id) < 1
        )
    ) {
        return res.status(400).json({
            success: false,
            message: "Please select at least one valid subject."
        });
    }

    // Validate dates
    if (!startDate || !examDate) {
        return res.status(400).json({
            success: false,
            message: "Start date and exam date are required."
        });
    }

    const start = new Date(startDate + "T00:00:00Z");
    const exam = new Date(examDate + "T00:00:00Z");

    if (
        Number.isNaN(start.getTime()) ||
        Number.isNaN(exam.getTime()) ||
        start.toISOString().slice(0, 10) !== startDate ||
        exam.toISOString().slice(0, 10) !== examDate ||
        exam < start
    ) {
        return res.status(400).json({
            success: false,
            message: "Please enter valid dates."
        });
    }

    const dayCount =
        Math.round((exam - start) / 86400000) + 1;

    if (dayCount > 90) {
        return res.status(400).json({
            success: false,
            message: "Study period cannot exceed 90 days."
        });
    }

    // Validate study hours
    const hours = Number(dailyHours);
    const sessionLength = Number(sessionMinutes);
    const breakLength = Number(breakMinutes);

    if (!Number.isFinite(hours) || hours < 1 || hours > 12) {
        return res.status(400).json({
            success: false,
            message: "Daily study hours must be between 1 and 12."
        });
    }

    if (
        !Number.isInteger(sessionLength) ||
        sessionLength < 15 ||
        sessionLength > 180
    ) {
        return res.status(400).json({
            success: false,
            message: "Session duration must be between 15 and 180 minutes."
        });
    }

    if (
        !Number.isInteger(breakLength) ||
        breakLength < 0 ||
        breakLength > 30
    ) {
        return res.status(400).json({
            success: false,
            message: "Break duration must be between 0 and 30 minutes."
        });
    }

    if (
        typeof startTime !== "string" ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime)
    ) {
        return res.status(400).json({
            success: false,
            message: "Please enter a valid starting time."
        });
    }

    // Remove duplicate subject IDs
    const uniqueSubjectIds = [...new Set(subjectIds.map(Number))];

    const placeholders = uniqueSubjectIds.map(() => "?").join(",");

    // Verify subjects belong to logged-in user
    const subjectSql = `
        SELECT id, subject_name
        FROM subjects
        WHERE user_id = ?
        AND id IN (${placeholders})
    `;

    db.query(
        subjectSql,
        [req.user.userId, ...uniqueSubjectIds],
        (err, subjects) => {

            if (err) {
                console.error("SUBJECT ERROR:", err);

                return res.status(500).json({
                    success: false,
                    message: "Unable to retrieve subjects."
                });
            }

            if (subjects.length !== uniqueSubjectIds.length) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid subject selection."
                });
            }

            const subjectNames = subjects.map(
                subject => subject.subject_name
            );

            const generatedSessions = [];

            const dailyLimit = hours * 60;
            const startMinutes = timeToMinutes(startTime);

            let subjectIndex = 0;

            // Generate sessions for each day
            for (let day = 0; day < dayCount; day++) {

                const currentDate = new Date(start);

                currentDate.setUTCDate(
                    currentDate.getUTCDate() + day
                );

                const studyDate = currentDate
                    .toISOString()
                    .slice(0, 10);

                let currentMinutes = startMinutes;

                while (
                    currentMinutes + sessionLength <=
                    startMinutes + dailyLimit
                ) {

                    const subject = subjectNames[
                        subjectIndex % subjectNames.length
                    ];

                    const endMinutes =
                        currentMinutes + sessionLength;

                    generatedSessions.push([
                        req.user.userId,
                        subject,
                        "Review and practice " + subject,
                        studyDate,
                        minutesToTime(currentMinutes),
                        minutesToTime(endMinutes)
                    ]);

                    subjectIndex++;

                    currentMinutes =
                        endMinutes + breakLength;
                }
            }

            if (generatedSessions.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: "No study sessions could be generated."
                });
            }

            // Save generated sessions
            const insertSql = `
                INSERT INTO study_sessions
                (
                    user_id,
                    subject,
                    topic,
                    study_date,
                    start_time,
                    end_time
                )
                VALUES ?
            `;

            db.query(
                insertSql,
                [generatedSessions],
                (insertErr, result) => {

                    if (insertErr) {
                        console.error("SAVE PLAN ERROR:", insertErr);

                        return res.status(500).json({
                            success: false,
                            message: "Unable to save study plan."
                        });
                    }

                    return res.status(201).json({
                        success: true,
                        message: "Study plan generated successfully!",
                        totalSessions: result.affectedRows,
                        studyDays: dayCount,
                        sessions: generatedSessions.map(session => ({
                            subject: session[1],
                            topic: session[2],
                            study_date: session[3],
                            start_time: session[4],
                            end_time: session[5]
                        }))
                    });
                }
            );
        }
    );
});

module.exports = router;