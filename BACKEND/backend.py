import os
from typing import Optional
from dotenv import load_dotenv
from fastapi import FastAPI
from sqlalchemy import create_engine, text
from pydantic import BaseModel
from fastapi import HTTPException
import bcrypt
import jwt
from datetime import datetime, timedelta, timezone
from fastapi import Depends
from fastapi.security import HTTPBearer
from fastapi.middleware.cors import CORSMiddleware
from fastapi import UploadFile, File
import uuid
import io
import pdfplumber
import docx
from SKILLS import match_skills, extract_skills
from resume_checks import check_sections, check_format
import json
from AI_Assistant import (
    rewrite_resume,
    generate_questions,
    evaluate_answers,
    analyze_resume_ai,
    compare_resumes_ai,
    generate_progress_insights
)

load_dotenv()
ARIA_database = os.getenv("ARIA_DATABASE_URL")
SECRET_KEY = os.getenv("SECRET_KEY")

engine = create_engine(ARIA_database)
app = FastAPI()

UPLOAD_DIR = os.getenv("UPLOAD_DIR") or os.path.join(
    os.path.dirname(os.path.abspath(__file__)),
    "uploads"
)

os.makedirs(UPLOAD_DIR, exist_ok=True)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5500",
        "http://localhost:5500"
    ],
    allow_methods=["*"],
    allow_headers=["*"]
)


@app.get("/")
def first():
    return {"message": "ARIA API is running"}


@app.get("/HOME")
def second():
    with engine.connect() as conn:
        conn.execute(text("SELECT 1"))
    return {"status": "ok", "database": "connected"}


class signup_request(BaseModel):
    email: str
    password: str
    full_name: Optional[str] = None


@app.post("/signup")
def signup(data: signup_request):
    email = data.email.strip().lower()
    password = data.password

    if len(password) < 8:
        raise HTTPException(
            status_code=400,
            detail="password must be atleast 8 characters long"
        )

    if len(password.encode("utf-8")) > 72:
        raise HTTPException(
            status_code=400,
            detail="password cannot exceed 72 bytes"
        )

    with engine.connect() as conn:
        result = conn.execute(
            text("SELECT id FROM users WHERE email = :email"),
            {"email": email}
        ).first()

        if result is not None:
            raise HTTPException(
                status_code=400,
                detail="email is already registered"
            )

        hashed_password = bcrypt.hashpw(
            password.encode("utf-8"),
            bcrypt.gensalt()
        ).decode("utf-8")

        result = conn.execute(
            text("""
                INSERT INTO users (email, password_hash, full_name)
                VALUES (:email, :hash, :name)
                RETURNING id
            """),
            {
                "email": email,
                "hash": hashed_password,
                "name": data.full_name
            }
        )
        user_id = result.scalar()
        conn.commit()

        return {
            "message": "Signup successful",
            "user_id": str(user_id)
        }


class loginRequest(BaseModel):
    email: str
    password: str


@app.post("/login")
def login(data: loginRequest):
    email = data.email.strip().lower()
    password = data.password

    if len(password.encode("utf-8")) > 72:
        raise HTTPException(
            status_code=401,
            detail="Invalid password or e-mail"
        )

    with engine.connect() as conn:
        result = conn.execute(
            text("SELECT id, password_hash FROM users WHERE email = :email"),
            {"email": email}
        ).first()

    if result is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    if not bcrypt.checkpw(
        password.encode("utf-8"),
        result.password_hash.encode("utf-8")
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    payload = {
        "sub": str(result.id),
        "exp": datetime.now(timezone.utc) + timedelta(minutes=60)
    }

    token = jwt.encode(
        payload,
        SECRET_KEY,
        algorithm="HS256"
    )

    return {
        "access_token": token,
        "token_type": "bearer"
    }


bearer_scheme = HTTPBearer()


def get_current_user(credentials=Depends(bearer_scheme)):
    token = credentials.credentials

    try:
        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=["HS256"]
        )
    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=401,
            detail="token has expired"
        )
    except jwt.InvalidTokenError:
        raise HTTPException(
            status_code=401,
            detail="Invalid token"
        )

    user_id = payload.get("sub")

    if not user_id:
        raise HTTPException(
            status_code=401,
            detail="invalid token :user ID missing"
        )

    with engine.connect() as conn:
        result = conn.execute(
            text("""
                SELECT id, email, full_name
                FROM users
                WHERE id = :id
            """),
            {"id": user_id}
        ).first()

    if result is None:
        raise HTTPException(
            status_code=401,
            detail="user not found"
        )

    return result


