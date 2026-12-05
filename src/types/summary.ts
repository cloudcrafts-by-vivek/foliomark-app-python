export type SummaryDepth = 'executive' | 'comprehensive' | 'exhaustive';

export type SummaryFocus =
  | 'analytical'
  | 'technical'
  | 'academic'
  | 'legal'
  | 'meeting';

export interface KeyTakeaway {
  title: string;
  detail: string;
  priority: 'critical' | 'high' | 'standard';
  sourceSection: string;
}

export interface DocumentSectionSummary {
  heading: string;
  summary: string;
  keyPoints: string[];
  importantNotes: string[];
}

export interface ImportantNote {
  category: 'Risk' | 'Constraint' | 'Assumption' | 'Caveat' | 'Open Question' | 'Definition';
  note: string;
  context: string;
}

export interface FactMetricEntity {
  label: string;
  value: string;
  context: string;
}

export interface ActionItem {
  action: string;
  ownerOrTarget: string;
  priority: 'Urgent' | 'High' | 'Medium' | 'Low';
}

export interface StructuredSummaryData {
  title: string;
  documentType: string;
  coreThesis: string;
  executiveSummary: string;
  keyTakeaways: KeyTakeaway[];
  sections: DocumentSectionSummary[];
  importantNotesAndCaveats: ImportantNote[];
  factsMetricsAndEntities: FactMetricEntity[];
  actionItems: ActionItem[];
}

export interface SourceMetadata {
  fileName: string;
  mimeType: string;
  fileSizeBytes?: number;
  wordCount?: number;
  charCount?: number;
  depth: SummaryDepth;
  focus: SummaryFocus;
  customInstructions?: string;
  generatedAt: string;
}

export interface MarkdownExportOptions {
  includeFrontmatter: boolean;
  includeTableOfContents: boolean;
  useCalloutBlocks: boolean;
  includeActionCheckboxes: boolean;
  includeMetadataFooter: boolean;
}

export interface SummaryRecord {
  id: string;
  data: StructuredSummaryData;
  source: SourceMetadata;
  customMarkdown?: string;
}
