// GET SAVED DATA

const API_URL = "http://127.0.0.1:8000";

const token = localStorage.getItem("access_token");
const resumeId = sessionStorage.getItem("resume_id");
const savedAnalysis = sessionStorage.getItem("analysis_result");

// GET HTML ELEMENTS

const resumeName = document.getElementById("resume_name");
const atsScore = document.getElementById("ATS_Score");
const matchedSkills = document.getElementById("Matched_skill");
const missingSkills = document.getElementById("Missing_skills");

const suggestionsOutput = document.getElementById("improvement_suggestions");

function extractSections(resumeText) {
  const sections = {
    contact: "",
    skills: "",
    experience: "",
    projects: "",
    summary: "",
    education: "",
    other: "",
  };

  let currentSection = "contact";

  const lines = resumeText.split("\n");

  for (let line of lines) {
    line = line.trim();

    if (line === "") {
      continue;
    }

    const heading = line.toLowerCase().replace(/:$/, "").trim();

    if (["skills", "technical skills", "core skills"].includes(heading)) {
      currentSection = "skills";
    } else if (
      [
        "experience",
        "work experience",
        "internship",
        "professional experience",
        "internships",
      ].includes(heading)
    ) {
      currentSection = "experience";
    } else if (
      ["projects", "personal projects", "academic projects"].includes(heading)
    ) {
      currentSection = "projects";
    } else if (
      [
        "summary",
        "professional summary",
        "career objective",
        "objective",
        "profile",
      ].includes(heading)
    ) {
      currentSection = "summary";
    } else if (
      [
        "education",
        "academic qualifications",
        "academic qualification",
      ].includes(heading)
    ) {
      currentSection = "education";
    } else if (
      [
        "certifications",
        "achievements",
        "awards",
        "languages",
        "interests",
      ].includes(heading)
    ) {
      currentSection = "other";
      sections.other += line + "\n";
    } else {
      sections[currentSection] += line + "\n";
    }
  }

  return sections;
}
function displayResume(resumeText) {
  const sections = extractSections(resumeText);

  document.getElementById("resume_name").textContent =
    sections.contact || "Not mentioned";

  document.getElementById("users_skill").textContent =
    sections.skills || "Not mentioned";

  document.getElementById("users_experience").textContent =
    sections.experience || "Not mentioned";

  document.getElementById("users_project").textContent =
    sections.projects || "Not mentioned";

  document.getElementById("Resume_summary").textContent =
    sections.summary || "Not mentioned";

  const education = document.getElementById("users_education");

  if (education) {
    education.textContent = sections.education || "Not mentioned";
  }

  const other = document.getElementById("users_other");

  if (other) {
    other.textContent = sections.other || "Not mentioned";
  }
}
// LOAD RESULTS

// DISPLAY AI ANALYSIS RESULTS

function displayAIAnalysis(analysis) {
  // CHECK WHETHER AI ANALYSIS EXISTS

  if (!analysis.ai_analysis) {
    if (analysis.ai_status === "unavailable") {
      suggestionsOutput.textContent +=
        "\n\nAI is currently unavailable. " +
        "Basic ATS analysis has been completed.";
    }

    return;
  }

  const ai = analysis.ai_analysis;

  // DISPLAY HYBRID ATS SCORE

  atsScore.textContent +=
    "\n\nAI-ENHANCED ANALYSIS\n" +
    "\nHybrid ATS Score: " +
    ai.hybrid_ats_score +
    "%" +
    "\nSemantic Keyword Score: " +
    ai.semantic_keyword_score +
    "%" +
    "\nExperience Relevance: " +
    ai.experience_score +
    "%" +
    "\nContent Quality: " +
    ai.content_score +
    "%";

  // DISPLAY SEMANTIC KEYWORD MATCHES

  const semanticMatches = ai.semantic_matches.map(function (item) {
    return item.skill + "\nEvidence: " + item.evidence;
  });

  matchedSkills.textContent +=
    "\n\nAI Semantic Matches:\n\n" +
    (semanticMatches.join("\n\n") || "No additional semantic matches found.");

  // DISPLAY REMAINING MISSING SKILLS

  missingSkills.textContent =
    "Original Missing Skills:\n" +
    (analysis.missing_keywords.join(", ") || "None") +
    "\n\nRemaining Missing Skills After AI Analysis:\n" +
    (ai.remaining_missing_keywords.join(", ") || "None");

  // DISPLAY AI IMPROVEMENT SUGGESTIONS

  suggestionsOutput.textContent +=
    "\n\nAI Improvement Suggestions:\n\n" +
    (ai.suggestions.join("\n\n") || "No additional suggestions.");
}

