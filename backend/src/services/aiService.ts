// Day 9 replaces this placeholder with LangChain.js + GPT-4o structured output.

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

export const aiService = {
  async generateWeeklyReport(_data: WeeklyReportInput): Promise<GeneratedWeeklyReport> {
    throw new Error('aiService.generateWeeklyReport is not implemented yet (Day 9)');
  },
};
