const API_URL = "http://127.0.0.1:8000";

async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem("access_token");

  if (!token) {
    window.location.href = "login.html";
    throw new Error("Please login first.");
  }

  const response = await fetch(API_URL + endpoint, {
    ...options,
    headers: {
      ...options.headers,
      Authorization: "Bearer " + token,
    },
  });

  if (response.status === 401) {
    localStorage.removeItem("access_token");
    sessionStorage.removeItem("resume_id");
    sessionStorage.removeItem("analysis_result");

    window.location.href = "login.html";
    throw new Error("Session expired.");
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      typeof data.detail === "string" ? data.detail : "Request failed.",
    );
  }

  return data;
}

function postJSON(endpoint, body) {
  return apiRequest(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

async function getJobDescription() {
  const file = document.getElementById("INPUT_description").files[0];

  const textarea = document.getElementById("DescriptionTXT");

  if (textarea.value.trim()) {
    return textarea.value.trim();
  }

  if (!file) {
    throw new Error("Please provide a job description.");
  }

  const formData = new FormData();

  formData.append("file", file);

  const data = await apiRequest("/job-descriptions/upload", {
    method: "POST",
    body: formData,
  });

  textarea.value = data.raw_text;

  return data.raw_text;
}

async function getResumeId() {
  const file = document.getElementById("INPUT").files[0];

  const resumeText = document.getElementById("ResumeTXT").value.trim();

  if (file) {
    const formData = new FormData();

    formData.append("file", file);

    const data = await apiRequest("/resumes/upload", {
      method: "POST",
      body: formData,
    });

    return data.resume_id;
  }

  if (resumeText) {
    const data = await postJSON("/resumes/text", {
      text: resumeText,
    });

    return data.resume_id;
  }

  return null;
}

// Clear previously extracted text when a different JD file is selected.

document
  .getElementById("INPUT_description")
  .addEventListener("change", function () {
    if (this.files.length > 0) {
      document.getElementById("DescriptionTXT").value = "";
    }
  });
