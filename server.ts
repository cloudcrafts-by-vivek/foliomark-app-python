import express from 'express';
import multer from 'multer';
import mammoth from 'mammoth';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import type {
  SummaryDepth,
  SummaryFocus,
  StructuredSummaryData,
  SourceMetadata,
} from './src/types/summary.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 30 * 1024 * 1024, // 30 MB limit
  },
});

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add your key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const DEPTH_INSTRUCTIONS: Record<SummaryDepth, string> = {
  executive:
    'Produce a crisp, high-signal Executive Brief. Focus on the central thesis, top-level takeaways, critical metrics, decisive risks, and concrete next steps. Keep section summaries tight (2-3 key points per section) while covering the entire document from start to finish.',
  comprehensive:
    'Produce a thorough, Comprehensive Summary covering the entire document from beginning to end. Capture every major section, all key arguments, important notes, constraints, metrics, entities, and action items with zero omitted sections.',
  exhaustive:
    'Produce an Exhaustive, granular Precision Audit of the entire document. Leave nothing important behind: capture every section and subsection, every technical or factual detail, subtle caveats, edge cases, exact figures, named entities, definitions, assumptions, and action items.',
};

const FOCUS_INSTRUCTIONS: Record<SummaryFocus, string> = {
  analytical:
    'Adopt an objective, high-clarity analytical synthesis style emphasizing claims, evidence, conclusions, and structural logic.',
  technical:
    'Emphasize system architecture, specifications, APIs, constraints, performance numbers, failure modes, and engineering trade-offs.',
  academic:
    'Emphasize research questions, methodology, sample sizes, statistical findings, limitations, and scholarly implications.',
  legal:
    'Emphasize obligations, rights, liabilities, compliance requirements, effective dates, exceptions, carve-outs, and risk clauses.',
  meeting:
    'Emphasize decisions made, open questions, blockers, owners, timelines, and concrete follow-up action items.',
};

const SUMMARY_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: 'Accurate, concise title representing the document.',
    },
    documentType: {
      type: Type.STRING,
      description:
        'Specific document category (e.g., Technical Specification, Research Paper, Financial Report, Policy Document, Contract, Meeting Transcript).',
    },
    coreThesis: {
      type: Type.STRING,
      description:
        'One clear sentence stating the overarching purpose or central thesis of the entire document.',
    },
    executiveSummary: {
      type: Type.STRING,
      description:
        'A dense, well-written 2 to 4 sentence executive overview synthesizing the whole document.',
    },
    keyTakeaways: {
      type: Type.ARRAY,
      description: 'Most consequential insights and takeaways across the entire document.',
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          detail: { type: Type.STRING },
          priority: {
            type: Type.STRING,
            description: 'Must be one of: critical, high, standard',
          },
          sourceSection: {
            type: Type.STRING,
            description: 'Name or topic of the section where this takeaway originates.',
          },
        },
        required: ['title', 'detail', 'priority', 'sourceSection'],
      },
    },
    sections: {
      type: Type.ARRAY,
      description:
        'Ordered, complete section-by-section breakdown covering the entire document from start to finish without skipping later sections.',
      items: {
        type: Type.OBJECT,
        properties: {
          heading: { type: Type.STRING },
          summary: { type: Type.STRING },
          keyPoints: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Concrete facts, points, and assertions from this section.',
          },
          importantNotes: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description:
              'Specific caveats, nuances, warnings, or notable footnotes from this section.',
          },
        },
        required: ['heading', 'summary', 'keyPoints', 'importantNotes'],
      },
    },
    importantNotesAndCaveats: {
      type: Type.ARRAY,
      description:
        'Document-wide critical notes, risks, constraints, assumptions, caveats, definitions, or open questions.',
      items: {
        type: Type.OBJECT,
        properties: {
          category: {
            type: Type.STRING,
            description:
              'Must be one of: Risk, Constraint, Assumption, Caveat, Open Question, Definition',
          },
          note: { type: Type.STRING },
          context: { type: Type.STRING },
        },
        required: ['category', 'note', 'context'],
      },
    },
    factsMetricsAndEntities: {
      type: Type.ARRAY,
      description:
        'Exact numbers, percentages, dates, deadlines, specifications, budgets, or key stakeholders/entities extracted strictly from the document.',
      items: {
        type: Type.OBJECT,
        properties: {
          label: { type: Type.STRING },
          value: { type: Type.STRING },
          context: { type: Type.STRING },
        },
        required: ['label', 'value', 'context'],
      },
    },
    actionItems: {
      type: Type.ARRAY,
      description:
        'Concrete recommendations, decisions needed, or follow-up tasks stated or implied by the document.',
      items: {
        type: Type.OBJECT,
        properties: {
          action: { type: Type.STRING },
          ownerOrTarget: { type: Type.STRING },
          priority: {
            type: Type.STRING,
            description: 'Must be one of: Urgent, High, Medium, Low',
          },
        },
        required: ['action', 'ownerOrTarget', 'priority'],
      },
    },
  },
  required: [
    'title',
    'documentType',
    'coreThesis',
    'executiveSummary',
    'keyTakeaways',
    'sections',
    'importantNotesAndCaveats',
    'factsMetricsAndEntities',
    'actionItems',
  ],
};

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function isTextLikeMimeOrExtension(mimeType: string, fileName: string): boolean {
  const lowerName = fileName.toLowerCase();
  const textExtensions = [
    '.txt',
    '.md',
    '.markdown',
    '.csv',
    '.tsv',
    '.json',
    '.html',
    '.htm',
    '.xml',
    '.yaml',
    '.yml',
    '.log',
    '.rst',
    '.tex',
    '.ts',
    '.tsx',
    '.js',
    '.jsx',
    '.py',
    '.sql',
  ];
  if (mimeType.startsWith('text/')) return true;
  if (
    mimeType === 'application/json' ||
    mimeType === 'application/xml' ||
    mimeType === 'application/javascript'
  ) {
    return true;
  }
  return textExtensions.some((ext) => lowerName.endsWith(ext));
}

