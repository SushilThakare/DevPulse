import { ChatOpenAI } from '@langchain/openai';
import { StructuredOutputParser } from '@langchain/core/output_parsers';
import { PromptTemplate } from '@langchain/core/prompts';
import { z } from 'zod';

export interface WeeklyReportInput {
  username: string;
  weekNumber: number;
  year: number;
  commits: number;
  prs: number;
  issues: number;
  streakDays: number;
  topLanguage: string | null;
}

export interface GeneratedWeeklyReport {
  summary: string;
  highlights: string[];
  suggestions: string[];
  score: number;
}

const reportSchema = z.object({
  summary: z.string().describe('2-3 sentence summary of the developer week'),
  highlights: z.array(z.string()).describe('3-5 specific achievements'),
  suggestions: z.array(z.string()).describe('2-3 actionable improvements'),
  score: z.number().min(0).max(100).describe('Productivity score 0-100'),
});

const parser = StructuredOutputParser.fromZodSchema(reportSchema);

// Lazy so importing this module (e.g. from the BullMQ worker) never crashes
// at boot just because OPENAI_API_KEY is missing.
let model: ChatOpenAI | null = null;

function getModel(): ChatOpenAI {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error('OPENAI_API_KEY is not set; cannot generate AI reports');
  }

  model ??= new ChatOpenAI({
    model: process.env.OPENAI_MODEL ?? 'gpt-4o',
    temperature: 0.4, // consistent analysis, not creative writing
    maxTokens: 800,
    ...(process.env.OPENAI_BASE_URL
      ? { configuration: { baseURL: process.env.OPENAI_BASE_URL } }
      : {}),
  });

  return model;
}

const prompt = PromptTemplate.fromTemplate(`
You are a developer productivity coach. Analyze this GitHub activity and write a performance report.

Developer: @{username}
Week {weekNumber} of {year}
- Commits: {commits}
- Pull Requests: {prs}
- Issues: {issues}
- Current streak: {streakDays} days
- Top language: {topLanguage}

{format_instructions}
`);

export const aiService = {
  isConfigured: (): boolean => Boolean(process.env.OPENAI_API_KEY),

  async generateWeeklyReport(data: WeeklyReportInput): Promise<GeneratedWeeklyReport> {
    const formatted = await prompt.format({
      ...data,
      topLanguage: data.topLanguage ?? 'various languages',
      format_instructions: parser.getFormatInstructions(),
    });

    const response = await getModel().invoke(formatted);
    const content =
      typeof response.content === 'string'
        ? response.content
        : JSON.stringify(response.content);

    const parsed = await parser.parse(content);

    return {
      summary: parsed.summary,
      highlights: parsed.highlights,
      suggestions: parsed.suggestions,
      // Prisma stores score as Int, and the LLM may return a float or go off-schema.
      score: Math.max(0, Math.min(100, Math.round(parsed.score))),
    };
  },
};
