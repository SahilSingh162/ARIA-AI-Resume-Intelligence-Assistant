const reviewButton = document.getElementById("Submit");

const atsScore = document.getElementById("ANALYSIS_ATS_Score");

const matchedSkills = document.getElementById("ANALYSIS_Matched_skill");

const missingSkills = document.getElementById("ANALYSIS_Missing_skills");

const suggestions = document.getElementById("ANALYSIS_improvement_suggestions");

const statusMessage = document.getElementById("analysis_status");

const matchedHeading = matchedSkills.parentElement.querySelector("h3");

reviewButton.addEventListener("click", async function () {
  reviewButton.disabled = true;
  reviewButton.textContent = "REVIEWING...";

  statusMessage.textContent = "Processing your request...";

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

      return;
    }

    // MODE 2: RESUME + JOB DESCRIPTION

    const analysis = await postJSON("/analyses", {
      resume_id: resumeId,
      job_description_text: jobDescription,
    });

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

    matchedSkills.textContent = analysis.matched_keywords.join(", ") || "None";

    missingSkills.textContent = analysis.missing_keywords.join(", ") || "None";

    let improvements = [];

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
  } catch (error) {
    statusMessage.textContent = error.message;

    console.error(error);
  } finally {
    reviewButton.disabled = false;
    reviewButton.textContent = "REVIEW";
  }
});
