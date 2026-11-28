# ARIA — AI Resume Intelligence Assistant

ARIA (AI Resume Intelligence Assistant) is a full-stack web application that helps students, freshers and job seekers improve their resumes and prepare for interviews. It allows users to check how closely their resume matches a job description, identify missing skills, generate improved versions of their resume and practice interview questions based on their own experience.

I developed ARIA as a college project to understand how frontend development, backend APIs, databases and artificial intelligence can work together in a single practical application. Instead of building only a resume checker, I wanted to include other useful features such as resume comparison, a resume builder, mock interviews and a progress dashboard.

The application uses HTML, CSS and JavaScript for the frontend, Python with FastAPI for the backend, PostgreSQL for data storage and Google Gemini for AI-based features. Docker Compose is used to run the different parts of the application together.

> **Note:** ARIA provides an estimated ATS-style score for guidance. It is not an official recruitment system and cannot guarantee that a resume will be shortlisted by an employer.

## Table of Contents

- [Problem Statement](#problem-statement)
- [Project Objectives](#project-objectives)
- [Main Features](#main-features)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [How ARIA Works](#how-aria-works)
- [ATS Scoring Method](#ats-scoring-method)
- [AI Integration](#ai-integration)
- [Database Design](#database-design)
- [Project Structure](#project-structure)
- [API Endpoints](#api-endpoints)
- [Installation and Setup](#installation-and-setup)
- [Running and Maintaining the Project](#running-and-maintaining-the-project)
- [Security and Privacy](#security-and-privacy)
- [Testing](#testing)
- [Screenshots](#screenshots)
- [Troubleshooting](#troubleshooting)
- [Current Limitations](#current-limitations)
- [Future Improvements](#future-improvements)
- [What I Learned](#what-i-learned)
- [Conclusion](#conclusion)
- [Author](#author)

## Problem Statement

Preparing a resume for a job application is not always as simple as listing qualifications and skills. Different jobs have different requirements, and a resume that is suitable for one position may not be suitable for another.

Many companies use Applicant Tracking Systems (ATS) to manage applications and search for relevant qualifications. Students and freshers may not know which skills are important for a particular job, whether their resume has the necessary sections or how to improve the way they describe their projects and experience.

Interview preparation is another challenge. General interview questions are useful, but they may not cover the technologies, projects or responsibilities mentioned in a particular candidate's resume.

ARIA was developed to bring these activities into one application. A user can analyse a resume against a job description, understand the results, make improvements and practice for an interview without having to use a separate tool for every task.

## Project Objectives

The main objectives of this project are:

- To accept resumes in PDF, DOCX and plain-text form.
- To extract useful text from uploaded documents.
- To identify relevant skills in resumes and job descriptions.
- To calculate an understandable ATS-style compatibility score.
- To help users find missing keywords and areas that need improvement.
- To generate rewritten resume content in different writing styles using AI.
- To allow users to compare two resumes against the same job description.
- To provide a resume builder with templates and customization options.
- To generate personalized mock interview questions and evaluate answers.
- To maintain user-specific analysis history and interview statistics.
- To learn how to connect a frontend, a REST API, a relational database and an external AI service.
- To simplify local project setup using Docker Compose.

## Main Features

### 1. User Registration and Login

Users can create an account using their name, email address and password. The backend checks whether the email is already registered and hashes the password using bcrypt before storing it in PostgreSQL.

After a successful login, the backend generates a JSON Web Token (JWT). The frontend uses this token when making requests to protected API endpoints. This allows the application to identify the logged-in user and retrieve their own resume and analysis records.

### 2. Resume Upload and Text Extraction

A user can upload a PDF or DOCX resume or paste the resume content directly into a text area.

- PDF text is extracted using `pdfplumber`.
- DOCX text is extracted using `python-docx`, including paragraphs and table cells.
- Pasted text can be processed without uploading a document.
- Uploaded resume files are limited to 5 MB.
- Empty, unsupported and unreadable documents are rejected.

Each uploaded file is assigned a unique storage name. The original filename, file information and extracted text are saved in the database, while the actual uploaded file is stored separately in the backend's upload directory.

This separation makes it possible to analyse the resume text without reopening the original document every time.

### 3. Job Description Input

Users provide the job description for the position they are interested in. ARIA supports pasted job descriptions and document-based input in its analysis workflow. The backend stores job description text so that it can be associated with an analysis.

A job description may contain the required programming languages, software tools, qualifications, responsibilities and other skills. ARIA compares the recognized skills from this text with those found in the resume.

### 4. ATS Resume Analysis

The ATS analysis module examines the resume using three separate checks:

- Keyword matching
- Resume section detection
- Basic text-based formatting checks

The individual scores are combined into a final score out of 100. The results also show which recognized skills are present in the resume and which job-related skills are missing.

The scoring process is implemented in Python using regular expressions, a predefined skill list and basic calculations. It does not depend on Gemini to generate the ATS score.

### 5. AI Resume Rewriting

After completing an analysis, the user can generate a rewritten version of the resume using Google Gemini. The AI receives the resume text, job description and selected writing style.

Three writing styles are available:

| Style        | Purpose                                                                 |
| ------------ | ----------------------------------------------------------------------- |
| Casual       | Simple, natural and easy-to-read language                               |
| Professional | Formal wording suitable for job applications                            |
| Punchy       | Concise and action-oriented wording that emphasizes relevant experience |

The rewritten content is saved as a separate resume version linked to the original analysis. This means the original resume is not overwritten by the AI-generated content. Previously generated versions can be reused for the same analysis and style.

The purpose of rewriting is to improve the presentation of existing qualifications, not to invent new skills, achievements or work experience. Users should review the generated content before using it in an actual job application.

### 6. Resume Comparison

ARIA allows users to compare two resumes against the same job description. Both resumes are analysed using the same ATS scoring method, and the results are presented side by side.

The comparison helps users understand:

- The ATS-style score of each resume.
- Which resume has a higher score and by how much.
- Which job-related keywords are matched or missing.
- Which areas may need improvement in each resume.

The higher-scoring resume is the better match according to ARIA's scoring rules, not necessarily the better candidate or resume in every situation.

### 7. Resume Templates and Builder

The resume builder is a separate frontend feature that allows users to create a resume by entering their personal details, contact information, summary, education, skills, experience and projects.

The available predefined templates include Classic, Modern, Minimal, Professional, Executive, Technical, Academic, Fresher, Compact and Elegant. A Custom option allows users to adjust the design.

Users can preview their resume while editing the form, choose different layouts and customize the appearance. The completed resume can be printed or saved as a PDF using the browser's print dialog.

### 8. AI Mock Interview

The mock interview module generates questions using the candidate's resume and job description instead of relying only on a fixed question bank.

A session contains five AI-generated questions covering introduction, technical knowledge, experience or projects, and problem-solving. The user enters their answers in text form and submits them for evaluation.

Gemini evaluates the answers and returns an overall score out of 100 along with feedback. Interview records are stored in PostgreSQL so the user's completed attempts can be included in the progress dashboard.

### 9. Progress Dashboard

The progress dashboard brings together information from previous resume analyses and completed interviews.

It displays the latest ATS score, the best ATS score, historical analysis results, a graph of ATS scores over time, the number of completed mock interviews and the average interview score.

This feature helps users review their performance and compare their progress. A score may also change because a different job description was used, so a higher score over time does not always mean that a resume has improved in every respect.

## Technology Stack

| Technology                   | Purpose in ARIA                                                        |
| ---------------------------- | ---------------------------------------------------------------------- |
| HTML5                        | Structure of the webpages and forms                                    |
| CSS3                         | Styling, layouts and visual appearance                                 |
| JavaScript                   | Frontend interactions, validation, API requests and displaying results |
| Python                       | Backend logic, document processing and scoring algorithms              |
| FastAPI                      | REST API endpoints and automatic API documentation                     |
| Uvicorn                      | ASGI server that runs the FastAPI application                          |
| PostgreSQL 18                | Relational database for user and application records                   |
| SQLAlchemy                   | Database connection and execution of parameterized SQL queries         |
| Psycopg                      | PostgreSQL database driver for Python                                  |
| Pydantic                     | Request data models and validation                                     |
| pdfplumber                   | Text extraction from PDF files                                         |
| python-docx                  | Text extraction from Word documents                                    |
| bcrypt                       | Password hashing and verification                                      |
| PyJWT                        | Generation and verification of JWT access tokens                       |
| Google Gemini / google-genai | Resume rewriting and mock interview generation and evaluation          |
| python-dotenv                | Loading environment variables                                          |
| Nginx                        | Serving the frontend inside Docker                                     |
| Docker and Docker Compose    | Running the frontend, backend and database as separate containers      |

The frontend is built using plain HTML, CSS and JavaScript rather than a large frontend framework. This keeps the project manageable and makes it easier to understand how requests are sent to the backend and how responses are displayed.

## System Architecture

ARIA follows a simple three-layer architecture. The frontend handles user interaction, the backend processes requests and the database stores the information. The backend also connects to the Gemini API whenever an AI-based operation is requested.

```mermaid
flowchart TD
    U[User / Web Browser] --> F[Frontend - HTML, CSS, JavaScript]
    F <-->|HTTP requests and JSON responses| B[FastAPI Backend]
    B <-->|SQL queries| D[(PostgreSQL)]
    B <--> P[Resume parsing and ATS scoring]
    B <--> V[(Resume upload storage)]
    B <-->|AI requests and responses| G[Google Gemini API]
```

| Layer              | Responsibilities                                                                             |
| ------------------ | -------------------------------------------------------------------------------------------- |
| Presentation layer | Collects inputs, handles navigation, sends API requests and displays results                 |
| Application layer  | Validates inputs, authenticates users, extracts text, calculates scores and calls Gemini     |
| Data layer         | Stores users, resumes, job descriptions, analyses, rewritten versions and interview attempts |

The browser does not connect directly to PostgreSQL. JavaScript sends an HTTP request to FastAPI, and the backend communicates with the database. The backend also handles the Gemini API key, so the key does not need to be included in frontend JavaScript.

### Docker Architecture

Docker Compose runs three services:

```mermaid
flowchart LR
    U[Browser] -->|Port 5500| F[Nginx frontend]
    U -->|Port 8000| B[FastAPI backend]
    B -->|Internal port 5432| D[(PostgreSQL 18)]
    B --> G[Gemini API]
    D --- V[(postgres_data)]
    B --- R[(resume_uploads)]
    L[Local frontend folder] -. Bind mount .-> F
```

| Service  | Container port | Host port |
| -------- | -------------: | --------: |
| Frontend |             80 |      5500 |
| Backend  |           8000 |      8000 |
| Database |           5432 |      5433 |

The backend connects to PostgreSQL using the Docker service name `database` and its internal port `5432`. The host port `5433` is useful for connecting from pgAdmin without conflicting with a locally installed PostgreSQL instance on port `5432`.

The frontend and backend are accessed through the browser on the host machine. The database has a health check so that the backend can start after PostgreSQL becomes ready.

## How ARIA Works

### Resume analysis workflow

```mermaid
flowchart TD
    A[Register or log in] --> B[Upload resume or paste text]
    B --> C[Validate input and extract text]
    C --> D[Store resume record]
    D --> E[Provide job description]
    E --> F[Create analysis record]
    F --> G[Match skills]
    F --> H[Check sections]
    F --> I[Check formatting]
    G --> J[Calculate ATS score]
    H --> J
    I --> J
    J --> K[Save analysis results]
    K --> L[Display scores and keywords]
    L --> M[Optional AI rewrite or mock interview]
```

1. The user registers or logs in to the application.
2. The resume is uploaded or entered as text.
3. FastAPI validates the input, extracts the text when necessary and saves the resume record.
4. The user provides a job description, which is stored or associated with the analysis.
5. The backend creates an analysis record with a `processing` status.
6. The skill matching, section checking and formatting functions calculate individual scores.
7. The final ATS score and keyword results are saved, and the analysis status is changed to `completed`.
8. The frontend displays the results returned by the backend.
9. The user can request an AI rewrite, compare resumes or use the mock interview feature.

If an error occurs during the scoring process, the analysis can be marked as `failed`, with an error message stored for troubleshooting.

## ATS Scoring Method

One of the main parts of ARIA is its rule-based ATS scoring algorithm. I divided the calculation into three parts so that users can understand why a resume receives a particular score instead of seeing only a final percentage.

| Component     |   Weight |
| ------------- | -------: |
| Keyword score |      50% |
| Section score |      25% |
| Format score  |      25% |
| **Total**     | **100%** |

### 1. Keyword Score (50% of final score)

The `SKILLS.py` file contains a predefined list of skills covering programming languages, frameworks, databases, development tools, business skills and soft skills.

The `extract_skills()` function converts text to lowercase and uses regular expressions to identify known skills. The `match_skills()` function extracts skills from both the resume and the job description and compares them using Python sets.

- **Matched skills:** intersection of resume skills and job description skills.
- **Missing skills:** skills found in the job description but not found in the resume.

The keyword score is calculated as:

```text
Keyword Score = round((Matched Skills / Recognized Job Skills) × 100)
```

If no known skills are detected in the job description, the current algorithm returns a keyword score of zero.

For example:

```text
Resume: Python, SQL, Git
Job description: Python, SQL, Docker, PostgreSQL

Matched: Python, SQL
Missing: Docker, PostgreSQL
Keyword Score: 50/100
```

Only skills recognized by the predefined list are counted. Extra skills in the resume are not directly penalized by this formula.

### 2. Section Score (25% of final score)

The `check_sections()` function in `resume_checks.py` looks for four main resume headings:

| Section    | Marks if detected |
| ---------- | ----------------: |
| Education  |                25 |
| Experience |                25 |
| Skills     |                25 |
| Projects   |                25 |

Alternative headings such as Academic Qualification, Work Experience, Internship and Technical Skills are also recognized. The heading checks are case-insensitive and use regular expressions to identify heading-like lines.

```text
Section Score = Number of Detected Sections × 25
```

For example, if Education, Skills and Projects are present but Experience is missing, the section score is 75/100.

This is a structural check, not a judgement of the quality of the experience or projects. Some suitable resumes may not require all four sections.

### 3. Format Score (25% of final score)

The `check_format()` function checks four basic properties of the extracted text:

| Check                               | Marks if passed |
| ----------------------------------- | --------------: |
| Email address is present            |              25 |
| Phone number is detected            |              25 |
| Word count is between 100 and 1,200 |              25 |
| No large gaps of blank lines        |              25 |

```text
Format Score = Number of Passed Checks × 25
```

These checks are intended to catch common problems in text-based resumes. They do not inspect actual font sizes, page margins, columns or visual design.

### Final ATS Score

The backend calculates the weighted total using the following Python expression:

```python
ats_score = round(
    (keyword_score * 0.50) +
    (section_score * 0.25) +
    (format_score * 0.25)
)
```

Example calculation:

| Component           | Score | Weighted contribution |
| ------------------- | ----: | --------------------: |
| Keyword             |    80 |                    40 |
| Section             |    75 |                 18.75 |
| Format              |   100 |                    25 |
| **Final ATS score** |       |  **84/100 (rounded)** |

This scoring method is easy to understand, test and modify. The weights were chosen for this project, with more importance given to job-related skills. They are not based on a verified industry-wide ATS standard.

## AI Integration

The AI functionality is separated into `AI_Assistant.py`. The module uses the Google Gen AI SDK to communicate with Gemini. The model configured in the project source is `gemini-3.1-flash-lite`.

### Resume rewriting

The backend retrieves the resume and job description linked to an existing completed analysis. It passes them to the AI module along with the chosen style. The generated text is returned to the frontend and stored in `resume_versions`.

The combination of `analysis_id` and `style` is unique in the database. This prevents multiple saved versions of the same style for one analysis.

### Interview question generation

Gemini is instructed to return five questions in a structured JSON response:

- One introductory question
- Two technical questions
- One experience or project-based question
- One problem-solving question

The backend checks that the returned data contains exactly five non-empty question strings before starting the session.

### Interview answer evaluation

After the user answers all questions, the AI is asked to evaluate the answers using this rubric:

| Criterion                     |   Marks |
| ----------------------------- | ------: |
| Technical or factual accuracy |      40 |
| Relevance to the question     |      30 |
| Clarity                       |      20 |
| Completeness                  |      10 |
| **Total**                     | **100** |

The returned score must be an integer from 0 to 100, and the feedback must contain text. The evaluation is AI-generated and may vary between attempts; it is not a professional hiring assessment.

The ATS score itself is calculated locally by Python. Gemini is only needed for the AI features, which helps keep the basic analysis logic independent from the external AI service.

## Database Design

PostgreSQL is used to store data in six main tables. Most records use UUIDs (Universally Unique Identifiers) as primary keys. Foreign keys connect related records and help maintain database consistency.

### Database tables

| Table              | Purpose                                      | Important columns                                                                                                                                                   |
| ------------------ | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `users`            | Stores user accounts                         | `id`, `email`, `password_hash`, `full_name`, `created_at`                                                                                                           |
| `resumes`          | Stores resume metadata and extracted content | `id`, `user_id`, `file_name`, `storage_key`, `mime_type`, `file_size`, `raw_text`, `ocr_used`                                                                       |
| `job_descriptions` | Stores job details                           | `id`, `user_id`, `title`, `company`, `description`                                                                                                                  |
| `analyses`         | Stores resume analysis results               | `id`, `user_id`, `resume_id`, `job_description_id`, `status`, `ats_score`, `keyword_score`, `section_score`, `format_score`, `matched_keywords`, `missing_keywords` |
| `resume_versions`  | Stores AI-rewritten resume content           | `id`, `analysis_id`, `style`, `content`, `created_at`                                                                                                               |
| `quiz_attempts`    | Stores mock interview sessions and results   | `id`, `user_id`, `resume_id`, `questions`, `score`, `feedback`, `created_at`, `completed_at`                                                                        |

The table above lists the main columns rather than every column in the schema. The complete definitions are available in `DATABASE/ARIA.sql`.

### Entity relationship diagram

```mermaid
erDiagram
    USERS ||--o{ RESUMES : owns
    USERS ||--o{ JOB_DESCRIPTIONS : creates
    USERS ||--o{ ANALYSES : runs
    USERS ||--o{ QUIZ_ATTEMPTS : attempts
    RESUMES ||--o{ ANALYSES : analyzed_in
    JOB_DESCRIPTIONS |o--o{ ANALYSES : referenced_by
    ANALYSES ||--o{ RESUME_VERSIONS : produces
    RESUMES |o--o{ QUIZ_ATTEMPTS : used_in
```

### Important database concepts used

- Primary keys uniquely identify records.
- Foreign keys link related tables.
- Unique constraints prevent duplicate email addresses and duplicate rewrite styles per analysis.
- `CHECK` constraints restrict score values to the range 0–100 and require positive resume file sizes.
- `JSONB` columns store keyword lists and interview questions without converting them into separate tables.
- Timestamp columns record creation and completion times.
- Indexes support common lookups, such as retrieving a user's analysis history.
- Foreign key deletion rules help maintain relationships between records.

The database also defines `analysis_status` and `resume_style` as PostgreSQL enum types to restrict the allowed values for these fields.

## Project Structure

The main application files are organized as follows. Local environment files and generated files are not intended to be committed to GitHub.

```text
ARIA/
├── BACKEND/
│   ├── backend.py
│   ├── AI_Assistant.py
│   ├── SKILLS.py
│   ├── resume_checks.py
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .dockerignore
│
├── DATABASE/
│   └── ARIA.sql
│
├── frontend/
│   ├── img/
│   ├── ARIA.html
│   ├── ARIA.css
│   ├── ARIA.js
│   ├── ARIA_inputs.js
│   ├── login.html
│   ├── signup.html
│   ├── signin.css
│   ├── ARIA_login.js
│   ├── ATS_analysis.html
│   ├── ATS_analysis.js
│   ├── Resume_result.html
│   ├── Resume_result.js
│   ├── Resume_comparison.html
│   ├── Resume_comparison.js
│   ├── ARIA_Quiz.html
│   ├── QUIZ.js
│   ├── ARIA_Templates.html
│   ├── ARIA_Templates.js
│   ├── ARIA_Progress.html
│   ├── ARIA_Progress.js
│   ├── aboutus.html
│   └── Dockerfile
│
├── docker-compose.yml
├── .env.example
├── .gitignore
└── README.md
```

A private `.env` file must also be created in the root folder when setting up the application. The `screenshots/` folder can be added for documentation images.

### Main backend files

| File                 | Description                                                                                   |
| -------------------- | --------------------------------------------------------------------------------------------- |
| `backend.py`         | Main FastAPI application, authentication, file processing, API routes and database operations |
| `AI_Assistant.py`    | Gemini API integration, resume rewriting, interview generation and answer evaluation          |
| `SKILLS.py`          | Predefined skills and functions for skill extraction and keyword matching                     |
| `resume_checks.py`   | Functions for section detection and basic formatting checks                                   |
| `requirements.txt`   | Python libraries required by the backend                                                      |
| `ARIA.sql`           | PostgreSQL table definitions, constraints and indexes                                         |
| `docker-compose.yml` | Configuration for running all three Docker services                                           |

### Main frontend pages

| Page                     | Purpose                                          |
| ------------------------ | ------------------------------------------------ |
| `ARIA.html`              | Main page and resume submission workflow         |
| `login.html`             | Existing user login                              |
| `signup.html`            | New user registration                            |
| `ATS_analysis.html`      | ATS analysis interface                           |
| `Resume_result.html`     | Analysis results and resume rewriting interface  |
| `Resume_comparison.html` | Side-by-side resume comparison                   |
| `ARIA_Quiz.html`         | Mock interview interface                         |
| `ARIA_Templates.html`    | Resume builder and templates                     |
| `ARIA_Progress.html`     | Resume analysis and interview progress dashboard |
| `aboutus.html`           | Information about the project                    |

## API Endpoints

FastAPI automatically generates interactive API documentation at `http://127.0.0.1:8000/docs`. The following table lists the main routes used by ARIA (the Swagger documentation is the source of truth for the running version).

| Method | Endpoint                               | Description                                       | Login required |
| ------ | -------------------------------------- | ------------------------------------------------- | -------------- |
| GET    | `/`                                    | Checks whether the API is running                 | No             |
| GET    | `/HOME`                                | Checks database connectivity                      | No             |
| POST   | `/signup`                              | Registers a user                                  | No             |
| POST   | `/login`                               | Authenticates a user and returns a JWT            | No             |
| GET    | `/me`                                  | Returns the current user's profile                | Yes            |
| POST   | `/resumes/upload`                      | Uploads a PDF or DOCX resume                      | Yes            |
| POST   | `/resumes/text`                        | Saves pasted resume text                          | Yes            |
| GET    | `/resumes`                             | Lists the current user's resumes                  | Yes            |
| GET    | `/resumes/{resume_id}`                 | Retrieves a specific owned resume                 | Yes            |
| POST   | `/job-descriptions`                    | Saves a job description                           | Yes            |
| POST   | `/job-descriptions/skills`             | Extracts recognized skills from a job description | Yes            |
| POST   | `/analyses`                            | Creates and scores a resume analysis              | Yes            |
| GET    | `/analyses`                            | Lists the current user's analyses                 | Yes            |
| POST   | `/analyses/{analysis_id}/rewrite`      | Generates or retrieves a rewritten resume         | Yes            |
| GET    | `/analyses/{analysis_id}/quiz-context` | Retrieves context for a mock interview            | Yes            |
| POST   | `/quizzes/start`                       | Generates questions and starts an interview       | Yes            |
| POST   | `/quizzes/{quiz_id}/submit`            | Evaluates submitted answers                       | Yes            |
| GET    | `/quizzes/stats`                       | Returns completed interview statistics            | Yes            |

### Example: Create an analysis

```http
POST /analyses
Authorization: Bearer <access_token>
Content-Type: application/json
```

```json
{
  "resume_id": "<resume-uuid>",
  "job_description_text": "Looking for a developer with Python, SQL and FastAPI skills."
}
```

The request should include either `job_description_text` or `job_description_id`, not both. A successful response contains the analysis ID, status, matched and missing keywords and the calculated scores.

To test protected routes in Swagger UI, first log in using `/login`, copy the returned access token, click **Authorize** and paste the token. Do not include an extra `Bearer` prefix in Swagger's token field.

## Installation and Setup

Docker Compose is the recommended way to run ARIA locally. It avoids having to separately install and configure the backend libraries, Nginx and PostgreSQL on the host machine.

### Prerequisites

- Docker Desktop or Docker Engine with the Docker Compose plugin
- Git, if downloading the project by cloning the repository
- A web browser
- A Google Gemini API key for the AI-based features
- An editor such as Visual Studio Code (optional)
- An internet connection to download Docker images and use Gemini

### Step 1: Get the project

Clone the repository using its actual GitHub URL, or download and extract the source code from GitHub.

```bash
git clone <your-repository-url>
cd ARIA
```

The URL above is a placeholder. Replace it with the URL of the repository. Run all Docker Compose commands from the project root, where `docker-compose.yml` is located.

### Step 2: Configure environment variables

Create a `.env` file in the main ARIA folder. If the repository includes `.env.example`, copy it first.

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

On Linux or macOS:

```bash
cp .env.example .env
```

The `.env` file should contain values for:

```dotenv
POSTGRES_PASSWORD=replace_with_your_database_password
SECRET_KEY=replace_with_a_long_random_secret
GEMINI_API_KEY=replace_with_your_gemini_api_key
```

| Variable            | Purpose                                          |
| ------------------- | ------------------------------------------------ |
| `POSTGRES_PASSWORD` | Password for the PostgreSQL container            |
| `SECRET_KEY`        | Secret used to sign and verify JWT access tokens |
| `GEMINI_API_KEY`    | API key used by the backend to access Gemini     |

Replace every placeholder with your own value. A Gemini key can be created through Google AI Studio: <https://aistudio.google.com/apikey>. To avoid connection-string escaping issues with the current Compose configuration, use a strong randomly generated database password containing URL-safe characters, or properly encode it in the database URL.

Docker Compose sets `ARIA_DATABASE_URL` automatically using the database service name and database password. It also specifies the backend upload directory. There is no need to use the host PostgreSQL address inside the backend container.

**Never commit the real `.env` file, API keys or passwords to GitHub.** The `.env.example` file should only contain placeholder values.

### Step 3: Validate the configuration

Start Docker Desktop, then run:

```bash
docker compose config --quiet
```

If the command finishes successfully without an error, the Compose configuration is valid.

### Step 4: Build and start the application

```bash
docker compose up -d --build
```

This builds the backend and frontend images, starts the database and launches the application containers. The first build may take longer because Docker needs to download the required images and install Python libraries.

Check the running services:

```bash
docker compose ps
```

The `frontend`, `backend` and `database` services should be running, and the database should report a healthy status once initialized.

### Step 5: Open ARIA

| Service                     | Address                             |
| --------------------------- | ----------------------------------- |
| ARIA homepage               | <http://127.0.0.1:5500/ARIA.html>   |
| Registration page           | <http://127.0.0.1:5500/signup.html> |
| Login page                  | <http://127.0.0.1:5500/login.html>  |
| FastAPI documentation       | <http://127.0.0.1:8000/docs>        |
| Database connectivity check | <http://127.0.0.1:8000/HOME>        |

The database connectivity endpoint should return:

```json
{
  "status": "ok",
  "database": "connected"
}
```

Create a new account on a fresh installation and log in. The Docker database is separate from any PostgreSQL database previously created outside Docker.

### Step 6: Verify the database (optional)

Run the following command to list the database tables:

```bash
docker compose exec database psql -U postgres -d aria -c "\dt"
```

Alternatively, use pgAdmin with the following connection settings:

| Setting  | Value                                      |
| -------- | ------------------------------------------ |
| Host     | `127.0.0.1`                                |
| Port     | `5433`                                     |
| Database | `aria`                                     |
| Username | `postgres`                                 |
| Password | The value of `POSTGRES_PASSWORD` in `.env` |

The SQL file is mounted into PostgreSQL's initialization directory. PostgreSQL executes it when initializing a new, empty database volume. Editing `ARIA.sql` later will not automatically change an already initialized database; apply schema changes separately when needed.

## Running and Maintaining the Project

### Useful Docker commands

| Command                                  | Purpose                                                    |
| ---------------------------------------- | ---------------------------------------------------------- |
| `docker compose up -d`                   | Starts the services in the background                      |
| `docker compose up -d --build`           | Rebuilds images as needed and starts services              |
| `docker compose ps`                      | Shows container status                                     |
| `docker compose logs -f backend`         | Displays live backend logs                                 |
| `docker compose logs --tail 50 frontend` | Displays recent frontend logs                              |
| `docker compose restart backend`         | Restarts the backend container                             |
| `docker compose down`                    | Stops and removes containers while retaining named volumes |

### Editing the frontend

During development, the frontend service uses a read-only bind mount in `docker-compose.yml`:

```yaml
frontend:
  build: ./frontend
  ports:
    - "127.0.0.1:5500:80"
  volumes:
    - ./frontend:/usr/share/nginx/html:ro
  depends_on:
    - backend
```

The bind mount allows Nginx to read the local frontend files directly. Changes to HTML, CSS or JavaScript can normally be seen after saving the file and refreshing the browser, without rebuilding the frontend image.

If the Compose configuration itself has been changed, recreate the frontend container:

```bash
docker compose up -d --force-recreate --no-deps frontend
```

Backend Python code is copied into its Docker image, so changes to Python files or `requirements.txt` require rebuilding the backend with the current setup:

```bash
docker compose up -d --build backend
```

### Data persistence

Two named Docker volumes are configured:

- `postgres_data` stores the PostgreSQL database files.
- `resume_uploads` stores the actual uploaded resume documents.

These volumes are designed to retain data when the containers are removed and recreated using normal Compose commands. They are local to the machine running Docker and are not automatically uploaded to GitHub.

To verify persistence, create an account, complete an analysis, run `docker compose down` followed by `docker compose up -d`, then log back in and check the existing results.

**Warning:** `docker compose down -v` removes the named volumes and can permanently delete the stored database records and uploaded resumes. Do not use it unless you intentionally want to reset the application and have backed up any important data.

## Security and Privacy

ARIA includes basic security practices suitable for a local college project:

- Passwords are hashed with bcrypt instead of stored in plain text.
- Login tokens are signed using JWT with the HS256 algorithm and expire after 60 minutes.
- Protected endpoints verify the token before processing the request.
- User-owned records are retrieved using both the record ID and the authenticated user ID.
- Parameterized SQL queries are used for database operations involving user input.
- Resume upload validation checks file types, file size, file signatures and whether text can be extracted.
- Environment variables keep database credentials and the Gemini API key separate from source code.
- Docker ports are bound to the local loopback address in the current Compose setup.

The browser stores the access token locally for authenticated requests. This is convenient for a student project, but it would need additional protection against cross-site scripting and token theft before a public production deployment.

Resumes may contain sensitive personal information. The application stores extracted resume text and sends relevant content to Gemini when AI rewriting or interview generation is requested. Use sample resumes for public demonstrations and avoid uploading documents containing sensitive information without permission. Review the AI provider's data handling terms before using real candidate data.

The root `.gitignore` should exclude `.env`, Python virtual environments, cache directories, uploaded resumes and database backups. Backend build files should also exclude private files and unnecessary local data using `.dockerignore`.

## Testing

The following manual test cases can be used to verify the main features. They also provide a useful checklist before demonstrating the project or publishing a new version.

| Test case                                          | Expected result                                                     |
| -------------------------------------------------- | ------------------------------------------------------------------- |
| Register with a new email and valid password       | Account is created                                                  |
| Register with an already registered email          | Duplicate email is rejected                                         |
| Log in with valid credentials                      | Access token is returned and the user can access protected features |
| Log in with an incorrect password                  | Login is rejected                                                   |
| Call a protected endpoint without a valid token    | Request is rejected                                                 |
| Upload a valid text-based PDF or DOCX              | Text is extracted and the resume is saved                           |
| Upload an empty or unsupported file                | A validation error is shown                                         |
| Upload a resume larger than 5 MB                   | File is rejected                                                    |
| Paste valid resume and job description text        | Analysis completes and returns scores                               |
| Analyse a resume with known missing skills         | Missing keyword list reflects those skills                          |
| Access another user's resume ID                    | Request is rejected or the record is reported as not found          |
| Generate a valid AI rewrite                        | Rewritten content is displayed and saved                            |
| Compare two resumes using the same job description | Both scores are displayed for comparison                            |
| Fill in the resume builder                         | Preview updates and browser print is available                      |
| Start a mock interview                             | Five questions are generated                                        |
| Submit all interview answers                       | Score and feedback are returned                                     |
| Open the progress dashboard                        | Previous results and statistics are displayed                       |
| Stop and restart the Docker services               | Existing data remains available if volumes are preserved            |

The project can be tested using the browser for user-facing features, Swagger UI for individual backend routes and pgAdmin or `psql` for verifying stored records. This table describes expected behavior, not an automated test report or a claim that every test has been independently executed.

## Screenshots

The following section is reserved for screenshots of the actual running application. To add them, create a `screenshots` folder in the project root and save screenshots using the filenames below. Then remove the surrounding HTML comment markers to display the images on GitHub.

## Troubleshooting

| Problem                                | What to check                                                                                     |
| -------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Homepage does not open                 | Check Docker Desktop, `docker compose ps` and the port 5500 URL                                   |
| Port 5500 or 8000 is already in use    | Stop the old VS Code Live Server or locally running Uvicorn process before starting Docker        |
| Frontend edits do not appear           | Verify the bind mount, save the correct file and perform a hard refresh (`Ctrl + F5`)             |
| Sign-in opens an outdated page         | Check the homepage anchor's `href`, the destination URL and browser caching                       |
| Backend cannot connect to the database | Check the database service health, environment variables and backend logs                         |
| Login fails after switching to Docker  | Register in the Docker database if the account only exists in the local Windows database          |
| API returns 401                        | Log in again and check that the Authorization header contains a valid token                       |
| Upload returns 400 or 422              | Check the actual file type, size and whether the document contains extractable text               |
| AI features fail                       | Verify the Gemini key, network connection, model availability and API quota; inspect backend logs |
| SQL changes are not applied            | Remember that the initialization script runs only when the database volume is first created       |

For backend errors, the most useful starting command is:

```bash
docker compose logs --tail 100 backend
```

## Current Limitations

ARIA is a college-level project and is intended to demonstrate practical resume analysis and full-stack development. There are still several limitations in the current implementation.

- The ATS score is based on predefined rules and does not reproduce the scoring methods of commercial ATS products.
- Keyword matching depends on the skill list and exact text patterns. Synonyms, abbreviations and differently written skill names may not always be recognized.
- A detected keyword does not prove that the user has practical knowledge of that skill.
- Scanned PDFs and images that require Optical Character Recognition (OCR) are not currently supported.
- Complex PDF layouts may not preserve the correct reading order during text extraction.
- Formatting checks are based on extracted text, not visual page layout.
- Interview answers are typed; speech recognition, voice evaluation and video interviews are not implemented.
- Gemini requires internet access and a valid API key, and its output may contain errors or vary between requests.
- AI-generated resume content and feedback require human review.
- The current Docker configuration is intended for local development, not public production hosting.
- User account management and production-level security features are limited compared with a complete commercial application.

## Future Improvements

Some features that could be added in future versions are:

- OCR support for scanned resumes and images.
- Better skill matching using aliases, synonyms and semantic similarity.
- More detailed resume formatting checks, including page layout and readability.
- More interview questions and configurable difficulty levels.
- Voice-based interviews using speech-to-text and text-to-speech.
- More detailed career progress reports and personalized learning recommendations.
- Password reset, email verification and improved session management.
- Resume and account deletion controls with clearer privacy settings.
- Automated unit and integration tests.
- Deployment with HTTPS, stronger security controls and database backup procedures.

These are proposed improvements, not features that are already implemented.

## What I Learned

Building ARIA helped me understand the difference between writing individual programs and connecting them to build a complete application.

I learned how JavaScript can send user input and files to a Python backend using HTTP requests, how FastAPI handles routes and validation, and how SQL queries can store and retrieve information from PostgreSQL. I also learned why authentication and ownership checks are important when different users are storing personal information in the same database.

Working on the resume analysis module helped me apply Python concepts such as regular expressions, sets, functions and conditional logic to a practical problem. Integrating Gemini gave me experience with external APIs, prompt design and validating AI-generated responses before using them in the application.

Docker was another important part of the project. Running the frontend, backend and database in separate containers helped me understand service communication, ports, volumes, environment variables and how the application can be started in a more consistent way.

The project also involved debugging issues such as incorrect file uploads, authentication errors, frontend navigation and Docker file synchronization. Solving these issues helped me understand how the different layers depend on each other.

## Conclusion

ARIA is an attempt to make resume preparation and interview practice more accessible, particularly for students and freshers. It combines a straightforward ATS-style scoring method with AI-assisted rewriting, resume templates, comparison and interview practice in a single web application.

The main goal of this project was not to create a replacement for an actual recruitment system, but to build a useful full-stack application and gain practical experience in software development, database management, AI integration and containerization.

This project can be improved further as the scoring methods, document processing and AI features become more advanced.

## Author

<!-- Add your name, course, college and GitHub profile here before publishing, if you want to include them. -->

Developed as a college project for learning and demonstrating full-stack web development and AI integration.