@app.get("/me")
def get_me(current_user=Depends(get_current_user)):
    return {
        "id": str(current_user.id),
        "email": current_user.email,
        "full_name": current_user.full_name
    }


def extract_pdf_text(file_bytes: bytes) -> str:
    with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
        pages_text = []

        for page in pdf.pages:
            pages_text.append(page.extract_text() or "")

    raw_text = "\n".join(pages_text)
    return raw_text.replace("\x00", "").strip()


def extract_docx_text(file_bytes: bytes) -> str:
    document = docx.Document(io.BytesIO(file_bytes))
    paragraphs = []

    for paragraph in document.paragraphs:
        paragraphs.append(paragraph.text)

    for table in document.tables:
        for row in table.rows:
            for cell in row.cells:
                paragraphs.append(cell.text)

    raw_text = "\n".join(paragraphs)
    return raw_text.replace("\x00", "").strip()


@app.post("/job-descriptions/upload")
async def upload_job_description(
    file: UploadFile = File(...),
    current_user=Depends(get_current_user)
):
    file_content = await file.read()

    if not file_content:
        raise HTTPException(
            status_code=400,
            detail="File is empty"
        )

    if len(file_content) > 5 * 1024 * 1024:
        raise HTTPException(
            status_code=400,
            detail="File size cannot exceed 5 MB"
        )

    filename = (file.filename or "").lower()

    if filename.endswith(".pdf"):
        if not file_content.startswith(b"%PDF"):
            raise HTTPException(
                status_code=400,
                detail="Invalid PDF file"
            )

    elif filename.endswith(".docx"):
        if not file_content.startswith(b"PK"):
            raise HTTPException(
                status_code=400,
                detail="Invalid DOCX file"
            )

    else:
        raise HTTPException(
            status_code=400,
            detail="Only PDF and DOCX files are allowed"
        )

    try:
        if filename.endswith(".pdf"):
            raw_text = extract_pdf_text(file_content)
        else:
            raw_text = extract_docx_text(file_content)

    except Exception:
        raise HTTPException(
            status_code=422,
            detail="Could not extract job description text"
        )

    if not raw_text.strip():
        raise HTTPException(
            status_code=422,
            detail="No text found in the file"
        )

    if len(raw_text) > 50000:
        raise HTTPException(
            status_code=400,
            detail="Job description is too long"
        )

    return {
        "file_name": file.filename,
        "raw_text": raw_text,
        "text_length": len(raw_text)
    }


@app.post("/resumes/upload")
async def upload_resume(
    file: UploadFile = File(...),
    current_user=Depends(get_current_user)
):
    file_content = await file.read()

    if not file_content:
        raise HTTPException(
            status_code=400,
            detail="File is empty"
        )

    Max_size = 5 * 1024 * 1024

    if len(file_content) > Max_size:
        raise HTTPException(
            status_code=400,
            detail="File size cannot exceed 5 MB"
        )

    original_filename = file.filename or ""
    filename = original_filename.lower()

    if filename.endswith(".pdf"):
        extension = ".pdf"
        mime_type = "application/pdf"

        if not file_content.startswith(b"%PDF"):
            raise HTTPException(
                status_code=400,
                detail="Invalid PDF file"
            )

    elif filename.endswith(".docx"):
        extension = ".docx"
        mime_type = (
            "application/vnd.openxmlformats-officedocument."
            "wordprocessingml.document"
        )

        if not file_content.startswith(b"PK"):
            raise HTTPException(
                status_code=400,
                detail="Invalid DOCX file"
            )

    else:
        raise HTTPException(
            status_code=400,
            detail="Only PDF and DOCX files are allowed"
        )

    try:
        if extension == ".pdf":
            raw_text = extract_pdf_text(file_content)
        elif extension == ".docx":
            raw_text = extract_docx_text(file_content)

    except Exception:
        raise HTTPException(
            status_code=422,
            detail="Could not extract text from the uploaded file"
        )

    if not raw_text:
        raise HTTPException(
            status_code=422,
            detail="Could not read text from this file. The PDF may be scanned."
        )

    if len(raw_text) > 50000:
        raise HTTPException(
            status_code=400,
            detail="Resume text cannot exceed 50000 characters"
        )

    ocr_used = False
    storage_key = str(uuid.uuid4()) + extension
    file_path = os.path.join(UPLOAD_DIR, storage_key)

    try:
        with open(file_path, "wb") as f:
            f.write(file_content)

        with engine.connect() as conn:
            result = conn.execute(
                text("""
                    INSERT INTO resumes
                    (user_id, file_name, storage_key,
                     mime_type, file_size, raw_text, ocr_used)
                    VALUES
                    (:user_id, :file_name, :storage_key,
                     :mime_type, :file_size, :raw_text, :ocr_used)
                    RETURNING id
                """),
                {
                    "user_id": current_user.id,
                    "file_name": original_filename,
                    "storage_key": storage_key,
                    "mime_type": mime_type,
                    "file_size": len(file_content),
                    "raw_text": raw_text,
                    "ocr_used": ocr_used
                }
            )

            resume_id = result.scalar()
            conn.commit()

    except Exception:
        if os.path.exists(file_path):
            os.remove(file_path)
        raise

    return {
        "resume_id": str(resume_id),
        "file_name": original_filename,
        "text_length": len(raw_text),
        "text_preview": raw_text[:300]
    }


