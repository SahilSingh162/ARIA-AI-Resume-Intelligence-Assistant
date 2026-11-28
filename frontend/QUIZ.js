const generateButton = document.getElementById("Submit");

const questionOutput = document.getElementById("mock_para1");

const answerInput = document.getElementById("mock_para2");

const previousButton = document.getElementById("mock_btn1");

const nextButton = document.getElementById("mock_btn2");

const feedbackOutput = document.getElementById("mock_para3");

const quizStatus = document.getElementById("quiz_status");

const resultAnalysisId = new URLSearchParams(window.location.search).get(
  "analysis_id",
);

let quizId = null;

let questions = [];

let answers = [];

let currentQuestion = 0;

// INITIAL BUTTON STATUS

previousButton.disabled = true;
nextButton.disabled = true;
answerInput.disabled = true;

// UPDATE CURRENT QUESTION

function displayQuestion() {
  questionOutput.textContent =
    "Question " +
    (currentQuestion + 1) +
    " of " +
    questions.length +
    "\n\n" +
    questions[currentQuestion];

  answerInput.value = answers[currentQuestion] || "";

  answerInput.disabled = false;

  previousButton.disabled = currentQuestion === 0;

  nextButton.disabled = false;

  if (currentQuestion === questions.length - 1) {
    nextButton.textContent = "Submit Interview";
  } else {
    nextButton.textContent = "Next Question";
  }
}

// AI REQUEST WITH TIMEOUT

async function quizRequest(endpoint, body) {
  const controller = new AbortController();

  const timeout = setTimeout(function () {
    controller.abort();
  }, 45000);

  try {
    return await apiRequest(endpoint, {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify(body),

      signal: controller.signal,
    });
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error("AI request timed out. Please retry.");
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

// GENERATE INTERVIEW

generateButton.addEventListener("click", async function () {
  generateButton.disabled = true;
  previousButton.disabled = true;
  nextButton.disabled = true;
  answerInput.disabled = true;

  generateButton.textContent = "GENERATING...";

  quizStatus.textContent = "Generating interview questions...";

  quizId = null;
  questions = [];
  answers = [];

  questionOutput.textContent = "";
  answerInput.value = "";
  feedbackOutput.textContent = "";

  try {
    let resumeId;
    let jobDescription;

    // IF USER COMES FROM RESUME RESULT PAGE

    if (resultAnalysisId) {
      console.log("Fetching saved analysis:", resultAnalysisId);

      const savedData = await apiRequest(
        "/analyses/" + encodeURIComponent(resultAnalysisId) + "/quiz-context",
        {
          method: "GET",
        },
      );

      resumeId = savedData.resume_id;

      jobDescription = savedData.job_description_text;

      console.log("Saved analysis retrieved successfully");
    }

    // IF USER COMES FROM HOMEPAGE
    else {
      jobDescription = await getJobDescription();

      resumeId = await getResumeId();
    }

    if (!resumeId) {
      throw new Error("Please upload or paste your resume.");
    }

    console.log("Sending quiz generation request...");

    const data = await quizRequest("/quizzes/start", {
      resume_id: resumeId,
      job_description_text: jobDescription,
    });

    console.log("Questions received successfully");

    quizId = data.quiz_id;

    questions = data.questions;

    answers = new Array(questions.length).fill("");

    currentQuestion = 0;

    displayQuestion();

    quizStatus.textContent = "Interview started.";
  } catch (error) {
    console.error("Quiz generation error:", error);

    quizStatus.textContent = error.message;
  } finally {
    generateButton.disabled = false;

    generateButton.textContent = "GENERATE";
  }
});

// SAVE CURRENT ANSWER

function saveAnswer() {
  answers[currentQuestion] = answerInput.value.trim();
}

// PREVIOUS QUESTION

previousButton.addEventListener("click", function () {
  saveAnswer();

  if (currentQuestion > 0) {
    currentQuestion--;

    displayQuestion();
  }
});

// NEXT QUESTION

nextButton.addEventListener("click", async function () {
  saveAnswer();

  if (currentQuestion < questions.length - 1) {
    currentQuestion++;

    displayQuestion();
  } else {
    await submitInterview();
  }
});

// SUBMIT COMPLETE INTERVIEW

async function submitInterview() {
  if (!quizId) {
    return;
  }

  const unanswered = answers.findIndex(function (answer) {
    return !answer.trim();
  });

  if (unanswered !== -1) {
    currentQuestion = unanswered;

    displayQuestion();

    quizStatus.textContent = "Please answer every question.";

    return;
  }

  previousButton.disabled = true;
  nextButton.disabled = true;
  generateButton.disabled = true;
  answerInput.disabled = true;

  nextButton.textContent = "EVALUATING...";

  quizStatus.textContent = "AI is evaluating your answers...";

  try {
    const result = await quizRequest("/quizzes/" + quizId + "/submit", {
      answers: answers,
    });

    feedbackOutput.textContent =
      "Final Score: " + result.score + "/100" + "\n\n" + result.feedback;

    quizStatus.textContent = "Interview completed.";

    nextButton.textContent = "COMPLETED";
  } catch (error) {
    quizStatus.textContent = error.message;

    displayQuestion();

    nextButton.textContent = "RETRY";
  } finally {
    generateButton.disabled = false;
  }
}

// AUTOMATIC QUIZ GENERATION FROM RESULT PAGE

if (resultAnalysisId) {
  document.getElementById("container6").hidden = true;

  generateButton.click();
}
