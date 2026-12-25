import { useEffect, useState } from "react";

import {
  Brain,
  FileText,
  Play,
  CheckCircle,
  RotateCcw,
  Trophy,
  Loader2,
  CircleCheck,
  CircleX,
  Target,
  BookOpen
} from "lucide-react";

import API from "../services/api";
import "./QuizGenerator.css";

function QuizGenerator() {
  const [materials, setMaterials] = useState([]);
  const [selectedMaterial, setSelectedMaterial] = useState("");
  const [numberOfQuestions, setNumberOfQuestions] = useState(5);
  const [difficulty, setDifficulty] = useState("medium");

  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [score, setScore] = useState(null);

  const [loadingMaterials, setLoadingMaterials] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [savingAttempt, setSavingAttempt] = useState(false);

  const [error, setError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");

  // =====================================
  // FETCH STUDY MATERIALS
  // =====================================

  const fetchMaterials = async () => {
    try {
      setLoadingMaterials(true);
      setError("");

      const response = await API.get("/api/study-materials");

      const data = response.data?.materials;

      setMaterials(
        Array.isArray(data) ? data : []
      );

    } catch (err) {
      console.error("Material Loading Error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to load study materials."
      );

    } finally {
      setLoadingMaterials(false);
    }
  };

  useEffect(() => {
    fetchMaterials();
  }, []);

  // =====================================
  // GENERATE QUIZ
  // =====================================

  const handleGenerateQuiz = async () => {
    if (generating) {
      return;
    }

    if (!selectedMaterial) {
      setError("Please select a study material.");
      return;
    }

    if (!materials.some(
      (material) => String(material.id) === String(selectedMaterial)
    )) {
      setError("Please select a valid study material.");
      return;
    }

    try {
      setGenerating(true);
      setError("");
      setSaveMessage("");

      setQuestions([]);
      setAnswers({});
      setScore(null);

      const response = await API.post(
        "/api/quizzes/generate",
        {
          materialId: Number(selectedMaterial),
          numberOfQuestions: Number(numberOfQuestions),
          difficulty
        }
      );

      const generatedQuestions = response.data?.questions;

      if (
        !Array.isArray(generatedQuestions) ||
        generatedQuestions.length === 0
      ) {
        setError(
          "No questions were generated. Please try another PDF."
        );
        return;
      }

      const validQuestions = generatedQuestions.every(
        (question) =>
          typeof question.question === "string" &&
          Array.isArray(question.options) &&
          question.options.length >= 2 &&
          Number.isInteger(Number(question.correctAnswer)) &&
          Number(question.correctAnswer) >= 0 &&
          Number(question.correctAnswer) < question.options.length
      );

      if (!validQuestions) {
        setError(
          "The generated quiz contains invalid questions. Please try again."
        );
        return;
      }

      setQuestions(generatedQuestions);

    } catch (err) {
      console.error("Quiz Generation Error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to generate quiz. Please try again."
      );

    } finally {
      setGenerating(false);
    }
  };

  // =====================================
  // SELECT ANSWER
  // =====================================

  const handleAnswer = (questionIndex, optionIndex) => {
    if (score !== null || savingAttempt) {
      return;
    }

    setAnswers((previous) => ({
      ...previous,
      [questionIndex]: optionIndex
    }));

    setError("");
  };

  // =====================================
  // QUIZ PROGRESS
  // =====================================

  const answeredCount = Object.keys(answers).length;

  const progressPercentage =
    questions.length > 0
      ? Math.round(
          (answeredCount / questions.length) * 100
        )
      : 0;

  const correctCount = score !== null ? score : 0;

  const incorrectCount =
    score !== null
      ? questions.length - score
      : 0;

  const percentage =
    questions.length > 0 && score !== null
      ? Math.round(
          (score / questions.length) * 100
        )
      : 0;

  // =====================================
  // SUBMIT QUIZ
  // =====================================

  const handleSubmitQuiz = async () => {
    if (
      score !== null ||
      savingAttempt ||
      questions.length === 0
    ) {
      return;
    }

    if (answeredCount !== questions.length) {
      setError(
        `Please answer all questions. ${
          questions.length - answeredCount
        } question(s) remaining.`
      );

      return;
    }

    let correctAnswers = 0;

    questions.forEach((question, index) => {
      if (
        Number(answers[index]) ===
        Number(question.correctAnswer)
      ) {
        correctAnswers++;
      }
    });

    // Show the result immediately.
    setScore(correctAnswers);
    setError("");
    setSaveMessage("");
    setSavingAttempt(true);

    try {
      const response = await API.post(
        "/api/quizzes/save-attempt",
        {
          materialId: Number(selectedMaterial),
          totalQuestions: questions.length,
          correctAnswers
        }
      );

      setSaveMessage(
        response.data?.message ||
        "Quiz result saved successfully!"
      );

    } catch (err) {
      console.error("Quiz Saving Error:", err);

      setSaveMessage(
        err.response?.data?.message ||
        "Quiz completed, but we couldn't save your result."
      );

    } finally {
      setSavingAttempt(false);
    }
  };

  // =====================================
  // RESTART QUIZ
  // =====================================

  const handleRestart = () => {
    if (savingAttempt || generating) {
      return;
    }

    setQuestions([]);
    setAnswers({});
    setScore(null);

    setError("");
    setSaveMessage("");
  };

  // =====================================
  // PERFORMANCE FEEDBACK
  // =====================================

  const getPerformanceMessage = () => {
    if (percentage >= 90) {
      return "Outstanding performance! You have demonstrated excellent understanding.";
    }

    if (percentage >= 75) {
      return "Great work! You have a strong understanding of this material.";
    }

    if (percentage >= 50) {
      return "Good effort! Review a few topics to strengthen your understanding.";
    }

    return "Keep practising! Review your study material and try another quiz.";
  };

  // =====================================
  // RENDER
  // =====================================

  return (
    <div className="quiz-generator-page">

      {/* INTRODUCTION */}

      <div className="quiz-intro">

        <div className="quiz-intro-icon">
          <Brain size={30} />
        </div>

        <div>
          <h2>AI Quiz Generator</h2>

          <p>
            Turn your study materials into practice quizzes
            and track your learning progress.
          </p>
        </div>

      </div>

      {/* QUIZ SETUP */}

      {questions.length === 0 && (

        <section className="quiz-setup-card">

          <div className="quiz-setup-heading">

            <span className="quiz-setup-icon">
              <FileText size={22} />
            </span>

            <div>
              <h3>Create Your Quiz</h3>

              <p className="quiz-description">
                Choose your study material and configure your quiz.
              </p>
            </div>

          </div>

          {/* STUDY MATERIAL */}

          <label htmlFor="quiz-material">
            Select Study Material
          </label>

          {loadingMaterials ? (

            <div className="quiz-loading">
              <Loader2
                className="quiz-spinner"
                size={20}
              />
              Loading your study materials...
            </div>

          ) : (

            <select
              id="quiz-material"
              value={selectedMaterial}
              onChange={(e) => setSelectedMaterial(e.target.value)}
              disabled={generating}
            >

              <option value="">
                Choose an uploaded PDF
              </option>

              {materials.map((material) => (

                <option
                  key={material.id}
                  value={material.id}
                >
                  {material.file_name}
                </option>

              ))}

            </select>

          )}

          {!loadingMaterials && materials.length === 0 && (

            <p className="quiz-hint">
              No PDFs found. Upload a PDF in Study Materials first.
            </p>

          )}

          {/* DIFFICULTY */}

          <label htmlFor="quiz-difficulty">
            Select Difficulty
          </label>

          <select
            id="quiz-difficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            disabled={generating}
          >

            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>

          </select>

          {/* NUMBER OF QUESTIONS */}

          <label htmlFor="quiz-question-count">
            Number of Questions
          </label>

          <select
            id="quiz-question-count"
            value={numberOfQuestions}
            onChange={(e) =>
              setNumberOfQuestions(Number(e.target.value))
            }
            disabled={generating}
          >

            <option value={5}>5 Questions</option>
            <option value={10}>10 Questions</option>

          </select>

          {/* ERROR */}

          {error && (
            <div
              className="quiz-error"
              role="alert"
            >
              {error}
            </div>
          )}

          {/* GENERATE BUTTON */}

          <button
            className="generate-quiz-button"
            onClick={handleGenerateQuiz}
            disabled={
              generating ||
              loadingMaterials ||
              materials.length === 0
            }
          >

            {generating ? (

              <>
                <Loader2
                  size={19}
                  className="quiz-spinner"
                />
                Generating Quiz...
              </>

            ) : (

              <>
                <Play size={19} />
                Generate Quiz
              </>

            )}

          </button>

        </section>

      )}

      {/* ACTIVE QUIZ */}

      {questions.length > 0 && (

        <section className="quiz-questions-section">

          <div className="quiz-progress-header">

            <div>
              <h3>Your Quiz</h3>
              <p>{questions.length} Questions</p>
            </div>

            <span>
              {answeredCount}/{questions.length} Answered
            </span>

          </div>

          {/* PROGRESS BAR */}

          <div className="quiz-progress-card">

            <div className="quiz-progress-details">
              <span>Quiz Completion</span>
              <strong>{progressPercentage}%</strong>
            </div>

            <div
              className="quiz-progress-track"
              role="progressbar"
              aria-label="Quiz completion"
              aria-valuenow={progressPercentage}
              aria-valuemin={0}
              aria-valuemax={100}
            >

              <div
                className="quiz-progress-fill"
                style={{
                  width: `${progressPercentage}%`
                }}
              />

            </div>

            <p>
              {score !== null
                ? "Quiz submitted successfully."
                : `${questions.length - answeredCount} questions remaining`}
            </p>

          </div>

          {/* QUESTIONS */}

          {questions.map((question, index) => (

            <div
              className="quiz-question-card"
              key={index}
            >

              <div className="question-card-top">

                <h4>Question {index + 1}</h4>

                <span
                  className={
                    answers[index] !== undefined
                      ? "question-status answered"
                      : "question-status"
                  }
                >
                  {answers[index] !== undefined
                    ? "Answered"
                    : "Not answered"}
                </span>

              </div>

              <p className="quiz-question-text">
                {question.question}
              </p>

              {/* OPTIONS */}

              <div className="quiz-options">

                {question.options.map((option, optionIndex) => (

                  <button
                    key={optionIndex}
                    className={`quiz-option ${
                      answers[index] === optionIndex
                        ? "selected"
                        : ""
                    } ${
                      score !== null &&
                      optionIndex === Number(question.correctAnswer)
                        ? "correct"
                        : ""
                    } ${
                      score !== null &&
                      answers[index] === optionIndex &&
                      optionIndex !== Number(question.correctAnswer)
                        ? "incorrect"
                        : ""
                    }`}
                    onClick={() =>
                      handleAnswer(index, optionIndex)
                    }
                    disabled={score !== null || savingAttempt}
                  >

                    <span className="option-letter">
                      {String.fromCharCode(65 + optionIndex)}
                    </span>

                    <span>{option}</span>

                  </button>

                ))}

              </div>

              {/* ANSWER REVIEW */}

              {score !== null && (

                <div className="quiz-answer-review">

                  <p className="correct-answer-label">

                    <CheckCircle size={17} />

                    <span>
                      Correct answer:{" "}
                      {question.options[
                        Number(question.correctAnswer)
                      ]}
                    </span>

                  </p>

                  <div className="quiz-explanation">

                    <div className="quiz-explanation-heading">
                      <BookOpen size={18} />
                      <strong>Explanation</strong>
                    </div>

                    <p>
                      {question.explanation ||
                        "Review this information in your uploaded study material to understand the correct answer."}
                    </p>

                  </div>

                </div>

              )}

            </div>

          ))}

          {/* ERROR */}

          {error && (
            <div
              className="quiz-error"
              role="alert"
            >
              {error}
            </div>
          )}

          {/* SUBMIT BUTTON */}

          {score === null && (

            <button
              className="submit-quiz-button"
              onClick={handleSubmitQuiz}
              disabled={savingAttempt}
            >
              <CheckCircle size={19} />
              Submit Answers
            </button>

          )}

          {/* RESULTS */}

          {score !== null && (

            <div className="quiz-result-card">

              <div className="result-icon">
                <Trophy size={35} />
              </div>

              <span className="result-label">
                QUIZ COMPLETED
              </span>

              <h2>Your Performance</h2>

              <div className="quiz-score">
                {percentage}%
              </div>

              <p className="result-message">
                {getPerformanceMessage()}
              </p>

              {/* SAVE STATUS */}

              <p
                role="status"
                aria-live="polite"
                style={{
                  margin: "12px 0",
                  fontSize: "13px",
                  color: savingAttempt ? "#d77c3d" : "#39845b"
                }}
              >

                {savingAttempt
                  ? "Saving your quiz result..."
                  : saveMessage}

              </p>

              {/* RESULT STATISTICS */}

              <div className="quiz-result-stats">

                <div className="quiz-result-stat">
                  <Target size={21} />
                  <strong>{questions.length}</strong>
                  <span>Total Questions</span>
                </div>

                <div className="quiz-result-stat correct-stat">
                  <CircleCheck size={21} />
                  <strong>{correctCount}</strong>
                  <span>Correct Answers</span>
                </div>

                <div className="quiz-result-stat incorrect-stat">
                  <CircleX size={21} />
                  <strong>{incorrectCount}</strong>
                  <span>Incorrect Answers</span>
                </div>

              </div>

              {/* RESTART */}

              <button
                className="restart-quiz-button"
                onClick={handleRestart}
                disabled={savingAttempt}
              >
                <RotateCcw size={18} />
                Create Another Quiz
              </button>

            </div>

          )}

        </section>

      )}

    </div>
  );
}

export default QuizGenerator;