@app.get("/resumes")
def get_resumes(current_user=Depends(get_current_user)):
    with engine.connect() as conn:
        result = conn.execute(
            text("""
                SELECT id, file_name, file_size, created_at
                FROM resumes
                WHERE user_id = :uid
                ORDER BY created_at DESC
            """),
            {"uid": current_user.id}
        ).fetchall()

    return [
        {
            "id": str(row.id),
            "file_name": row.file_name,
            "file_size": row.file_size,
            "created_at": row.created_at
        }
        for row in result
    ]


@app.get("/resumes/{resume_id}")
def get_resume(
    resume_id: uuid.UUID,
    current_user=Depends(get_current_user)
):
    with engine.connect() as conn:
        result = conn.execute(
            text("""
                SELECT id, file_name, file_size, raw_text, created_at
                FROM resumes
                WHERE id = :resume_id
                AND user_id = :uid
            """),
            {
                "resume_id": resume_id,
                "uid": current_user.id
            }
        ).first()

    if result is None:
        raise HTTPException(
            status_code=404,
            detail="Resume not found"
        )

    return {
        "id": str(result.id),
        "file_name": result.file_name,
        "file_size": result.file_size,
        "raw_text": result.raw_text,
        "created_at": result.created_at
    }


class ResumeTextRequest(BaseModel):
    text: str


class JobDescriptionRequest(BaseModel):
    title: str
    description: str
    company: Optional[str] = None


@app.post("/resumes/text")
def save_resume_text(
    data: ResumeTextRequest,
    current_user=Depends(get_current_user)
):
    raw_text = data.text.replace("\x00", "").strip()

    if not raw_text:
        raise HTTPException(
            status_code=400,
            detail="Resume text cannot be empty"
        )

    if len(raw_text) > 50000:
        raise HTTPException(
            status_code=400,
            detail="Resume text cannot exceed 50000 characters"
        )

    storage_key = "pasted"
    file_name = "pasted-text"
    mime_type = "text/plain"
    file_size = len(raw_text.encode("utf-8"))
    ocr_used = False

    with engine.connect() as conn:
        result = conn.execute(
            text("""
                INSERT INTO resumes
                (user_id, file_name, storage_key,
                 mime_type, file_size, raw_text, ocr_used)
                VALUES
                (:user_id, :file_name, :storage_key,
                 :mime_type, :file_size, :raw_text, :ocr_used)
                RETURNING id
            """),
            {
                "user_id": current_user.id,
                "file_name": file_name,
                "storage_key": storage_key,
                "mime_type": mime_type,
                "file_size": file_size,
                "raw_text": raw_text,
                "ocr_used": ocr_used
            }
        )

        resume_id = result.scalar()
        conn.commit()

    return {
        "resume_id": str(resume_id),
        "file_name": file_name,
        "text_length": len(raw_text),
        "text_preview": raw_text[:300]
    }


