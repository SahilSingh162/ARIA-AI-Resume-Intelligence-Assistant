const API_URL = "http://127.0.0.1:8000";
const loginForm = document.getElementById("loginForm");
const signupForm = document.getElementById("signupForm");
const form = loginForm || signupForm;
const passwordInput = document.getElementById("password");
const confirmPassword = document.getElementById("confirmPassword");
const statusOutput = document.getElementById("authStatus");
const submitButton = form.querySelector('button[type="submit"]');

function showStatus(message, type = "") {
  statusOutput.textContent = message;
  statusOutput.className = "auth-status " + type;
}

document.getElementById("showPassword").addEventListener("change", function () {
  const type = this.checked ? "text" : "password";
  passwordInput.type = type;
  if (confirmPassword) confirmPassword.type = type;
});

if (
  loginForm &&
  new URLSearchParams(window.location.search).get("registered") === "1"
) {
  showStatus("Account created successfully. Please log in.", "success");
  window.history.replaceState(null, "", "login.html");
}

form.addEventListener("submit", async function (event) {
  event.preventDefault();
  const email = document.getElementById("email").value.trim().toLowerCase();
  const password = passwordInput.value;
  const body = { email, password };
  const endpoint = signupForm ? "/signup" : "/login";

  if (new TextEncoder().encode(password).length > 72) {
    showStatus("Password must not exceed 72 bytes.", "error");
    return;
  }
  if (signupForm) {
    body.full_name = document.getElementById("full_name").value.trim();
    if (!body.full_name || password.length < 8) {
      showStatus(
        "Enter your name and a password of at least 8 characters.",
        "error",
      );
      return;
    }
    if (password !== confirmPassword.value) {
      showStatus("Passwords do not match.", "error");
      return;
    }
  }

  const originalText = submitButton.textContent;
  submitButton.disabled = true;
  submitButton.textContent = signupForm
    ? "Creating account..."
    : "Logging in...";
  showStatus("");
  try {
    const response = await fetch(API_URL + endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        typeof data.detail === "string"
          ? data.detail
          : "Request failed. Please try again.",
      );
    }
    if (signupForm) {
      window.location.replace("login.html?registered=1");
    } else {
      if (!data.access_token) throw new Error("Login token not received.");
      localStorage.setItem("access_token", data.access_token);
      sessionStorage.removeItem("resume_id");
      sessionStorage.removeItem("analysis_result");
      sessionStorage.removeItem("job_skills_result");
      window.location.replace("ARIA.html");
    }
  } catch (error) {
    showStatus(
      error instanceof TypeError
        ? "Unable to connect to the server. Check Docker and try again."
        : error.message,
      "error",
    );
    console.error(error);
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = originalText;
  }
});
