// Shuffle answer options
function shuffleArray(array) {
  const shuffled = [...array];

  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));

    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled;
}

// Validate generated quiz questions
function validateQuiz(questions) {
  if (!Array.isArray(questions) || questions.length === 0) {
    throw new Error("Invalid quiz response.");
  }

  return questions.map((question) => {
    if (
      !question.question ||
      !Array.isArray(question.options) ||
      question.options.length !== 4 ||
      !Number.isInteger(question.correctAnswer) ||
      question.correctAnswer < 0 ||
      question.correctAnswer > 3 ||
      !question.explanation
    ) {
      throw new Error("Invalid question format received.");
    }

    return {
      question: question.question,
      options: question.options,
      correctAnswer: question.correctAnswer,
      explanation: question.explanation
    };
  });
}

// Generate mock quiz based on selected difficulty
async function generateMockQuiz(
  extractedText,
  numberOfQuestions,
  difficulty
) {
  if (!extractedText || extractedText.trim().length < 50) {
    throw new Error("Not enough study material to generate a quiz.");
  }

  const sentences = extractedText
    .replace(/\s+/g, " ")
    .split(/[.!?]+/)
    .map(sentence => sentence.trim())
    .filter(sentence => sentence.length > 30);

  const uniqueSentences = [...new Set(sentences)];

  if (uniqueSentences.length < 4) {
    throw new Error("Not enough readable content to generate quiz questions.");
  }

  const selectedSentences = shuffleArray(uniqueSentences)
    .slice(0, Math.min(numberOfQuestions, uniqueSentences.length));

  const questionTemplates = {
    easy: "Which statement correctly identifies information from your study material?",
    medium: "Which statement best describes the concept discussed in your study material?",
    hard: "Which statement is the most accurate interpretation of the information in your study material?"
  };

  const questions = selectedSentences.map(correctAnswer => {
    const incorrectAnswers = shuffleArray(
      uniqueSentences.filter(sentence => sentence !== correctAnswer)
    ).slice(0, 3);

    const options = shuffleArray([
      correctAnswer,
      ...incorrectAnswers
    ]);

    return {
      question: questionTemplates[difficulty],
      options,
      correctAnswer: options.indexOf(correctAnswer),
      explanation: `According to your uploaded study material: ${correctAnswer}`
    };
  });

  return questions;
}

// Main quiz generation service
async function generateQuiz(
  extractedText,
  numberOfQuestions = 5,
  difficulty = "medium"
) {
  const selectedDifficulty = String(difficulty).toLowerCase();

  if (!["easy", "medium", "hard"].includes(selectedDifficulty)) {
    throw new Error("Invalid quiz difficulty.");
  }

  const questions = await generateMockQuiz(
    extractedText,
    numberOfQuestions,
    selectedDifficulty
  );

  const validatedQuestions = validateQuiz(questions);

  return {
    success: true,
    difficulty: selectedDifficulty,
    questions: validatedQuestions
  };
}

module.exports = {
  generateQuiz,
  validateQuiz
};