@app.post("/job-descriptions")
def create_job_description(
    data: JobDescriptionRequest,
    current_user=Depends(get_current_user)
):
    title = data.title.replace("\x00", "").strip()
    description = data.description.replace("\x00", "").strip()

    company = (
        data.company.replace("\x00", "").strip() or None
        if data.company is not None else None
    )

    if not title:
        raise HTTPException(
            status_code=400,
            detail="Job title cannot be empty"
        )

    if not description:
        raise HTTPException(
            status_code=400,
            detail="Job description cannot be empty"
        )

    if len(description) > 50000:
        raise HTTPException(
            status_code=400,
            detail="Job description cannot exceed 50000 characters"
        )

    with engine.connect() as conn:
        result = conn.execute(
            text("""
                INSERT INTO job_descriptions
                (user_id, title, company, description)
                VALUES
                (:user_id, :title, :company, :description)
                RETURNING id
            """),
            {
                "user_id": current_user.id,
                "title": title,
                "company": company,
                "description": description
            }
        )

        job_id = result.scalar()
        conn.commit()

    return {
        "job_description_id": str(job_id),
        "title": title,
        "company": company,
        "description_length": len(description)
    }


class Analysis_request(BaseModel):
    resume_id: uuid.UUID
    job_description_id: Optional[uuid.UUID] = None
    job_description_text: Optional[str] = None
    use_ai: bool = False


@app.post("/analyses")
def create_analysis(
    data: Analysis_request,
    current_user=Depends(get_current_user)
):
    job_text = (data.job_description_text or "").replace("\x00", "").strip()

    if (data.job_description_id is None) == (not bool(job_text)):
        raise HTTPException(
            status_code=400,
            detail="Provide either job description ID or pasted text"
        )

    if len(job_text) > 50000:
        raise HTTPException(
            status_code=400,
            detail="Job description is too long"
        )

    # Step 1: Fetch resume and job description
    with engine.begin() as conn:
        resume = conn.execute(
            text("""
                SELECT raw_text FROM resumes
                WHERE id = :id AND user_id = :uid
            """),
            {
                "id": data.resume_id,
                "uid": current_user.id
            }
        ).first()

        if resume is None:
            raise HTTPException(
                status_code=404,
                detail="Resume not found"
            )

        resume_text = resume.raw_text

        if not resume_text or not resume_text.strip():
            raise HTTPException(
                status_code=400,
                detail="Resume text is empty"
            )

        if data.job_description_id is not None:
            job = conn.execute(
                text("""
                    SELECT description FROM job_descriptions
                    WHERE id = :id AND user_id = :uid
                """),
                {
                    "id": data.job_description_id,
                    "uid": current_user.id
                }
            ).first()

            if job is None:
                raise HTTPException(
                    status_code=404,
                    detail="Job description not found"
                )

            job_description = job.description
            job_id = data.job_description_id

        else:
            job_description = job_text

            job_id = conn.execute(
                text("""
                    INSERT INTO job_descriptions
                    (user_id, title, description)
                    VALUES (:uid, :title, :description)
                    RETURNING id
                """),
                {
                    "uid": current_user.id,
                    "title": "Pasted job description",
                    "description": job_text
                }
            ).scalar()

        # Step 2: Create analysis with processing status
        analysis_id = conn.execute(
            text("""
                INSERT INTO analyses
                (user_id, resume_id, job_description_id, status)
                VALUES (:uid, :rid, :jid, 'processing')
                RETURNING id
            """),
            {
                "uid": current_user.id,
                "rid": data.resume_id,
                "jid": job_id
            }
        ).scalar()

    # Step 3: Calculate scores
    try:
        skill_result = match_skills(
            resume_text,
            job_description
        )

        matched = skill_result["matched_keywords"]
        missing = skill_result["missing_keywords"]
        score = skill_result["keyword_score"]

        section_result = check_sections(resume_text)
        section_score = section_result["section_score"]

        format_result = check_format(resume_text)
        format_score = format_result["format_score"]

        # Calculate ATS score
        ats_score = round(
            (score * 0.50) +
            (section_score * 0.25) +
            (format_score * 0.25)
        )

        # AI-ENHANCED ANALYSIS
        ai_analysis = None
        ai_status = "not_requested"

        if data.use_ai:
            try:
                ai_analysis = analyze_resume_ai(
                    resume_text,
                    job_description,
                    missing
                )

                semantic_skills = [
                    item["skill"]
                    for item in ai_analysis["semantic_matches"]
                ]

                total_skills = len(matched) + len(missing)
                enhanced_matched = len(matched) + len(semantic_skills)

                if total_skills > 0:
                    enhanced_keyword_score = round(
                        (enhanced_matched / total_skills) * 100
                    )
                else:
                    enhanced_keyword_score = 0

                experience_score = ai_analysis["experience_score"]
                content_score = ai_analysis["content_score"]

                hybrid_ats_score = round(
                    (enhanced_keyword_score * 0.30) +
                    (section_score * 0.15) +
                    (format_score * 0.15) +
                    (experience_score * 0.25) +
                    (content_score * 0.15)
                )

                ai_analysis["semantic_keyword_score"] = enhanced_keyword_score
                ai_analysis["hybrid_ats_score"] = hybrid_ats_score

                ai_analysis["remaining_missing_keywords"] = [
                    skill for skill in missing
                    if skill not in semantic_skills
                ]

                ai_status = "completed"

            except Exception as error:
                print("AI analysis failed:", type(error).__name__)
                ai_analysis = None
                ai_status = "unavailable"

        # Step 4: Update analysis with results
                # Step 4: Update analysis with results

        with engine.begin() as conn:

            conn.execute(
                text("""
                    UPDATE analyses
                    SET keyword_score = :keyword_score,
                        section_score = :section_score,
                        format_score = :format_score,
                        ats_score = :ats_score,
                        matched_keywords = CAST(:matched AS JSONB),
                        missing_keywords = CAST(:missing AS JSONB),
                        suggestions = CAST(:ai_analysis AS JSONB),
                        status = 'completed',
                        error_message = NULL,
                        completed_at = NOW()
                    WHERE id = :id AND user_id = :uid
                """),
                {
                    "keyword_score": score,
                    "section_score": section_score,
                    "format_score": format_score,
                    "ats_score": ats_score,

                    "matched": json.dumps(matched),

                    "missing": json.dumps(missing),

                    "ai_analysis": (
                        json.dumps(ai_analysis)
                        if ai_analysis is not None
                        else None
                    ),

                    "id": analysis_id,
                    "uid": current_user.id
                }
            )

        # Step 5: Return results
        return {
            "analysis_id": str(analysis_id),
            "status": "completed",
            "matched_keywords": matched,
            "missing_keywords": missing,
            "keyword_score": score,
            "section_score": section_score,
            "format_score": format_score,
            "ats_score": ats_score,
            "ai_status": ai_status,
            "ai_analysis": ai_analysis
        }

    # Step 6: Handle failure
    except Exception as e:
        with engine.begin() as conn:
            conn.execute(
                text("""
                    UPDATE analyses
                    SET status = 'failed',
                        error_message = :error
                    WHERE id = :id AND user_id = :uid
                """),
                {
                    "error": str(e)[:500],
                    "id": analysis_id,
                    "uid": current_user.id
                }
            )

        raise HTTPException(
            status_code=500,
            detail="Analysis failed"
        ) from e


