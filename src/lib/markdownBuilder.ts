import type {
  MarkdownExportOptions,
  SourceMetadata,
  StructuredSummaryData,
} from '../types/summary';

function escapeYaml(value: string): string {
  return value.replace(/"/g, '\\"').replace(/\r?\n/g, ' ');
}

function escapeTableCell(value: string): string {
  return value.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}

function toAnchorSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

export function toFileSlug(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return slug || 'document-summary';
}

export function buildMarkdownReport(
  data: StructuredSummaryData,
  source: SourceMetadata,
  options: MarkdownExportOptions
): string {
  const lines: string[] = [];
  const generatedDate = new Date(source.generatedAt).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  if (options.includeFrontmatter) {
    lines.push('---');
    lines.push(`title: "${escapeYaml(data.title)}"`);
    lines.push(`document_type: "${escapeYaml(data.documentType)}"`);
    lines.push(`source_file: "${escapeYaml(source.fileName)}"`);
    lines.push(`summary_depth: "${source.depth}"`);
    lines.push(`focus_lens: "${source.focus}"`);
    if (source.wordCount !== undefined) {
      lines.push(`source_word_count: ${source.wordCount}`);
    }
    lines.push(`generated_at: "${source.generatedAt}"`);
    lines.push('---');
    lines.push('');
  }

  lines.push(`# ${data.title}`);
  lines.push('');

  const metaSegments = [
    data.documentType,
    `Source: ${source.fileName}`,
    `${source.depth.charAt(0).toUpperCase() + source.depth.slice(1)} Precision`,
    generatedDate,
  ];
  lines.push(`*${metaSegments.join(' · ')}*`);
  lines.push('');

  if (data.coreThesis) {
    if (options.useCalloutBlocks) {
      lines.push('> [!IMPORTANT]');
      lines.push(`> **Core Thesis:** ${data.coreThesis}`);
    } else {
      lines.push(`> **Core Thesis:** ${data.coreThesis}`);
    }
    lines.push('');
  }

  if (options.includeTableOfContents) {
    lines.push('## Table of Contents');
    lines.push('');
    lines.push('- [Executive Summary](#executive-summary)');
    if (data.keyTakeaways.length > 0) {
      lines.push('- [Key Takeaways](#key-takeaways)');
    }
    if (data.sections.length > 0) {
      lines.push('- [Section-by-Section Breakdown](#section-by-section-breakdown)');
      data.sections.forEach((sec, idx) => {
        const headingText = `${idx + 1}. ${sec.heading}`;
        lines.push(`  - [${headingText}](#${toAnchorSlug(headingText)})`);
      });
    }
    if (data.importantNotesAndCaveats.length > 0) {
      lines.push('- [Important Notes & Caveats](#important-notes--caveats)');
    }
    if (data.factsMetricsAndEntities.length > 0) {
      lines.push('- [Key Figures, Dates & Entities](#key-figures-dates--entities)');
    }
    if (data.actionItems.length > 0) {
      lines.push('- [Action Items & Recommendations](#action-items--recommendations)');
    }
    lines.push('');
  }

  lines.push('## Executive Summary');
  lines.push('');
  lines.push(data.executiveSummary);
  lines.push('');

  if (data.keyTakeaways.length > 0) {
    lines.push('## Key Takeaways');
    lines.push('');
    data.keyTakeaways.forEach((item) => {
      const priorityLabel = item.priority.toUpperCase();
      lines.push(
        `- **[${priorityLabel}] ${item.title}** — ${item.detail} *(Section: ${item.sourceSection})*`
      );
    });
    lines.push('');
  }

  if (data.sections.length > 0) {
    lines.push('## Section-by-Section Breakdown');
    lines.push('');
    data.sections.forEach((sec, idx) => {
      lines.push(`### ${idx + 1}. ${sec.heading}`);
      lines.push('');
      if (sec.summary) {
        lines.push(sec.summary);
        lines.push('');
      }
      if (sec.keyPoints.length > 0) {
        lines.push('**Key Points**');
        lines.push('');
        sec.keyPoints.forEach((pt) => {
          lines.push(`- ${pt}`);
        });
        lines.push('');
      }
      if (sec.importantNotes.length > 0) {
        if (options.useCalloutBlocks) {
          lines.push('> [!NOTE]');
          lines.push('> **Important Notes**');
          sec.importantNotes.forEach((note) => {
            lines.push(`> - ${note}`);
          });
        } else {
          lines.push('**Important Notes**');
          lines.push('');
          sec.importantNotes.forEach((note) => {
            lines.push(`> - ${note}`);
          });
        }
        lines.push('');
      }
    });
  }

  if (data.importantNotesAndCaveats.length > 0) {
    lines.push('## Important Notes & Caveats');
    lines.push('');
    data.importantNotesAndCaveats.forEach((item) => {
      lines.push(`- **[${item.category}]** ${item.note} *(Context: ${item.context})*`);
    });
    lines.push('');
  }

  if (data.factsMetricsAndEntities.length > 0) {
    lines.push('## Key Figures, Dates & Entities');
    lines.push('');
    lines.push('| Item | Value / Detail | Context |');
    lines.push('| :--- | :--- | :--- |');
    data.factsMetricsAndEntities.forEach((fact) => {
      lines.push(
        `| ${escapeTableCell(fact.label)} | ${escapeTableCell(fact.value)} | ${escapeTableCell(fact.context)} |`
      );
    });
    lines.push('');
  }

  if (data.actionItems.length > 0) {
    lines.push('## Action Items & Recommendations');
    lines.push('');
    data.actionItems.forEach((act) => {
      const prefix = options.includeActionCheckboxes ? '- [ ]' : '-';
      lines.push(
        `${prefix} **[${act.priority}]** ${act.action} — *Owner / Target: ${act.ownerOrTarget}*`
      );
    });
    lines.push('');
  }

  if (options.includeMetadataFooter) {
    lines.push('---');
    lines.push('');
    const statsParts = [
      `Source: \`${source.fileName}\``,
      source.wordCount !== undefined ? `${source.wordCount.toLocaleString()} source words` : null,
      `${data.sections.length} sections`,
      `${data.keyTakeaways.length} takeaways`,
      `${data.importantNotesAndCaveats.length} critical notes`,
      `Generated ${generatedDate}`,
    ].filter(Boolean);
    lines.push(`*${statsParts.join(' · ')}*`);
    lines.push('');
  }

  return lines.join('\n');
}
