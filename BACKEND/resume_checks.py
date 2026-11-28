import re 

def check_sections(resume_text):
    sections = {
        "Education":["education","academic qualification"],
        "Experience":["experience","work experience","internship"],
        "Skills":["skills","technical skills"],
        "Projects":["projects","personal projects"]
    }
    
    found_sections=[]
    missing_sections=[]
    
    for section , headings in sections.items():
        found = False
        
        for heading in headings:
            pattern = (
    r"^[ \t]*"
    + re.escape(heading)
    + r"(?:[ \t]*$|[ \t]*[:\-][ \t]*.*$)"
)
            
            if re.search(pattern, resume_text, re.IGNORECASE | re.MULTILINE):
                found=True
                break
            
        if found:
            found_sections.append(section)
        else:
            missing_sections.append(section)
        
    score = len(found_sections)*25
    
    return{
        "section_score":score,
        "found_sections":found_sections,
        "missing_sections":missing_sections
    }
    
def check_format(resume_text):
    email=re.search(
        r"[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}",
        resume_text
    )
    
    phone_numbers = re.findall(
        r"(?<!\w)\+?\d[\d\s().-]{8,}\d(?!\w)",
        resume_text
    )
    
    has_phone = any(
        10<=len(re.sub(r"\D" , "" , number)) <= 13
        for number in phone_numbers
    )
    
    word_count = len(resume_text.split())
    valid_length = 100 <= word_count <= 1200
    
    text = resume_text.replace("\r\n" , "\n")
    huge_gaps = re.search(
        r"\n[ \t]*\n[ \t]*\n[ \t]*\n",
        text
    )
    
    checks = {
        "Email present": bool(email),
        "Phone number present ": has_phone,
        "Resonable length":valid_length,
        "No huge blank gaps": not bool(huge_gaps)
    }
    
    score = sum(checks.values())*25
    
    return{
        "format_score":score,
        "word_count":word_count,
        "checks":checks
    }