@app.get("/analyses")
def get_analyses(current_user=Depends(get_current_user)):
    with engine.connect() as conn:
        result = conn.execute(
            text("""
                SELECT id,
                       resume_id,
                       ats_score,
                       keyword_score,
                       section_score,
                       format_score,
                       status,
                       created_at
                FROM analyses
                WHERE user_id = :uid
                ORDER BY created_at DESC
            """),
            {"uid": current_user.id}
        ).fetchall()

    return [
        {
            "id": str(row.id),
            "resume_id": str(row.resume_id),
            "ats_score": row.ats_score,
            "keyword_score": row.keyword_score,
            "section_score": row.section_score,
            "format_score": row.format_score,
            "status": row.status,
            "created_at": row.created_at
        }
        for row in result
    ]


class RewriteRequest(BaseModel):
    style: str


@app.post("/analyses/{analysis_id}/rewrite")
def create_rewrite(
    analysis_id: uuid.UUID,
    data: RewriteRequest,
    current_user=Depends(get_current_user)
):
    style = data.style.strip().lower()

    if style not in ["casual", "professional", "punchy"]:
        raise HTTPException(
            status_code=400,
            detail="Invalid resume style"
        )

    with engine.connect() as conn:
        analysis = conn.execute(
            text("""
                SELECT
                    a.status,
                    r.raw_text,
                    j.description
                FROM analyses a
                JOIN resumes r
                    ON a.resume_id = r.id
                LEFT JOIN job_descriptions j
                    ON a.job_description_id = j.id
                WHERE a.id = :aid
                AND a.user_id = :uid
                AND r.user_id = :uid
            """),
            {
                "aid": analysis_id,
                "uid": current_user.id
            }
        ).first()

        if analysis is None:
            raise HTTPException(
                status_code=404,
                detail="Analysis not found"
            )

        if analysis.status != "completed":
            raise HTTPException(
                status_code=400,
                detail="Analysis is not completed"
            )

        existing = conn.execute(
            text("""
                SELECT id, content
                FROM resume_versions
                WHERE analysis_id = :aid
                AND style = CAST(:style AS resume_style)
            """),
            {
                "aid": analysis_id,
                "style": style
            }
        ).first()

        if existing is not None:
            return {
                "version_id": str(existing.id),
                "analysis_id": str(analysis_id),
                "style": style,
                "content": existing.content,
                "cached": True
            }

        resume_text = analysis.raw_text
        job_description = analysis.description or ""

    if not resume_text or not resume_text.strip():
        raise HTTPException(
            status_code=400,
            detail="Original resume is empty"
        )

    try:
        rewritten_resume = rewrite_resume(
            resume_text,
            job_description,
            style
        )

    except Exception:
        raise HTTPException(
            status_code=502,
            detail="AI resume generation failed. Please try again."
        )

    with engine.begin() as conn:
        result = conn.execute(
            text("""
                INSERT INTO resume_versions
                (analysis_id, style, content)
                VALUES
                (:aid, CAST(:style AS resume_style), :content)
                ON CONFLICT (analysis_id, style)
                DO NOTHING
                RETURNING id, content
            """),
            {
                "aid": analysis_id,
                "style": style,
                "content": rewritten_resume
            }
        ).first()

        cached = False

        if result is None:
            result = conn.execute(
                text("""
                    SELECT id, content
                    FROM resume_versions
                    WHERE analysis_id = :aid
                    AND style = CAST(:style AS resume_style)
                """),
                {
                    "aid": analysis_id,
                    "style": style
                }
            ).first()

            cached = True

    return {
        "version_id": str(result.id),
        "analysis_id": str(analysis_id),
        "style": style,
        "content": result.content,
        "cached": cached
    }


