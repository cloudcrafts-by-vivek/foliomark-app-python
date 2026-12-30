import os
import json
import sys
from datetime import datetime, timezone
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from google import genai
from google.genai import types
import uvicorn
import docx
import pypdf
import io

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def get_genai_client():
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        raise HTTPException(
            status_code=500,
            detail="GEMINI_API_KEY is not configured. Please add your key in Settings > Secrets."
        )
    return genai.Client(api_key=api_key)

SUMMARY_SCHEMA = {
    "type": "OBJECT",
    "properties": {
        "title": {"type": "STRING"},
        "documentType": {"type": "STRING"},
        "coreThesis": {"type": "STRING"},
        "executiveSummary": {"type": "STRING"},
        "keyTakeaways": {
            "type": "ARRAY",
            "items": {
                "type": "OBJECT",
                "properties": {
                    "title": {"type": "STRING"},
                    "detail": {"type": "STRING"},
                    "priority": {"type": "STRING"},
                    "sourceSection": {"type": "STRING"}
                },
                "required": ["title", "detail", "priority", "sourceSection"]
            }
        },
        "sections": {
            "type": "ARRAY",
            "items": {
                "type": "OBJECT",
                "properties": {
                    "heading": {"type": "STRING"},
                    "summary": {"type": "STRING"},
                    "keyPoints": {"type": "ARRAY", "items": {"type": "STRING"}},
                    "importantNotes": {"type": "ARRAY", "items": {"type": "STRING"}}
                },
                "required": ["heading", "summary", "keyPoints", "importantNotes"]
            }
        },
        "importantNotesAndCaveats": {
            "type": "ARRAY",
            "items": {
                "type": "OBJECT",
                "properties": {
                    "category": {"type": "STRING"},
                    "note": {"type": "STRING"},
                    "context": {"type": "STRING"}
                },
                "required": ["category", "note", "context"]
            }
        },
        "factsMetricsAndEntities": {
            "type": "ARRAY",
            "items": {
                "type": "OBJECT",
                "properties": {
                    "label": {"type": "STRING"},
                    "value": {"type": "STRING"},
                    "context": {"type": "STRING"}
                },
                "required": ["label", "value", "context"]
            }
        },
        "actionItems": {
            "type": "ARRAY",
            "items": {
                "type": "OBJECT",
                "properties": {
                    "action": {"type": "STRING"},
                    "ownerOrTarget": {"type": "STRING"},
                    "priority": {"type": "STRING"}
                },
                "required": ["action", "ownerOrTarget", "priority"]
            }
        }
    },
    "required": [
        "title",
        "documentType",
        "coreThesis",
        "executiveSummary",
        "keyTakeaways",
        "sections",
        "importantNotesAndCaveats",
        "factsMetricsAndEntities",
        "actionItems"
    ]
}

@app.get("/api/health")
def health():
    return {"ok": True}

