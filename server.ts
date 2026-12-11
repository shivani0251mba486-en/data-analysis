import "dotenv/config";
import express, { Request, Response } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import {
  formatGeminiError,
  generateAdvisorFollowUpAnswer,
  generateDatasetAnalysisReport,
  MODEL_NAME,
} from "./server/geminiAdvisor";
import type {
  AdvisorFollowUpMessage,
  DatasetProfile,
  GeminiAnalyticsReport,
} from "./src/types/analytics";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "4mb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ status: "ok", model: MODEL_NAME });
  });

  app.post("/api/analyze", async (req: Request, res: Response) => {
    try {
      const { profile, customGoal } = req.body as {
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
      res.json({ report });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post("/api/ask-advisor", async (req: Request, res: Response) => {
    try {
      const { profile, report, question, history } = req.body as {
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
      res.json({ answer });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("/{*path}", (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, "index.html");
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send("Build artifacts not found.");
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, "0.0.0.0", () => {
    console.log(`AI-Powered Data Analytics Advisor listening on port ${port}`);
  });
}

startServer();