class JobSkillsRequest(BaseModel):
    job_description_text: str


@app.post("/job-descriptions/skills")
def get_job_skills(
    data: JobSkillsRequest,
    current_user=Depends(get_current_user)
):
    job_text = data.job_description_text.strip()

    if not job_text:
        raise HTTPException(
            status_code=400,
            detail="Job description cannot be empty"
        )

    if len(job_text) > 50000:
        raise HTTPException(
            status_code=400,
            detail="Job description is too long"
        )

    skills = sorted(extract_skills(job_text))

    return {
        "required_skills": skills,
        "total_skills": len(skills)
    }


class QuizRequest(BaseModel):
    resume_id: uuid.UUID
    job_description_text: str


@app.post("/quizzes/start")
def start_quiz(
    data: QuizRequest,
    current_user=Depends(get_current_user)
):
    job_text = data.job_description_text.strip()

    if not job_text or len(job_text) > 50000:
        raise HTTPException(
            status_code=400,
            detail="Invalid job description"
        )

    with engine.connect() as conn:
        resume = conn.execute(
            text("""
                SELECT raw_text
                FROM resumes
                WHERE id = :rid
                AND user_id = :uid
            """),
            {
                "rid": data.resume_id,
                "uid": current_user.id
            }
        ).first()

    if resume is None:
        raise HTTPException(
            status_code=404,
            detail="Resume not found"
        )

    if not resume.raw_text or not resume.raw_text.strip():
        raise HTTPException(
            status_code=400,
            detail="Resume is empty"
        )

    try:
        questions = generate_questions(
            resume.raw_text,
            job_text
        )

    except Exception:
        raise HTTPException(
            status_code=502,
            detail="Could not generate interview questions"
        )

    with engine.begin() as conn:
        quiz_id = conn.execute(
            text("""
                INSERT INTO quiz_attempts
                (user_id, resume_id, questions)
                VALUES
                (:uid, :rid, CAST(:questions AS JSONB))
                RETURNING id
            """),
            {
                "uid": current_user.id,
                "rid": data.resume_id,
                "questions": json.dumps(questions)
            }
        ).scalar()

    return {
        "quiz_id": str(quiz_id),
        "questions": questions
    }


class QuizAnswerRequest(BaseModel):
    answers: list[str]