async function loadResults() {
  // Check login
  if (!token) {
    window.location.href = "login.html";
    return;
  }

  // Check if analysis exists
  if (!savedAnalysis || !resumeId) {
    alert("Please submit a resume first.");
    window.location.href = "ARIA.html";
    return;
  }

  try {
    const analysis = JSON.parse(savedAnalysis);

    // GET ORIGINAL RESUME FROM BACKEND

    const response = await fetch(API_URL + "/resumes/" + resumeId, {
      headers: {
        Authorization: "Bearer " + token,
      },
    });

    if (response.status === 401) {
      localStorage.removeItem("access_token");
      sessionStorage.removeItem("analysis_result");
      sessionStorage.removeItem("resume_id");
      window.location.href = "login.html";
      return;
    }

    if (!response.ok) {
      throw new Error("Unable to load resume");
    }

    const resume = await response.json();

    // DISPLAY RESUME SECTIONS

    displayResume(resume.raw_text);
    // DISPLAY ATS SCORE

    atsScore.textContent =
      "ATS Score: " +
      analysis.ats_score +
      "%" +
      "\nKeyword Score: " +
      analysis.keyword_score +
      "%" +
      "\nSection Score: " +
      analysis.section_score +
      "%" +
      "\nFormat Score: " +
      analysis.format_score +
      "%";

    // DISPLAY MATCHED SKILLS

    matchedSkills.textContent =
      analysis.matched_keywords.join(", ") || "No matched skills found";

    // DISPLAY MISSING SKILLS

    missingSkills.textContent =
      analysis.missing_keywords.join(", ") || "No missing skills found";

    // IMPROVEMENT SUGGESTIONS

    let suggestions = [];

    if (analysis.missing_keywords.length > 0) {
      suggestions.push(
        "Review these missing skills: " +
          analysis.missing_keywords.join(", ") +
          ". Add only skills you actually have.",
      );
    }

    if (analysis.section_score < 100) {
      suggestions.push(
        "Review your Education, Skills, Experience and Projects sections.",
      );
    }

    if (analysis.format_score < 100) {
      suggestions.push(
        "Check your email, phone number, resume length and spacing.",
      );
    }

    suggestionsOutput.textContent =
      suggestions.join("\n\n") || "No basic improvements suggested.";

    // DISPLAY LLM ANALYSIS

    displayAIAnalysis(analysis);

    // ENABLE RESUME REWRITING BUTTONS

    casualButton.disabled = false;
    professionalButton.disabled = false;
    punchyButton.disabled = false;
  } catch (error) {
    console.error(error);
    alert(error.message);
  }
}
// AI RESUME REWRITING

const casualButton = document.getElementById("casual_resume_btn");

const professionalButton = document.getElementById("professional_resume_btn");

const punchyButton = document.getElementById("punchy_resume_btn");

const rewriteStatus = document.getElementById("rewrite_status");

async function generateResume(style, selectedButton) {
  if (!token || !savedAnalysis) {
    alert("Please submit a resume first.");
    return;
  }

  const analysis = JSON.parse(savedAnalysis);

  const analysisId = analysis.analysis_id;

  const originalText = style.charAt(0).toUpperCase() + style.slice(1);

  // Disable buttons during generation

  casualButton.disabled = true;
  professionalButton.disabled = true;
  punchyButton.disabled = true;

  casualButton.textContent = "Casual";
  professionalButton.textContent = "Professional";
  punchyButton.textContent = "Punchy";

  selectedButton.textContent = "Generating...";

  rewriteStatus.style.color = "#779de0";
  rewriteStatus.textContent = "Generating " + style + " resume...";

  // Frontend timeout

  const controller = new AbortController();

  const timeout = setTimeout(function () {
    controller.abort();
  }, 45000);

  try {
    const response = await fetch(
      API_URL + "/analyses/" + analysisId + "/rewrite",
      {
        method: "POST",

        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          style: style,
        }),

        signal: controller.signal,
      },
    );

    if (response.status === 401) {
      localStorage.removeItem("access_token");
      sessionStorage.removeItem("resume_id");
      sessionStorage.removeItem("analysis_result");

      window.location.href = "login.html";
      return;
    }

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || "AI generation failed");
    }

    // Display rewritten resume

    displayResume(data.content);

    document.getElementById("result_heading1").textContent =
      originalText + " Resume";

    selectedButton.textContent = originalText;

    // Check whether result came from database

    if (data.cached) {
      rewriteStatus.textContent = "Previously saved resume loaded.";
    } else {
      rewriteStatus.textContent = "AI resume generated successfully.";
    }

    rewriteStatus.style.color = "#4caf50";
  } catch (error) {
    selectedButton.textContent = originalText + " - Retry";

    rewriteStatus.style.color = "#ff6b6b";

    if (error.name === "AbortError") {
      rewriteStatus.textContent = "Request timed out. Please try again.";
    } else {
      rewriteStatus.textContent = error.message;
    }

    console.error("AI Rewrite Error:", error);
  } finally {
    clearTimeout(timeout);

    casualButton.disabled = false;
    professionalButton.disabled = false;
    punchyButton.disabled = false;
  }
}

casualButton.disabled = true;
professionalButton.disabled = true;
punchyButton.disabled = true;

casualButton.addEventListener("click", function () {
  generateResume("casual", casualButton);
});

professionalButton.addEventListener("click", function () {
  generateResume("professional", professionalButton);
});

punchyButton.addEventListener("click", function () {
  generateResume("punchy", punchyButton);
});

// QUIZ BUTTON

// QUIZ BUTTON

document
  .getElementById("Result_quiz_btn")
  .addEventListener("click", function () {
    const savedAnalysis = sessionStorage.getItem("analysis_result");

    if (!savedAnalysis) {
      alert("Please complete a resume analysis first.");
      return;
    }

    const analysis = JSON.parse(savedAnalysis);

    if (!analysis.analysis_id) {
      alert("Analysis ID not found.");
      return;
    }

    window.location.href =
      "ARIA_Quiz.html?analysis_id=" + encodeURIComponent(analysis.analysis_id);
  });
loadResults();
