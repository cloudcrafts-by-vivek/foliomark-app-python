---
name: foliomark-document-summary
description: "Summarize a PDF, DOCX, image, or text document into a structured factual report using the FolioMark API."
---

# FolioMark document summary

Use this skill when someone asks for a thorough, executive, or focused analysis of a document. The packaged service accepts a document or pasted text and returns a structured JSON report with an executive summary, takeaways, section summaries, caveats, facts and metrics, and action items.

## Requirements and setup

- The runtime must provide a way to run Python commands and keep a local server running, plus a way to send HTTP requests to that server. Select/configure the closest available tools in the agent platform; Agensi tool names and exact configuration steps are not specified here.
- Install the packaged Python dependencies from the `app` directory with `python -m pip install -r requirements.txt`.
- Set `GEMINI_API_KEY` as a secret/environment variable in the runtime before starting the service. Never ask the user to paste a key into chat or echo it in output.
- Start the service from the `app` directory with `python main.py`. Keep it running while using this skill. It listens on port 3000 by default; set `PORT` before startup to use another port.
- This package uses FolioMark's existing Gemini-backed summarization API. A Gemini API key is required. An optional Agensi file-to-text tool does not replace that model call; no Agensi-native parser or summarization integration is included.

## Workflow

1. Ask for the document if it was not provided, and clarify the desired depth or focus only when that matters.
2. Check that the local service is ready with `GET http://127.0.0.1:3000/api/health`.
3. Submit the document or text to `POST http://127.0.0.1:3000/api/summarize`. Use multipart form fields:
   - `file`: the source PDF, DOCX, PNG, JPG/JPEG, WEBP, or UTF-8 text file; or
   - `text`: pasted source text.
   - Optional `depth`: `executive`, `comprehensive` (default), or `exhaustive`.
   - Optional `focus`: `analytical` (default), `technical`, `academic`, `legal`, or `meeting`.
   - Optional `title` and `customInstructions`.
4. Read the JSON response's `data` and `source` fields. Present the report in a readable form, retain caveats, and do not add claims not supported by the source. If the service returns an error, report it plainly rather than fabricating a summary.
5. Stop the local service when the task is complete if the runtime provides a way to do so.

Do not assume the agent platform can access local loopback services: verify that its configured HTTP capability can reach the service before sending a request. Do not send sensitive documents to the service unless the user has authorized the processing; the service sends content to Google's Gemini API.