@app.post("/quizzes/{quiz_id}/submit")
def submit_quiz(
    quiz_id: uuid.UUID,
    data: QuizAnswerRequest,
    current_user=Depends(get_current_user)
):
    with engine.connect() as conn:
        quiz = conn.execute(
            text("""
                SELECT questions, score, feedback
                FROM quiz_attempts
                WHERE id = :qid
                AND user_id = :uid
            """),
            {
                "qid": quiz_id,
                "uid": current_user.id
            }
        ).first()

    if quiz is None:
        raise HTTPException(
            status_code=404,
            detail="Quiz not found"
        )

    # Return saved result if already evaluated
    if quiz.score is not None:
        return {
            "score": quiz.score,
            "feedback": quiz.feedback
        }

    if len(data.answers) != len(quiz.questions):
        raise HTTPException(
            status_code=400,
            detail="Answer all questions"
        )

    for answer in data.answers:
        if not answer.strip() or len(answer) > 5000:
            raise HTTPException(
                status_code=400,
                detail="Answers must contain 1 to 5000 characters"
            )

    try:
        result = evaluate_answers(
            quiz.questions,
            data.answers
        )

    except Exception:
        raise HTTPException(
            status_code=502,
            detail="AI evaluation failed. Please try again."
        )

    with engine.begin() as conn:
        updated = conn.execute(
            text("""
                UPDATE quiz_attempts
                SET score = :score,
                    feedback = :feedback,
                    completed_at = NOW()
                WHERE id = :qid
                AND user_id = :uid
                AND score IS NULL
                RETURNING score, feedback
            """),
            {
                "score": result["score"],
                "feedback": result["feedback"],
                "qid": quiz_id,
                "uid": current_user.id
            }
        ).first()

        if updated is None:
            raise HTTPException(
                status_code=409,
                detail="Quiz already evaluated. Submit again to load the saved result."
            )

    return result


@app.get("/quizzes/stats")
def quiz_statistics(
    current_user=Depends(get_current_user)
):
    with engine.connect() as conn:
        result = conn.execute(
            text("""
                SELECT
                    COUNT(score) AS total_quizzes,
                    COALESCE(AVG(score), 0) AS average_score
                FROM quiz_attempts
                WHERE user_id = :uid
                AND completed_at IS NOT NULL
            """),
            {"uid": current_user.id}
        ).first()

    return {
        "total_quizzes": result.total_quizzes,
        "average_score": round(
            float(result.average_score), 2
        )
    }


@app.get("/analyses/{analysis_id}/quiz-context")
def get_quiz_context(
    analysis_id: uuid.UUID,
    current_user=Depends(get_current_user)
):
    with engine.connect() as conn:
        result = conn.execute(
            text("""
                SELECT
                    a.resume_id,
                    j.description
                FROM analyses a
                JOIN resumes r
                    ON a.resume_id = r.id
                JOIN job_descriptions j
                    ON a.job_description_id = j.id
                WHERE a.id = :aid
                AND a.user_id = :uid
                AND r.user_id = :uid
                AND j.user_id = :uid
                AND a.status = 'completed'
            """),
            {
                "aid": analysis_id,
                "uid": current_user.id
            }
        ).first()

    if result is None:
        raise HTTPException(
            status_code=404,
            detail="Saved resume or job description not found"
        )

    return {
        "resume_id": str(result.resume_id),
        "job_description_text": result.description
    }
class ResumeComparisonRequest(BaseModel):

    analysis_id1: uuid.UUID

    analysis_id2: uuid.UUID
    
@app.post("/resumes/compare-ai")

def compare_resume_analysis(
    data: ResumeComparisonRequest,
    current_user=Depends(get_current_user)
):

    if data.analysis_id1 == data.analysis_id2:

        raise HTTPException(
            status_code=400,
            detail="Provide two different analyses"
        )

    analyses = []

    # STEP 1: FETCH BOTH ANALYSES

    with engine.connect() as conn:

        for analysis_id in [
            data.analysis_id1,
            data.analysis_id2
        ]:

            result = conn.execute(
                text("""
                    SELECT
                        a.ats_score,
                        a.job_description_id,
                        r.raw_text,
                        j.description

                    FROM analyses a

                    JOIN resumes r
                        ON a.resume_id = r.id

                    JOIN job_descriptions j
                        ON a.job_description_id = j.id

                    WHERE a.id = :aid
                    AND a.user_id = :uid
                    AND r.user_id = :uid
                    AND j.user_id = :uid
                    AND a.status = 'completed'
                """),
                {
                    "aid": analysis_id,
                    "uid": current_user.id
                }
            ).first()

            if result is None:

                raise HTTPException(
                    status_code=404,
                    detail="Completed analysis not found"
                )

            analyses.append(result)


    # STEP 2: SEPARATE BOTH ANALYSES

    first = analyses[0]

    second = analyses[1]


    # STEP 3: VERIFY COMMON JOB DESCRIPTION

    if first.job_description_id != second.job_description_id:

        raise HTTPException(
            status_code=400,
            detail="Both resumes must use the same job description"
        )


    # STEP 4: SEND DATA TO GEMINI

    try:

        comparison = compare_resumes_ai(

            first.raw_text,

            second.raw_text,

            first.description,

            first.ats_score,

            second.ats_score

        )

    except Exception as error:

        print(
            "AI comparison failed:",
            type(error).__name__
        )

        raise HTTPException(
            status_code=502,
            detail="AI comparison is currently unavailable"
        )


    # STEP 5: RETURN COMPARISON

    return {

        "status": "completed",

        "resume1_score": first.ats_score,

        "resume2_score": second.ats_score,

        "ai_comparison": comparison

    }
    
    # ==================================================
