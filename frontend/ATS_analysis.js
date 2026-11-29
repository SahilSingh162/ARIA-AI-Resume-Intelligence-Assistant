// HTML ELEMENTS

const reviewButton = document.getElementById("Submit");
const atsScore = document.getElementById("ANALYSIS_ATS_Score");
const matchedSkills = document.getElementById("ANALYSIS_Matched_skill");
const missingSkills = document.getElementById("ANALYSIS_Missing_skills");
const suggestions = document.getElementById("ANALYSIS_improvement_suggestions");
const statusMessage = document.getElementById("analysis_status");
const enableAI = document.getElementById("enableAI");

const matchedHeading = matchedSkills.parentElement.querySelector("h3");

// REVIEW BUTTON

reviewButton.addEventListener("click", async function () {
  reviewButton.disabled = true;
  reviewButton.textContent = "REVIEWING...";
  statusMessage.textContent = "Processing your request...";

  const useAI = enableAI.checked;

  // CLEAR PREVIOUS RESULTS

  atsScore.textContent = "";
  matchedSkills.textContent = "";
  missingSkills.textContent = "";
  suggestions.textContent = "";
  matchedHeading.textContent = "Matched Skills";

  try {
    const jobDescription = await getJobDescription();
    const resumeId = await getResumeId();

    // MODE 1: JOB DESCRIPTION ONLY

    if (!resumeId) {
      const result = await postJSON("/job-descriptions/skills", {
        job_description_text: jobDescription,
      });

      atsScore.textContent = "Not applicable — no resume provided.";

      matchedHeading.textContent = "Required Skills";

      matchedSkills.textContent =
        result.required_skills.join(", ") || "No recognized skills found.";

      missingSkills.textContent = "Upload a resume to identify missing skills.";

      suggestions.textContent =
        "Review these skills and develop the ones relevant to your career.";

      statusMessage.textContent = result.total_skills + " skills detected.";

      if (useAI) {
        statusMessage.textContent += " AI-enhanced analysis requires a resume.";
      }

      return;
    }

    // MODE 2: RESUME + JOB DESCRIPTION

    if (useAI) {
      statusMessage.textContent = "Gemini AI is analyzing your resume...";
    }

    const analysis = await postJSON("/analyses", {
      resume_id: resumeId,
      job_description_text: jobDescription,
      use_ai: useAI,
    });

    // DISPLAY ORIGINAL ATS SCORES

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

    matchedSkills.textContent = analysis.matched_keywords.join(", ") || "None";

    // DISPLAY MISSING SKILLS

    missingSkills.textContent = analysis.missing_keywords.join(", ") || "None";

    // BASIC IMPROVEMENT SUGGESTIONS

    const improvements = [];

    if (analysis.missing_keywords.length > 0) {
      improvements.push(
        "Review the missing skills. Add only skills you actually have.",
      );
    }

    if (analysis.section_score < 100) {
      improvements.push("Improve the structure of your resume.");
    }

    if (analysis.format_score < 100) {
      improvements.push("Check contact details, resume length and formatting.");
    }

    suggestions.textContent =
      improvements.join("\n\n") || "No basic improvements suggested.";

    statusMessage.textContent = "Analysis completed.";

    // MODE 3: AI-ENHANCED ANALYSIS

    if (analysis.ai_analysis) {
      const ai = analysis.ai_analysis;

      // DISPLAY HYBRID ATS SCORES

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

      // DISPLAY SEMANTIC MATCHES

      const semanticMatches = ai.semantic_matches.map(function (item) {
        return item.skill + "\nEvidence: " + item.evidence;
      });

      matchedSkills.textContent +=
        "\n\nAI Semantic Matches:\n\n" +
        (semanticMatches.join("\n\n") || "No additional matches found.");

      // DISPLAY REMAINING MISSING SKILLS

      missingSkills.textContent =
        "Original Missing Skills:\n" +
        (analysis.missing_keywords.join(", ") || "None") +
        "\n\nRemaining Missing Skills After AI Analysis:\n" +
        (ai.remaining_missing_keywords.join(", ") || "None");

      // DISPLAY AI IMPROVEMENT SUGGESTIONS

      suggestions.textContent +=
        "\n\nAI Improvement Suggestions:\n\n" +
        (ai.suggestions.join("\n\n") || "No additional suggestions.");

      statusMessage.textContent = "AI-enhanced analysis completed.";
    } else if (analysis.ai_status === "unavailable") {
      // HANDLE AI FAILURE

      statusMessage.textContent =
        "AI is currently unavailable. Basic ATS analysis completed.";
    }
  } catch (error) {
    // HANDLE ERRORS

    statusMessage.textContent = error.message;
    console.error(error);
  } finally {
    // RESET REVIEW BUTTON

    reviewButton.disabled = false;
    reviewButton.textContent = "REVIEW";
  }
});
