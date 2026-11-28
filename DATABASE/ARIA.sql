
CREATE TYPE analysis_status AS ENUM ('pending', 'processing', 'completed', 'failed');
CREATE TYPE resume_style    AS ENUM ('casual', 'professional', 'punchy');

CREATE TABLE users (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email         TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    full_name     TEXT,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE resumes (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    file_name   TEXT NOT NULL,
    storage_key TEXT NOT NULL,
    mime_type   TEXT NOT NULL,
    file_size   INTEGER NOT NULL CHECK (file_size > 0),
    raw_text    TEXT,
    ocr_used    BOOLEAN NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_resumes_user ON resumes(user_id, created_at DESC);

CREATE TABLE job_descriptions (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title        TEXT NOT NULL,
    company      TEXT,
    description  TEXT NOT NULL,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_jobs_user ON job_descriptions(user_id, created_at DESC);

CREATE TABLE analyses (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    resume_id           UUID NOT NULL REFERENCES resumes(id) ON DELETE CASCADE,
    job_description_id  UUID REFERENCES job_descriptions(id) ON DELETE SET NULL,
    status              analysis_status NOT NULL DEFAULT 'pending',
    ats_score           SMALLINT CHECK (ats_score BETWEEN 0 AND 100),
    keyword_score       SMALLINT CHECK (keyword_score BETWEEN 0 AND 100),
    format_score        SMALLINT CHECK (format_score BETWEEN 0 AND 100),
    section_score       SMALLINT CHECK (section_score BETWEEN 0 AND 100),
    matched_keywords    JSONB,
    missing_keywords    JSONB,
    suggestions         JSONB,
    error_message       TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    completed_at        TIMESTAMPTZ
);
CREATE INDEX idx_analyses_user   ON analyses(user_id, created_at DESC);
CREATE INDEX idx_analyses_resume ON analyses(resume_id);

-- The three AI-rewritten resumes (casual, professional, punchy) per analysis
CREATE TABLE resume_versions (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    analysis_id UUID NOT NULL REFERENCES analyses(id) ON DELETE CASCADE,
    style       resume_style NOT NULL,
    content     TEXT NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (analysis_id, style)   -- one version per style per analysis; also indexes analysis_id
);
CREATE TABLE IF NOT EXISTS quiz_attempts (

    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,

    resume_id UUID
        REFERENCES resumes(id) ON DELETE SET NULL,

    questions JSONB NOT NULL,

    score SMALLINT
        CHECK (score BETWEEN 0 AND 100),

    feedback TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    completed_at TIMESTAMPTZ
);
-- MOCK INTERVIEW TABLE

CREATE TABLE IF NOT EXISTS quiz_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,

    resume_id UUID
        REFERENCES resumes(id) ON DELETE SET NULL,

    questions JSONB NOT NULL,

    score SMALLINT CHECK (score BETWEEN 0 AND 100),

    feedback TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_quiz_attempts_user
ON quiz_attempts(user_id, created_at DESC);