# AI PROGRESS INSIGHTS
# ==================================================

@app.post("/progress/insights")

def get_progress_insights(
    current_user=Depends(get_current_user)
):

    # STEP 1: RETRIEVE PREVIOUS ANALYSES

    with engine.connect() as conn:

        analyses = conn.execute(
            text("""
                SELECT
                    resume_id,
                    job_description_id,
                    ats_score,
                    keyword_score,
                    section_score,
                    format_score,
                    matched_keywords,
                    missing_keywords,
                    suggestions,
                    created_at

                FROM analyses

                WHERE user_id = :uid
                AND status = 'completed'
                AND ats_score IS NOT NULL

                ORDER BY created_at DESC

                LIMIT 10
            """),
            {
                "uid": current_user.id
            }
        ).fetchall()


        # STEP 2: RETRIEVE MOCK INTERVIEW HISTORY

        quizzes = conn.execute(
            text("""
                SELECT
                    score,
                    feedback,
                    completed_at

                FROM quiz_attempts

                WHERE user_id = :uid
                AND score IS NOT NULL
                AND completed_at IS NOT NULL

                ORDER BY completed_at DESC

                LIMIT 5
            """),
            {
                "uid": current_user.id
            }
        ).fetchall()


    # STEP 3: CHECK WHETHER DATA EXISTS

    if not analyses and not quizzes:

        return {
            "status": "empty",
            "message": (
                "Complete a resume analysis or mock "
                "interview to generate AI insights."
            ),
            "insights": None
        }


    # STEP 4: PREPARE ANALYSIS HISTORY

    analysis_history = []

    job_groups = {}

    resume_groups = {}

    for row in analyses:

        job_group = None

        if row.job_description_id is not None:

            job_group = job_groups.setdefault(
                row.job_description_id,
                len(job_groups) + 1
            )

        resume_group = resume_groups.setdefault(
            row.resume_id,
            len(resume_groups) + 1
        )

        record = {

            "resume_group": resume_group,

            "job_group": job_group,

            "date": row.created_at.isoformat(),

            "ats_score": row.ats_score,

            "keyword_score": row.keyword_score,

            "section_score": row.section_score,

            "format_score": row.format_score,

            "matched_keywords":
                row.matched_keywords or [],

            "missing_keywords":
                row.missing_keywords or []
        }


        # INCLUDE HYBRID ATS RESULTS IF AVAILABLE

        if isinstance(row.suggestions, dict):

            record["hybrid_ats_score"] = (
                row.suggestions.get("hybrid_ats_score")
            )

            record["semantic_keyword_score"] = (
                row.suggestions.get(
                    "semantic_keyword_score"
                )
            )

            record["experience_score"] = (
                row.suggestions.get("experience_score")
            )

            record["content_score"] = (
                row.suggestions.get("content_score")
            )

            record["remaining_missing_keywords"] = (
                row.suggestions.get(
                    "remaining_missing_keywords",
                    []
                )
            )

        analysis_history.append(record)


    # STEP 5: PREPARE QUIZ HISTORY

    quiz_history = []

    for row in quizzes:

        quiz_history.append({

            "date": row.completed_at.isoformat(),

            "score": row.score,

            "feedback": (row.feedback or "")[:1500]

        })


    # STEP 6: GENERATE AI INSIGHTS

    try:

        insights = generate_progress_insights(
            analysis_history,
            quiz_history
        )

    except Exception as error:

        print(
            "AI progress analysis failed:",
            type(error).__name__
        )

        raise HTTPException(
            status_code=502,
            detail="AI progress insights are currently unavailable"
        )


    # STEP 7: RETURN RESULTS

    return {

        "status": "completed",

        "analyses_reviewed": len(analysis_history),

        "quizzes_reviewed": len(quiz_history),

        "insights": insights

    }