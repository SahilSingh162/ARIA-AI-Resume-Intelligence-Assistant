const API_URL = "http://127.0.0.1:8000";

const historyBody = document.getElementById("history_body");
const historyStatus = document.getElementById("history_status");

const latestScore = document.getElementById("Progress_para1");
const bestScore = document.getElementById("Progress_para2");

const graph = document.getElementById("ATS_graph");

// LOAD ANALYSIS HISTORY

async function loadHistory() {
  const token = localStorage.getItem("access_token");

  if (!token) {
    window.location.href = "login.html";
    return;
  }

  historyStatus.textContent = "Loading analysis history...";

  try {
    // STEP 1: Retrieve analysis history

    const response = await fetch(API_URL + "/analyses", {
      method: "GET",
      headers: {
        Authorization: "Bearer " + token,
      },
    });

    // STEP 2: Handle expired token

    if (response.status === 401) {
      localStorage.removeItem("access_token");
      sessionStorage.removeItem("resume_id");
      sessionStorage.removeItem("analysis_result");

      window.location.replace("login.html");
      return;
    }

    const analyses = await response.json();

    if (!response.ok) {
      throw new Error(
        typeof analyses.detail === "string"
          ? analyses.detail
          : "Could not load history",
      );
    }

    console.log("Analysis History:", analyses);

    // STEP 3: Clear previous table data

    historyBody.innerHTML = "";

    if (analyses.length === 0) {
      historyStatus.textContent = "No previous analyses found.";

      latestScore.textContent = "—";
      bestScore.textContent = "—";

      return;
    }

    // STEP 4: Display history in the table

    analyses.forEach(function (analysis) {
      const row = document.createElement("tr");

      const date = new Date(analysis.created_at).toLocaleDateString("en-IN");

      const values = [
        date,
        analysis.ats_score,
        analysis.keyword_score,
        analysis.section_score,
        analysis.format_score,
      ];

      values.forEach(function (value, index) {
        const cell = document.createElement("td");

        cell.textContent =
          index === 0 ? value : value == null ? analysis.status : value + "%";

        row.appendChild(cell);
      });

      historyBody.appendChild(row);
    });

    // STEP 5: Select completed analyses

    const completed = analyses.filter(function (analysis) {
      return analysis.status === "completed" && analysis.ats_score !== null;
    });

    historyStatus.textContent = "";

    if (completed.length === 0) {
      latestScore.textContent = "—";
      bestScore.textContent = "—";

      return;
    }

    // STEP 6: Display latest ATS score

    latestScore.textContent = completed[0].ats_score + "%";

    // STEP 7: Display best ATS score

    const scores = completed.map(function (analysis) {
      return analysis.ats_score;
    });

    bestScore.textContent = Math.max(...scores) + "%";

    // STEP 8: Prepare graph data
    // Reverse so oldest analysis appears first

    const graphData = [...completed].reverse();

    const graphScores = graphData.map(function (analysis) {
      return analysis.ats_score;
    });

    const graphLabels = graphData.map(function (analysis, index) {
      return "Test " + (index + 1);
    });

    // STEP 9: Create ATS progress graph

    if (typeof Chart !== "undefined") {
      new Chart(graph, {
        type: "line",

        data: {
          labels: graphLabels,

          datasets: [
            {
              label: "ATS Score",
              data: graphScores,
              borderColor: "#779de0",
              backgroundColor: "rgba(119,157,224,0.1)",
              borderWidth: 2,
              pointRadius: 4,
              fill: true,
              tension: 0,
            },
          ],
        },

        options: {
          responsive: true,

          scales: {
            y: {
              min: 0,
              max: 100,

              ticks: {
                stepSize: 25,
                color: "#aaaaaa",
              },

              grid: {
                color: "#303030",
              },
            },

            x: {
              ticks: {
                color: "#aaaaaa",
              },

              grid: {
                display: false,
              },
            },
          },

          plugins: {
            legend: {
              labels: {
                color: "white",
              },
            },
          },
        },
      });
    }
  } catch (error) {
    console.error("History Error:", error);

    historyStatus.textContent = error.message;
  }
}