function isImageMime(mimeType: string, fileName: string): string | null {
  const lower = fileName.toLowerCase();
  if (mimeType === 'image/png' || lower.endsWith('.png')) return 'image/png';
  if (
    mimeType === 'image/jpeg' ||
    mimeType === 'image/jpg' ||
    lower.endsWith('.jpg') ||
    lower.endsWith('.jpeg')
  ) {
    return 'image/jpeg';
  }
  if (mimeType === 'image/webp' || lower.endsWith('.webp')) return 'image/webp';
  return null;
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient =
        msg.includes('503') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('DEADLINE_EXCEEDED') ||
        msg.includes('ETIMEDOUT') ||
        msg.includes('429');
      if (!isTransient || attempt === maxRetries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 1000 * 2 ** attempt));
    }
  }
  throw lastError;
}

function parseModelJson(rawText: string): Partial<StructuredSummaryData> {
  let cleaned = rawText.trim();
  // Strip markdown code fences if present (e.g. ```json ... ```)
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '');
    cleaned = cleaned.replace(/\s*```$/, '');
    cleaned = cleaned.trim();
  }

  try {
    return JSON.parse(cleaned);
  } catch {
    // Fallback: try finding first '{' and last '}'
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      const sub = cleaned.slice(firstBrace, lastBrace + 1);
      return JSON.parse(sub);
    }
    throw new Error('Failed to parse JSON response from model.');
  }
}

function normalizeStructuredSummary(raw: Partial<StructuredSummaryData>): StructuredSummaryData {
  const validPriorities = new Set(['critical', 'high', 'standard']);
  const validCategories = new Set([
    'Risk',
    'Constraint',
    'Assumption',
    'Caveat',
    'Open Question',
    'Definition',
  ]);
  const validActionPriorities = new Set(['Urgent', 'High', 'Medium', 'Low']);

  return {
    title: raw.title?.trim() || 'Untitled Document Report',
    documentType: raw.documentType?.trim() || 'Document',
    coreThesis: raw.coreThesis?.trim() || '',
    executiveSummary: raw.executiveSummary?.trim() || '',
    keyTakeaways: Array.isArray(raw.keyTakeaways)
      ? raw.keyTakeaways.map((item) => ({
          title: item?.title?.trim() || 'Key Point',
          detail: item?.detail?.trim() || '',
          priority: validPriorities.has(String(item?.priority))
            ? (item.priority as 'critical' | 'high' | 'standard')
            : 'standard',
          sourceSection: item?.sourceSection?.trim() || 'General',
        }))
      : [],
    sections: Array.isArray(raw.sections)
      ? raw.sections.map((sec) => ({
          heading: sec?.heading?.trim() || 'Section',
          summary: sec?.summary?.trim() || '',
          keyPoints: Array.isArray(sec?.keyPoints)
            ? sec.keyPoints.map((p) => String(p).trim()).filter(Boolean)
            : [],
          importantNotes: Array.isArray(sec?.importantNotes)
            ? sec.importantNotes.map((n) => String(n).trim()).filter(Boolean)
            : [],
        }))
      : [],
    importantNotesAndCaveats: Array.isArray(raw.importantNotesAndCaveats)
      ? raw.importantNotesAndCaveats.map((note) => ({
          category: validCategories.has(String(note?.category))
            ? (note.category as StructuredSummaryData['importantNotesAndCaveats'][number]['category'])
            : 'Caveat',
          note: note?.note?.trim() || '',
          context: note?.context?.trim() || 'Document-wide',
        }))
      : [],
    factsMetricsAndEntities: Array.isArray(raw.factsMetricsAndEntities)
      ? raw.factsMetricsAndEntities.map((fact) => ({
          label: fact?.label?.trim() || 'Item',
          value: fact?.value?.trim() || '',
          context: fact?.context?.trim() || '',
        }))
      : [],
    actionItems: Array.isArray(raw.actionItems)
      ? raw.actionItems.map((act) => ({
          action: act?.action?.trim() || '',
          ownerOrTarget: act?.ownerOrTarget?.trim() || 'Unassigned',
          priority: validActionPriorities.has(String(act?.priority))
            ? (act.priority as 'Urgent' | 'High' | 'Medium' | 'Low')
            : 'Medium',
        }))
      : [],
  };
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '20mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/summarize', upload.single('file'), async (req, res) => {
    try {
      const depthInput = String(req.body?.depth || 'comprehensive');
      const focusInput = String(req.body?.focus || 'analytical');
      const customInstructions = String(req.body?.customInstructions || '').trim();
      const pastedText = String(req.body?.text || '').trim();
      const providedTitle = String(req.body?.title || '').trim();

      const depth: SummaryDepth =
        depthInput === 'executive' || depthInput === 'exhaustive' ? depthInput : 'comprehensive';
      const focus: SummaryFocus =
        focusInput === 'technical' ||
        focusInput === 'academic' ||
        focusInput === 'legal' ||
        focusInput === 'meeting'
          ? focusInput
          : 'analytical';

      const uploadedFile = req.file;

      if (!uploadedFile && !pastedText) {
        res.status(400).json({
          error: 'Please upload a document or paste text to summarize.',
        });
        return;
      }

      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> =
        [];

      let fileName = providedTitle || 'Pasted Document';
      let mimeType = 'text/plain';
      let fileSizeBytes: number | undefined;
      let wordCount: number | undefined;
      let charCount: number | undefined;

      if (uploadedFile) {
        fileName = uploadedFile.originalname || 'Uploaded Document';
        mimeType = uploadedFile.mimetype || 'application/octet-stream';
        fileSizeBytes = uploadedFile.size;
        const lowerName = fileName.toLowerCase();

        if (mimeType === 'application/pdf' || lowerName.endsWith('.pdf')) {
          mimeType = 'application/pdf';
          parts.push({
            inlineData: {
              mimeType: 'application/pdf',
              data: uploadedFile.buffer.toString('base64'),
            },
          });
        } else if (isImageMime(mimeType, fileName)) {
          const resolvedImageMime = isImageMime(mimeType, fileName)!;
          mimeType = resolvedImageMime;
          parts.push({
            inlineData: {
              mimeType: resolvedImageMime,
              data: uploadedFile.buffer.toString('base64'),
            },
          });
        } else if (
          mimeType ===
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
          lowerName.endsWith('.docx')
        ) {
          const extracted = await mammoth.extractRawText({ buffer: uploadedFile.buffer });
          const textContent = extracted.value.trim();
          if (!textContent) {
            res.status(400).json({
              error: 'The uploaded DOCX file appears to be empty or contains no readable text.',
            });
            return;
          }
          mimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
          wordCount = countWords(textContent);
          charCount = textContent.length;
          parts.push({ text: `--- DOCUMENT CONTENT (${fileName}) ---\n${textContent}` });
        } else if (isTextLikeMimeOrExtension(mimeType, fileName)) {
          const textContent = uploadedFile.buffer.toString('utf-8').trim();
          if (!textContent) {
            res.status(400).json({
              error: 'The uploaded text file is empty.',
            });
            return;
          }
          wordCount = countWords(textContent);
          charCount = textContent.length;
          parts.push({ text: `--- DOCUMENT CONTENT (${fileName}) ---\n${textContent}` });
        } else {
          res.status(400).json({
            error: `Unsupported file format (${fileName}). Supported formats: PDF, DOCX, TXT, MD, CSV, JSON, HTML, and document images (PNG, JPG, WEBP).`,
          });
          return;
        }
      }

      if (pastedText) {
        if (!uploadedFile) {
          wordCount = countWords(pastedText);
          charCount = pastedText.length;
          parts.push({ text: `--- DOCUMENT CONTENT ---\n${pastedText}` });
        } else {
          parts.push({
            text: `--- SUPPLEMENTARY NOTES / CONTEXT ---\n${pastedText}`,
          });
        }
      }

      const instructionPrompt = [
        `Summarize the entire provided document with extreme precision.`,
        DEPTH_INSTRUCTIONS[depth],
        FOCUS_INSTRUCTIONS[focus],
        providedTitle ? `Suggested document title context: "${providedTitle}".` : '',
        customInstructions
          ? `Additional user instructions to prioritize: ${customInstructions}`
          : '',
        `Strictly adhere to facts present in the source document. Never fabricate figures, dates, citations, or claims. Cover all parts of the document evenly from beginning to end.`,
      ]
        .filter(Boolean)
        .join('\n');

      parts.unshift({ text: instructionPrompt });

      const ai = getGeminiClient();

      // Use gemini-3.1-flash-lite for blazing fast speed and rock-solid JSON compliance, or gemini-4-hydrogen
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: 'gemini-3.1-flash-lite',
          contents: { parts },
          config: {
            systemInstruction:
              'You are a meticulous document analyst and technical editor. Your task is to read the entire source document carefully and extract a highly structured, factual, zero-hallucination synthesis containing every critical point, section summary, caveat, exact metric/entity, and action item. Output valid JSON matching the requested schema.',
            responseMimeType: 'application/json',
            responseSchema: SUMMARY_RESPONSE_SCHEMA,
          },
        })
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({
          error: 'The model returned an empty response. Please try again.',
        });
        return;
      }

      const parsed = parseModelJson(rawText);
      const summaryData = normalizeStructuredSummary(parsed);
      const source: SourceMetadata = {
        fileName,
        mimeType,
        fileSizeBytes,
        wordCount,
        charCount,
        depth,
        focus,
        customInstructions: customInstructions || undefined,
        generatedAt: new Date().toISOString(),
      };

      res.json({ data: summaryData, source });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unexpected server error';
      console.error('Summarize error:', err);

      if (msg.includes('GEMINI_API_KEY')) {
        res.status(500).json({ error: msg });
        return;
      }
      if (
        msg.includes('PERMISSION_DENIED') ||
        msg.includes('API_KEY_INVALID') ||
        msg.includes('403') ||
        msg.includes('400')
      ) {
        res.status(401).json({
          error:
            'API key error or invalid request. Please verify GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }
      if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
        res.status(429).json({
          error:
            'Rate limit or quota reached for the Gemini API. Please wait a moment and try again, or check your quota in Settings > Secrets.',
        });
        return;
      }
      if (msg.includes('NOT_FOUND') || msg.includes('404')) {
        res.status(404).json({
          error: 'Requested Gemini model was not found or is unavailable.',
        });
        return;
      }

      res.status(500).json({ error: msg });
    }
  });

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*path', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Production build not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FolioMark server running on http://0.0.0.0:${PORT}`);
  });
}

createApp();
