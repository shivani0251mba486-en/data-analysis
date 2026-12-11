import {
  formatGeminiError,
  generateAdvisorFollowUpAnswer,
} from "../server/geminiAdvisor";
import type {
  AdvisorFollowUpMessage,
  DatasetProfile,
  GeminiAnalyticsReport,
} from "../src/types/analytics";

interface ApiRequest {
  method?: string;
  body?: {
    profile?: DatasetProfile;
    report?: GeminiAnalyticsReport | null;
    question?: string;
    history?: AdvisorFollowUpMessage[];
  };
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (body: unknown) => void;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed. Use POST." });
    return;
  }

  try {
    const body =
      typeof req.body === "string" ? JSON.parse(req.body) : req.body ?? {};
    const { profile, report, question, history } = body as {
      profile?: DatasetProfile;
      report?: GeminiAnalyticsReport | null;
      question?: string;
      history?: AdvisorFollowUpMessage[];
    };

    if (!profile || !question || !question.trim()) {
      res.status(400).json({
        error: "Both a dataset profile and a non-empty question are required.",
      });
      return;
    }

    const answer = await generateAdvisorFollowUpAnswer({
      profile,
      report,
      question,
      history,
    });
    res.status(200).json({ answer });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
}