async function loadQuizStats() {
  const token = localStorage.getItem("access_token");

  if (!token) {
    window.location.href = "login.html";
    return;
  }

  const totalQuiz = document.getElementById("Progress_para3");

  const averageScore = document.getElementById("Progress_para4");

  try {
    const response = await fetch(API_URL + "/quizzes/stats", {
      headers: {
        Authorization: "Bearer " + token,
      },
    });

    if (response.status === 401) {
      localStorage.removeItem("access_token");
      sessionStorage.removeItem("resume_id");
      sessionStorage.removeItem("analysis_result");

      window.location.href = "login.html";

      return;
    }

    if (!response.ok) {
      throw new Error("Unable to load quiz statistics");
    }

    const data = await response.json();

    totalQuiz.textContent = data.total_quizzes;

    averageScore.textContent =
      data.total_quizzes === 0 ? "—" : data.average_score + "%";
  } catch (error) {
    console.error(error);

    totalQuiz.textContent = "—";

    averageScore.textContent = "—";
  }
}

loadHistory();
loadQuizStats();

const aiProgressButton = document.getElementById("AI_progress_btn");

const aiProgressStatus = document.getElementById("AI_progress_status");

const aiProgressResults = document.getElementById("AI_progress_results");
// DISPLAY AI GENERATED LISTS

function displayAIList(elementId, items) {
  const element = document.getElementById(elementId);

  element.textContent = "";

  if (items.length === 0) {
    const listItem = document.createElement("li");

    listItem.textContent = "No recommendations available.";

    element.appendChild(listItem);

    return;
  }

  items.forEach(function (item) {
    const listItem = document.createElement("li");

    listItem.textContent = item;

    element.appendChild(listItem);
  });
}
// GENERATE AI PROGRESS INSIGHTS

aiProgressButton.addEventListener("click", async function () {
  // STEP 1: CHECK LOGIN

  const token = localStorage.getItem("access_token");

  if (!token) {
    window.location.href = "login.html";

    return;
  }

  // STEP 2: UPDATE BUTTON AND STATUS

  aiProgressButton.disabled = true;

  aiProgressButton.textContent = "ANALYZING PROGRESS...";

  aiProgressStatus.textContent = "Gemini AI is reviewing your performance...";

  aiProgressResults.hidden = true;

  try {
    // STEP 3: SEND REQUEST TO BACKEND

    const response = await fetch(
      API_URL + "/progress/insights",

      {
        method: "POST",

        headers: {
          Authorization: "Bearer " + token,
        },
      },
    );

    // STEP 4: HANDLE EXPIRED TOKEN

    if (response.status === 401) {
      localStorage.removeItem("access_token");

      sessionStorage.removeItem("resume_id");

      sessionStorage.removeItem("analysis_result");

      window.location.href = "login.html";

      return;
    }

    // STEP 5: READ API RESPONSE

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        typeof result.detail === "string"
          ? result.detail
          : "Unable to generate AI insights",
      );
    }

    // STEP 6: HANDLE EMPTY HISTORY

    if (result.status === "empty") {
      aiProgressStatus.textContent = result.message;

      return;
    }

    // STEP 7: DISPLAY AI RESULTS

    const ai = result.insights;

    // OVERALL SUMMARY

    document.getElementById("AI_progress_summary").textContent = ai.summary;

    // STRENGTHS

    displayAIList("AI_progress_strengths", ai.strengths);

    // WEAKNESSES

    displayAIList("AI_progress_weaknesses", ai.weaknesses);

    // RECOMMENDED SKILLS

    displayAIList("AI_progress_skills", ai.recommended_skills);

    // INTERVIEW ADVICE

    document.getElementById("AI_progress_interview").textContent =
      ai.interview_advice;

    // SEVEN-DAY PLAN

    displayAIList("AI_progress_plan", ai.action_plan);

    // STEP 8: SHOW RESULTS

    aiProgressResults.hidden = false;

    aiProgressStatus.textContent =
      "Reviewed " +
      result.analyses_reviewed +
      " resume assessments and " +
      result.quizzes_reviewed +
      " mock interviews.";
  } catch (error) {
    // STEP 9: HANDLE ERRORS

    console.error(error);

    aiProgressStatus.textContent = error.message;
  } finally {
    // STEP 10: RESET BUTTON

    aiProgressButton.disabled = false;

    aiProgressButton.textContent = "GENERATE AI INSIGHTS";
  }
});
