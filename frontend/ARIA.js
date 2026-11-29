const TEMPLATE = document
  .getElementById("Templates_btn")
  .addEventListener("click", function () {
    window.location.href = "ARIA_Templates.html";
  });

const INTERVIEW_COACH = document
  .getElementById("MockInterviewer")
  .addEventListener("click", function (event) {
    window.location.href = "ARIA_Quiz.html";
  });

const ATS_ANALYSIS = document
  .getElementById("ATS_score")
  .addEventListener("click", function (event) {
    window.location.href = "ATS_analysis.html";
  });

const COMPARISON = document
  .getElementById("resumeComparison")
  .addEventListener("click", function (event) {
    window.location.href = "Resume_comparison.html";
  });

const Progress = document
  .getElementById("ProgressDashboard")
  .addEventListener("click", function () {
    window.location.href = "ARIA_Progress.html";
  });

// ELEMENTS

const API_URL = "http://127.0.0.1:8000";

const submitButton = document.getElementById("Submit");
const resumeFile = document.getElementById("INPUT");
const resumeText = document.getElementById("ResumeTXT");
const jobText = document.getElementById("DescriptionTXT");
const analysisStatus = document.getElementById("analysis_status");
const enableAI = document.getElementById("enableAI");

let selectedResumeId = null;

async function apiRequest(endpoint, options) {
  const response = await fetch(API_URL + endpoint, options);

  if (response.status === 401) {
    localStorage.removeItem("access_token");
    sessionStorage.removeItem("resume_id");
    sessionStorage.removeItem("analysis_result");

    window.location.replace("login.html");

    throw new Error("Session expired. Please login again.");
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      typeof data.detail === "string"
        ? data.detail
        : JSON.stringify(data.detail || "Request failed"),
    );
  }

  return data;
}

submitButton.addEventListener("click", async function (event) {
  event.preventDefault();

  const token = localStorage.getItem("access_token");

  if (!token) {
    window.location.href = "login.html";
    return;
  }

  const file = resumeFile.files[0];
  const pastedResume = resumeText.value.trim();
  const pastedJob = jobText.value.trim();
  const useAI = enableAI.checked;

  if (!file && !pastedResume) {
    alert("Please upload or paste your resume.");
    return;
  }

  if (!pastedJob) {
    alert("Please paste a job description.");
    return;
  }

  const headers = {
    Authorization: "Bearer " + token,
  };

  submitButton.disabled = true;
  submitButton.textContent = "ANALYZING...";
  analysisStatus.style.color = "#779de0";
  analysisStatus.textContent = "Uploading your resume...";

  try {
    let uploadedResume;

    sessionStorage.removeItem("resume_id");
    sessionStorage.removeItem("analysis_result");

    if (file) {
      const formData = new FormData();
      formData.append("file", file);

      uploadedResume = await apiRequest("/resumes/upload", {
        method: "POST",
        headers: headers,
        body: formData,
      });
    } else {
      uploadedResume = await apiRequest("/resumes/text", {
        method: "POST",
        headers: {
          ...headers,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: pastedResume,
        }),
      });
    }

    selectedResumeId = uploadedResume.resume_id;

    sessionStorage.setItem("resume_id", selectedResumeId);

    submitButton.textContent = "CALCULATING SCORES...";

    if (useAI) {
      analysisStatus.textContent = "Gemini AI is analyzing your resume...";
    } else {
      analysisStatus.textContent = "Analyzing your resume. Please wait...";
    }

    const analysis = await apiRequest("/analyses", {
      method: "POST",

      headers: {
        ...headers,
        "Content-Type": "application/json",
      },

      body: JSON.stringify({
        resume_id: selectedResumeId,

        job_description_text: pastedJob,

        use_ai: useAI,
      }),
    });

    // STEP 7: Save analysis results

    sessionStorage.setItem("analysis_result", JSON.stringify(analysis));

    console.log("Analysis completed:", analysis);

    // STEP 8: Open results page

    window.location.href = "Resume_result.html";
  } catch (error) {
    console.error("ARIA Error:", error);

    analysisStatus.style.color = "#ff6b6b";
    analysisStatus.textContent = error.message;
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "SUBMIT";
  }
});

const jobFile = document.getElementById("INPUT_description");

jobFile.addEventListener("change", async function () {
  const file = jobFile.files[0];

  if (!file) {
    return;
  }

  const token = localStorage.getItem("access_token");

  if (!token) {
    window.location.href = "login.html";
    return;
  }

  const formData = new FormData();

  formData.append("file", file);

  jobText.value = "";
  jobText.placeholder = "Extracting job description...";

  submitButton.disabled = true;
  jobFile.disabled = true;
  jobText.disabled = true;

  try {
    const data = await apiRequest("/job-descriptions/upload", {
      method: "POST",

      headers: {
        Authorization: "Bearer " + token,
      },

      body: formData,
    });

    jobText.value = data.raw_text;
  } catch (error) {
    alert(error.message);
    jobFile.value = "";
  } finally {
    jobText.placeholder = "Paste your job description";
    submitButton.disabled = false;
    jobFile.disabled = false;
    jobText.disabled = false;
  }
});
const modeButton = document.getElementById("MODE");

// Restore saved theme
if (localStorage.getItem("theme") === "light") {
  document.body.classList.add("light-mode");
  modeButton.textContent = "Dark mode🌙";
}

modeButton.addEventListener("click", function () {
  document.body.classList.toggle("light-mode");

  if (document.body.classList.contains("light-mode")) {
    modeButton.textContent = "Dark mode🌙";
    localStorage.setItem("theme", "light");
  } else {
    modeButton.textContent = "Light mode☀️";
    localStorage.setItem("theme", "dark");
  }
});

// USER LOGIN STATUS

const userName = document.getElementById("user_name");
const loginLink = document.getElementById("nav4");

async function checkLogin() {
  const token = localStorage.getItem("access_token");

  if (!token) {
    return;
  }

  try {
    const response = await fetch(API_URL + "/me", {
      method: "GET",
      headers: {
        Authorization: "Bearer " + token,
      },
    });

    if (response.status === 401 || response.status === 403) {
      localStorage.removeItem("access_token");
      sessionStorage.removeItem("resume_id");
      sessionStorage.removeItem("analysis_result");
      return;
    }

    if (!response.ok) {
      return;
    }

    const user = await response.json();

    userName.textContent = user.full_name || user.email;

    loginLink.textContent = "Logout";
    loginLink.href = "#";

    loginLink.addEventListener("click", function (event) {
      event.preventDefault();

      localStorage.removeItem("access_token");
      sessionStorage.removeItem("resume_id");
      sessionStorage.removeItem("analysis_result");

      window.location.reload();
    });
  } catch (error) {
    console.error("Unable to load user details:", error);
  }
}

checkLogin();
