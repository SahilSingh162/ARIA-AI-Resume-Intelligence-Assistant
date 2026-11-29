const API_URL = "http://127.0.0.1:8000";

// HTML ELEMENTS

const resumeFile1 = document.getElementById("INPUT");
const resumeFile2 = document.getElementById("INPUT_description");

const resumeText1 = document.getElementById("ResumeTXT");
const resumeText2 = document.getElementById("DescriptionTXT");

const jobText = document.getElementById("Comparison_jon_DescriptionTXT");

const compareButton = document.getElementById("comparison_btn");
const statusMessage = document.getElementById("comparison_status");

const enableAI = document.getElementById("enableAI");

const aiComparisonSection = document.getElementById("ai_comparison_section");

const aiComparisonOutput = document.getElementById("ai_comparison_output");
// API REQUEST FUNCTION

async function apiRequest(endpoint, options) {
  console.log("Sending request:", endpoint);
  const response = await fetch(API_URL + endpoint, options);
  console.log("Response status:", response.status);
  if (response.status === 401) {
    localStorage.removeItem("access_token");

    sessionStorage.removeItem("resume_id");
    sessionStorage.removeItem("analysis_result");
    sessionStorage.removeItem("job_skills_result");

    window.location.replace("login.html");

    throw new Error("Session expired. Please login again.");
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      typeof data.detail === "string"
        ? data.detail
        : "Request failed: " + response.status,
    );
  }

  return data;
}

// UPLOAD OR SAVE RESUME TEXT

async function saveResume(file, resumeText, token) {
  if (file) {
    const formData = new FormData();

    formData.append("file", file);

    return await apiRequest("/resumes/upload", {
      method: "POST",

      headers: {
        Authorization: "Bearer " + token,
      },

      body: formData,
    });
  } else {
    return await apiRequest("/resumes/text", {
      method: "POST",

      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },

      body: JSON.stringify({
        text: resumeText,
      }),
    });
  }
}

// SAVE COMMON JOB DESCRIPTION

async function saveJobDescription(description, token) {
  return await apiRequest("/job-descriptions", {
    method: "POST",

    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },

    body: JSON.stringify({
      title: "Resume Comparison",
      description: description,
    }),
  });
}

// ANALYZE RESUME

async function analyzeResume(resumeId, jobId, token) {
  return await apiRequest("/analyses", {
    method: "POST",

    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },

    body: JSON.stringify({
      resume_id: resumeId,
      job_description_id: jobId,
    }),
  });
}

// UPDATE CIRCULAR PROGRESS GRAPH

function updateProgress(progressId, scoreId, score) {
  const progress = document.getElementById(progressId);
  const scoreValue = document.getElementById(scoreId);

  progress.style.background = `conic-gradient(
        #779de0 ${score}%,
        #303030 0
    )`;

  scoreValue.textContent = score + "%";
}

// GENERATE IMPROVEMENT SUGGESTIONS

function getSuggestions(analysis) {
  const suggestions = [];

  if (analysis.missing_keywords.length > 0) {
    suggestions.push(
      "Develop or highlight relevant skills: " +
        analysis.missing_keywords.join(", ") +
        ".",
    );
  }

  if (analysis.section_score < 100) {
    suggestions.push(
      "Improve resume sections such as Education, Experience, Skills and Projects.",
    );
  }

  if (analysis.format_score < 100) {
    suggestions.push("Review resume formatting, contact details and spacing.");
  }

  return (
    suggestions.join("\n\n") ||
    "No major improvements detected by the current checks."
  );
}

// REQUEST AI COMPARISON

async function compareWithAI(analysisId1, analysisId2, token) {
  return await apiRequest("/resumes/compare-ai", {
    method: "POST",

    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },

    body: JSON.stringify({
      analysis_id1: analysisId1,

      analysis_id2: analysisId2,
    }),
  });
}
// COMPARE BUTTON