@app.post("/api/summarize")
async def summarize(
    file: UploadFile = File(None),
    text: str = Form(None),
    title: str = Form(None),
    depth: str = Form("comprehensive"),
    focus: str = Form("analytical"),
    customInstructions: str = Form(None)
):
    try:
        if not file and not (text and text.strip()):
            raise HTTPException(status_code=400, detail="Please upload a document or paste text to summarize.")

        file_name = title or "Uploaded Document"
        mime_type = "text/plain"
        file_size_bytes = 0
        word_count = 0
        char_count = 0

        parts = []

        if file:
            file_bytes = await file.read()
            file_size_bytes = len(file_bytes)
            file_name = file.filename or "Uploaded Document"
            mime_type = file.content_type or "application/octet-stream"
            lower_name = file_name.lower()

            if mime_type == "application/pdf" or lower_name.endswith(".pdf"):
                mime_type = "application/pdf"
                reader = pypdf.PdfReader(io.BytesIO(file_bytes))
                extracted_text = "\n".join([page.extract_text() or "" for page in reader.pages])
                word_count = len(extracted_text.split())
                char_count = len(extracted_text)
                parts.append(types.Part.from_text(text=f"--- DOCUMENT CONTENT ({file_name}) ---\n{extracted_text}"))
            elif mime_type in ["image/png", "image/jpeg", "image/webp"] or any(lower_name.endswith(ext) for ext in [".png", ".jpg", ".jpeg", ".webp"]):
                if lower_name.endswith(".png"):
                    mime_type = "image/png"
                elif lower_name.endswith(".webp"):
                    mime_type = "image/webp"
                else:
                    mime_type = "image/jpeg"
                parts.append(types.Part.from_bytes(data=file_bytes, mime_type=mime_type))
            elif mime_type == "application/vnd.openxmlformats-officedocument.wordprocessingml.document" or lower_name.endswith(".docx"):
                doc = docx.Document(io.BytesIO(file_bytes))
                extracted_text = "\n".join([p.text for p in doc.paragraphs])
                word_count = len(extracted_text.split())
                char_count = len(extracted_text)
                parts.append(types.Part.from_text(text=f"--- DOCUMENT CONTENT ({file_name}) ---\n{extracted_text}"))
            else:
                try:
                    extracted_text = file_bytes.decode("utf-8")
                    word_count = len(extracted_text.split())
                    char_count = len(extracted_text)
                    parts.append(types.Part.from_text(text=f"--- DOCUMENT CONTENT ({file_name}) ---\n{extracted_text}"))
                except Exception:
                    raise HTTPException(status_code=400, detail=f"Unsupported file format: {file_name}")

        if text and text.strip():
            p_text = text.strip()
            word_count = len(p_text.split())
            char_count = len(p_text)
            parts.append(types.Part.from_text(text=f"--- TEXT CONTENT ---\n{p_text}"))

        depth_instructions = {
            "executive": "Produce a crisp, high-signal Executive Brief. Focus on the central thesis, top-level takeaways, critical metrics, decisive risks, and concrete next steps.",
            "comprehensive": "Produce a thorough Comprehensive Summary covering the entire document from beginning to end with all sections.",
            "exhaustive": "Produce an Exhaustive, granular Precision Audit capturing every detail, nuance, metric, caveat, and action item."
        }.get(depth, "Produce a comprehensive summary.")

        focus_instructions = {
            "analytical": "Analytical synthesis emphasizing claims, evidence, conclusions, and logic.",
            "technical": "Emphasize system architecture, specifications, APIs, constraints, performance numbers, and trade-offs.",
            "academic": "Emphasize research questions, methodology, sample sizes, statistical findings, and limitations.",
            "legal": "Emphasize obligations, rights, liabilities, compliance, exceptions, and risk clauses.",
            "meeting": "Emphasize decisions made, open questions, blockers, owners, timelines, and action items."
        }.get(focus, "Analytical synthesis.")

        instruction_prompt = [
            "Summarize the entire provided document with extreme precision.",
            depth_instructions,
            focus_instructions,
            f"Suggested title context: '{file_name}'.",
            f"Additional user instructions: {customInstructions}" if customInstructions else "",
            "Strictly adhere to facts present in the source document. Never fabricate figures, dates, citations, or claims."
        ]
        instruction_prompt = "\n".join([p for p in instruction_prompt if p])
        parts.insert(0, types.Part.from_text(text=instruction_prompt))

        client = get_genai_client()

        response = client.models.generate_content(
            model="gemini-3.1-flash-lite",
            contents=parts,
            config=types.GenerateContentConfig(
                system_instruction="You are a meticulous document analyst and technical editor. Extract a highly structured, factual, zero-hallucination JSON report.",
                response_mime_type="application/json",
                response_schema=SUMMARY_SCHEMA
            )
        )

        raw_text = (response.text or "{}").strip()
        if raw_text.startswith("```"):
            raw_text = raw_text.split("```")[1]
            if raw_text.startswith("json"):
                raw_text = raw_text[4:]
            raw_text = raw_text.strip()

        parsed_data = json.loads(raw_text)

        source_meta = {
            "fileName": file_name,
            "mimeType": mime_type,
            "fileSizeBytes": file_size_bytes,
            "wordCount": word_count,
            "charCount": char_count,
            "depth": depth,
            "focus": focus,
            "customInstructions": customInstructions or None,
            "generatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        }

        return {"data": parsed_data, "source": source_meta}

    except HTTPException as he:
        raise he
    except Exception as e:
        print("Summarize error:", str(e), file=sys.stderr)
        raise HTTPException(status_code=500, detail=str(e))

dist_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "dist"))
if os.path.exists(dist_dir):
    app.mount("/", StaticFiles(directory=dist_dir, html=True), name="static")

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 3000))
    uvicorn.run("main:app", host="0.0.0.0", port=port)
