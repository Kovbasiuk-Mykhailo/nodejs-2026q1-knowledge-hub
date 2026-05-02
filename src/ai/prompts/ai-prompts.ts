import { Article } from '../../article/article.entity';

export function buildSummarizePrompt(
  article: Article,
  maxLength: 'short' | 'medium' | 'detailed' = 'medium',
): string {
  const lengthInstruction: Record<string, string> = {
    short: 'in 1-3 sentences (very concise)',
    medium: 'in 1-2 paragraphs (clear and informative)',
    detailed: 'in 3-5 paragraphs (comprehensive with key points)',
  };
  return `You are a helpful assistant that summarizes articles clearly and accurately.

Summarize the following article ${lengthInstruction[maxLength]}.
Return only the summary text with no preamble or extra commentary.

Title: ${article.title}

Content:
${article.content}`;
}

export function buildTranslatePrompt(
  article: Article,
  targetLanguage: string,
  sourceLanguage?: string,
): string {
  const sourcePart = sourceLanguage ? `from ${sourceLanguage} ` : '';
  return `You are a professional translator.

Translate the following article content ${sourcePart}to ${targetLanguage}.
Return a JSON object with exactly these fields:
{
  "translatedText": "<translated content>",
  "detectedLanguage": "<detected or specified source language>"
}
Return only the JSON object with no extra text or markdown.

Title: ${article.title}

Content:
${article.content}`;
}

export function buildAnalyzePrompt(
  article: Article,
  task: 'review' | 'bugs' | 'optimize' | 'explain' = 'review',
): string {
  const taskInstruction: Record<string, string> = {
    review:
      'Perform a general content review. Evaluate quality, clarity, structure, and completeness.',
    bugs: 'Identify any logical errors, factual inaccuracies, broken arguments, or technical mistakes in the content.',
    optimize:
      'Suggest concrete improvements for clarity, conciseness, structure, and engagement.',
    explain:
      'Explain the main concepts covered, targeting a reader unfamiliar with the subject.',
  };
  return `You are an expert content analyst.

${taskInstruction[task]}

Return a JSON object with exactly these fields:
{
  "analysis": "<main analysis text>",
  "suggestions": ["<suggestion 1>", "<suggestion 2>", ...],
  "severity": "<one of: info, warning, error>"
}

Use "info" severity for minor observations, "warning" for notable issues that should be addressed, and "error" for critical problems.
Return only the JSON object with no extra text or markdown fences.

Title: ${article.title}

Content:
${article.content}`;
}

export function buildGeneratePrompt(userPrompt: string): string {
  return userPrompt;
}