compareButton.addEventListener("click", async function (event) {
  const token = localStorage.getItem("access_token");

  if (!token) {
    window.location.href = "login.html";
    return;
  }

  const file1 = resumeFile1.files[0];
  const file2 = resumeFile2.files[0];

  const text1 = resumeText1.value.trim();
  const text2 = resumeText2.value.trim();

  const description = jobText.value.trim();
  const useAI = enableAI.checked;
  // VALIDATE INPUTS

  if (!file1 && !text1) {
    alert("Please upload or paste the first resume.");
    return;
  }

  if (!file2 && !text2) {
    alert("Please upload or paste the second resume.");
    return;
  }

  if (!description) {
    alert("Please enter a job description.");
    return;
  }

  compareButton.disabled = true;
  compareButton.textContent = "COMPARING...";

  statusMessage.style.color = "#779de0";

  // CLEAR OLD RESULTS
  aiComparisonSection.hidden = true;

  aiComparisonOutput.textContent = "";

  for (let i = 1; i <= 7; i++) {
    document.getElementById("comparison_para" + i).textContent = "";
  }

  document.getElementById("score_value").textContent = "--";
  document.getElementById("score_value_2").textContent = "--";

  document.getElementById("circular_progress").style.background = "#303030";

  document.getElementById("circular_progress_2").style.background = "#303030";

  try {
    statusMessage.textContent = "Uploading resumes...";

    const savedResume1 = await saveResume(file1, text1, token);

    const savedResume2 = await saveResume(file2, text2, token);

    const job = await saveJobDescription(description, token);

    statusMessage.textContent = "Analyzing first resume...";

    const analysis1 = await analyzeResume(
      savedResume1.resume_id,
      job.job_description_id,
      token,
    );

    statusMessage.textContent = "Analyzing second resume...";

    const analysis2 = await analyzeResume(
      savedResume2.resume_id,
      job.job_description_id,
      token,
    );

    updateProgress("circular_progress", "score_value", analysis1.ats_score);

    updateProgress("circular_progress_2", "score_value_2", analysis2.ats_score);

    document.getElementById("comparison_para1").textContent =
      analysis1.matched_keywords.join(", ") || "None";

    document.getElementById("comparison_para2").textContent =
      analysis1.missing_keywords.join(", ") || "None";

    document.getElementById("comparison_para3").textContent =
      getSuggestions(analysis1);

    document.getElementById("comparison_para4").textContent =
      analysis2.matched_keywords.join(", ") || "None";

    document.getElementById("comparison_para5").textContent =
      analysis2.missing_keywords.join(", ") || "None";

    document.getElementById("comparison_para6").textContent =
      getSuggestions(analysis2);

    const score1 = analysis1.ats_score;
    const score2 = analysis2.ats_score;

    const difference = Math.abs(score1 - score2);

    const summary = document.getElementById("comparison_para7");

    if (score1 > score2) {
      summary.textContent =
        "Resume 1 performs better by " + difference + " percentage points.";
    } else if (score2 > score1) {
      summary.textContent =
        "Resume 2 performs better by " + difference + " percentage points.";
    } else {
      summary.textContent = "Both resumes have the same ATS score.";
    }

    statusMessage.textContent = "Comparison completed successfully.";
    // AI-POWERED COMPARISON

    if (useAI) {
      aiComparisonSection.hidden = false;

      aiComparisonOutput.textContent = "Generating AI comparison...";

      statusMessage.textContent = "Gemini AI is comparing both resumes...";

      try {
        const result = await compareWithAI(
          analysis1.analysis_id,

          analysis2.analysis_id,

          token,
        );

        const ai = result.ai_comparison;

        // DISPLAY AI COMPARISON SUMMARY

        aiComparisonOutput.textContent = ai.summary;

        // RESUME 1 IMPROVEMENT SUGGESTIONS

        document.getElementById("comparison_para3").textContent +=
          "\n\nAI Improvement Suggestions:\n\n" + ai.resume1_suggestions;

        // RESUME 2 IMPROVEMENT SUGGESTIONS

        document.getElementById("comparison_para6").textContent +=
          "\n\nAI Improvement Suggestions:\n\n" + ai.resume2_suggestions;

        statusMessage.textContent = "AI-powered comparison completed.";
      } catch (error) {
        console.error(error);

        aiComparisonOutput.textContent =
          "AI comparison is currently unavailable.";

        statusMessage.textContent = "Basic resume comparison completed.";
      }
    }
    document
      .getElementById("Comparison2")
      .scrollIntoView({ behavior: "smooth" });
  } catch (error) {
    console.error("Comparison Error:", error);

    statusMessage.style.color = "#ff6b6b";
    statusMessage.textContent = error.message;
  } finally {
    compareButton.disabled = false;
    compareButton.textContent = "COMPARE RESUMES";
  }
});
