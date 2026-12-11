import {
  formatGeminiError,
  generateDatasetAnalysisReport,
} from "../server/geminiAdvisor";
import type { DatasetProfile } from "../src/types/analytics";

interface ApiRequest {
  method?: string;
  body?: {
    profile?: DatasetProfile;
    customGoal?: string;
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
    const { profile, customGoal } = body as {
      profile?: DatasetProfile;
      customGoal?: string;
    };

    if (
      !profile ||
      !Array.isArray(profile.columns) ||
      profile.columns.length === 0
    ) {
      res.status(400).json({
        error: "A valid dataset profile with at least one column is required.",
      });
      return;
    }

    const report = await generateDatasetAnalysisReport(profile, customGoal);
    res.status(200).json({ report });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
}
