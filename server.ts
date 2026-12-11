import "dotenv/config";
import express, { Request, Response } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import type {
  AdvisorFollowUpMessage,
  DatasetProfile,
  GeminiAnalyticsReport,
} from "./src/types/analytics";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MODEL_NAME = "gemini-4-hydrogen";

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error(
      "GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets."
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const status =
        typeof err === "object" && err !== null && "status" in err
          ? Number((err as { status?: unknown }).status)
          : 0;
      const isRetryable = status === 429 || (status >= 500 && status < 600);
      if (!isRetryable || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 800 * attempt));
    }
  }
  throw lastError;
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const rawMessage =
    err instanceof Error ? err.message : "Unexpected error calling Gemini API.";
  const status =
    typeof err === "object" && err !== null && "status" in err
      ? Number((err as { status?: unknown }).status)
      : 500;

  if (
    status === 403 ||
    rawMessage.includes("PERMISSION_DENIED") ||
    rawMessage.includes("API_KEY_INVALID")
  ) {
    return {
      status: 403,
      message:
        "Gemini API key was rejected or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets.",
    };
  }
  if (status === 429 || rawMessage.includes("RESOURCE_EXHAUSTED")) {
    return {
      status: 429,
      message:
        "Gemini API quota exceeded. Please wait a moment and try again or check your billing quota in Settings > Secrets.",
    };
  }
  if (status === 404 || rawMessage.includes("NOT_FOUND")) {
    return {
      status: 404,
      message: `Requested Gemini model (${MODEL_NAME}) was not found or is currently unavailable.`,
    };
  }
  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: rawMessage,
  };
}

function buildDatasetPromptContext(
  profile: DatasetProfile,
  customGoal?: string
): string {
  const columnSummaries = profile.columns.map((col) => {
    const parts: string[] = [
      `- Column "${col.name}"`,
      `Type: ${col.inferredType}`,
      `Missing: ${col.missingCount}/${profile.rowCount} (${col.missingPct.toFixed(1)}%)`,
      `Unique: ${col.uniqueCount} (${col.uniquePct.toFixed(1)}%)`,
    ];
    if (col.numericStats) {
      const s = col.numericStats;
      parts.push(
        `Numeric[min=${s.min}, max=${s.max}, mean=${s.mean.toFixed(3)}, median=${s.median.toFixed(3)}, std=${s.stdDev.toFixed(3)}, skew=${s.skewness.toFixed(2)}, outliers=${s.outlierCount}, zeros=${s.zerosCount}]`
      );
    }
    if (col.topCategories && col.topCategories.length > 0) {
      const top = col.topCategories
        .slice(0, 5)
        .map((c) => `"${c.value}" (${c.pct.toFixed(1)}%)`)
        .join(", ");
      parts.push(`TopCategories=[${top}]`);
    }
    if (col.dateRange) {
      parts.push(
        `DateRange=[${col.dateRange.minDate} to ${col.dateRange.maxDate}, ${col.dateRange.spanDays} days]`
      );
    }
    if (col.flags.length > 0) {
      parts.push(`Flags=[${col.flags.join("; ")}]`);
    }
    if (col.sampleValues.length > 0) {
      parts.push(`Samples=[${col.sampleValues.slice(0, 4).join(", ")}]`);
    }
    return parts.join(" | ");
  });

  const correlationLines =
    profile.correlations.length > 0
      ? profile.correlations
          .slice(0, 12)
          .map(
            (c) =>
              `- ${c.colA} <-> ${c.colB}: Pearson r = ${c.r.toFixed(3)}`
          )
          .join("\n")
      : "None computed or fewer than 2 numeric columns.";

  const qualityLines =
    profile.qualityIssues.length > 0
      ? profile.qualityIssues
          .map(
            (q) =>
              `- [${q.severity.toUpperCase()}] ${q.title} (${q.metric}): ${q.details} | Columns: ${q.affectedColumns.join(", ") || "Dataset-wide"}`
          )
          .join("\n")
      : "No major automated quality anomalies flagged.";

  const sampleRows = profile.previewRows.slice(0, 8);

  return [
    `DATASET OVERVIEW`,
    `File Name: ${profile.fileName} (${profile.fileFormat.toUpperCase()}${profile.sheetName ? `, Sheet: ${profile.sheetName}` : ""})`,
    `Dimensions: ${profile.rowCount} rows x ${profile.columnCount} columns`,
    `Duplicate Rows: ${profile.duplicateRowCount}`,
    `Total Missing Cells: ${profile.totalMissingCells} (${profile.overallMissingPct.toFixed(2)}%)`,
    customGoal && customGoal.trim()
      ? `USER-SPECIFIED ANALYTICAL FOCUS: ${customGoal.trim()}`
      : `USER-SPECIFIED ANALYTICAL FOCUS: None provided (discover the highest-value business and ML objectives automatically).`,
    ``,
    `COLUMN PROFILES (${profile.columns.length} columns):`,
    ...columnSummaries,
    ``,
    `AUTOMATED DATA QUALITY OBSERVATIONS:`,
    qualityLines,
    ``,
    `NOTABLE NUMERIC CORRELATIONS:`,
    correlationLines,
    ``,
    `SAMPLE ROWS (first ${sampleRows.length} rows):`,
    JSON.stringify(sampleRows, null, 2),
  ].join("\n");
}

const REPORT_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    datasetDomainSummary: {
      type: Type.STRING,
      description:
        "Clear, specific summary of what this dataset represents, its domain, granularity, and overall analytical suitability.",
    },
    dataQualityAndPreprocessing: {
      type: Type.OBJECT,
      properties: {
        overallReadiness: {
          type: Type.STRING,
          description:
            "Short readiness verdict such as 'Ready with Minor Cleaning', 'Moderate Preprocessing Required', or 'Heavy Cleaning Required'.",
        },
        criticalIssues: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              issue: { type: Type.STRING },
              affectedColumns: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              impact: { type: Type.STRING },
              remediationStep: { type: Type.STRING },
            },
            required: ["issue", "affectedColumns", "impact", "remediationStep"],
          },
        },
        preprocessingPipeline: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              stepOrder: { type: Type.INTEGER },
              stepName: { type: Type.STRING },
              technique: { type: Type.STRING },
              targetColumns: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              rationale: { type: Type.STRING },
            },
            required: [
              "stepOrder",
              "stepName",
              "technique",
              "targetColumns",
              "rationale",
            ],
          },
        },
      },
      required: ["overallReadiness", "criticalIssues", "preprocessingPipeline"],
    },
    analyticalObjectives: {
      type: Type.ARRAY,
      description:
        "2 to 4 distinct, high-value analytical objectives grounded in the dataset columns, including target variables, input features, excluded columns (IDs/leakage), and the single best-suited algorithm with justification.",
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          title: { type: Type.STRING },
          problemType: { type: Type.STRING },
          targetVariable: { type: Type.STRING, nullable: true },
          inputVariables: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          excludedVariables: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                column: { type: Type.STRING },
                reason: { type: Type.STRING },
              },
              required: ["column", "reason"],
            },
          },
          businessQuestion: { type: Type.STRING },
          bestAlgorithm: { type: Type.STRING },
          bestAlgorithmJustification: { type: Type.STRING },
        },
        required: [
          "id",
          "title",
          "problemType",
          "inputVariables",
          "excludedVariables",
          "businessQuestion",
          "bestAlgorithm",
          "bestAlgorithmJustification",
        ],
      },
    },
    recommendedAlgorithms: {
      type: Type.ARRAY,
      description:
        "4 to 6 machine learning algorithms ranked by overall suitability (rank 1 = highest). Do NOT restrict to any fixed predefined algorithm list; pick the best algorithms across supervised, unsupervised, time-series, NLP, anomaly detection, causal, survival, or deep tabular models as appropriate for this exact dataset.",
      items: {
        type: Type.OBJECT,
        properties: {
          rank: { type: Type.INTEGER },
          algorithmName: { type: Type.STRING },
          category: { type: Type.STRING },
          addressedObjective: { type: Type.STRING },
          suitabilityRationale: { type: Type.STRING },
          keySetupNotes: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          strengthsForThisData: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          limitationsAndRisks: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: [
          "rank",
          "algorithmName",
          "category",
          "addressedObjective",
          "suitabilityRationale",
          "keySetupNotes",
          "strengthsForThisData",
          "limitationsAndRisks",
        ],
      },
    },
    statisticalTechniques: {
      type: Type.ARRAY,
      description:
        "3 to 5 relevant statistical and exploratory analytical techniques tailored to the column types and business questions.",
      items: {
        type: Type.OBJECT,
        properties: {
          techniqueName: { type: Type.STRING },
          purpose: { type: Type.STRING },
          applicableColumns: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          expectedInsight: { type: Type.STRING },
        },
        required: [
          "techniqueName",
          "purpose",
          "applicableColumns",
          "expectedInsight",
        ],
      },
    },
    businessApplicationsAndOutcomes: {
      type: Type.OBJECT,
      properties: {
        applications: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              useCase: { type: Type.STRING },
              stakeholder: { type: Type.STRING },
              actionability: { type: Type.STRING },
            },
            required: ["useCase", "stakeholder", "actionability"],
          },
        },
        expectedOutcomes: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        keyLimitations: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
      },
      required: ["applications", "expectedOutcomes", "keyLimitations"],
    },
  },
  required: [
    "datasetDomainSummary",
    "dataQualityAndPreprocessing",
    "analyticalObjectives",
    "recommendedAlgorithms",
    "statisticalTechniques",
    "businessApplicationsAndOutcomes",
  ],
};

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

      const ai = getGeminiClient();
      const datasetContext = buildDatasetPromptContext(profile, customGoal);

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Analyze the following uploaded dataset profile and produce a thorough, dataset-specific Machine Learning & Business Analytics Advisory Report.\n\n${datasetContext}`,
          config: {
            systemInstruction: [
              "You are a Principal Data Scientist and Enterprise Analytics Advisor.",
              "Your task is to inspect an uploaded dataset's structural profile, column statistics, missingness, correlations, and sample rows, and deliver tailored, rigorous analytical recommendations.",
              "STRICT GROUNDING RULES:",
              "1. Every analytical objective, preprocessing step, algorithm justification, and statistical technique MUST explicitly reference the actual column names, row count, data types, and statistical properties observed in the provided dataset.",
              "2. Do NOT restrict yourself to a predefined list of algorithms. Recommend whichever ML, statistical, time-series, NLP, anomaly detection, survival, causal, or clustering algorithms are genuinely optimal for THIS dataset's size, feature types, target structure, class/target skewness, and missingness.",
              "3. For each analytical objective, explicitly identify the target variable (or null if unsupervised), relevant input variables, columns to exclude (such as identifiers, constants, or leakage columns), and the single best-suited algorithm with concrete justification.",
              "4. Identify realistic data quality issues, preprocessing steps in logical order, complementary statistical tests/techniques, practical business applications, expected outcomes, and honest methodological or data limitations.",
              "5. Keep prose crisp, executive-ready, and free of generic boilerplate.",
            ].join("\n"),
            responseMimeType: "application/json",
            responseSchema: REPORT_RESPONSE_SCHEMA,
            thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          },
        })
      );

      const rawText = (response.text ?? "").trim();
      if (!rawText) {
        res.status(502).json({
          error: "Gemini API returned an empty response. Please try again.",
        });
        return;
      }

      const parsed = JSON.parse(rawText) as Omit<GeminiAnalyticsReport, "meta">;
      const report: GeminiAnalyticsReport = {
        ...parsed,
        recommendedAlgorithms: [...(parsed.recommendedAlgorithms ?? [])].sort(
          (a, b) => a.rank - b.rank
        ),
        meta: {
          model: MODEL_NAME,
          generatedAt: new Date().toISOString(),
          customGoal: customGoal?.trim() || undefined,
        },
      };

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

      const ai = getGeminiClient();
      const datasetContext = buildDatasetPromptContext(profile);
      const reportSummary = report
        ? `\nPREVIOUS ADVISORY REPORT SUMMARY:\nDomain: ${report.datasetDomainSummary}\nObjectives: ${report.analyticalObjectives.map((o) => `${o.title} (Best: ${o.bestAlgorithm}, Target: ${o.targetVariable ?? "Unsupervised"})`).join("; ")}\nTop Ranked Algorithms: ${report.recommendedAlgorithms.map((a) => `#${a.rank} ${a.algorithmName}`).join(", ")}`
        : "";

      const conversationHistory = (history ?? [])
        .slice(-6)
        .map((m) => `${m.role === "user" ? "User" : "Advisor"}: ${m.content}`)
        .join("\n\n");

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: [
            datasetContext,
            reportSummary,
            conversationHistory
              ? `\nCONVERSATION HISTORY:\n${conversationHistory}`
              : "",
            `\nUSER QUESTION:\n${question.trim()}`,
          ]
            .filter(Boolean)
            .join("\n"),
          config: {
            systemInstruction:
              "You are a Principal Data Scientist advising on the uploaded dataset. Answer concisely and practically in plain markdown-free prose or clean numbered steps, citing exact column names and statistics from the dataset profile. Do not invent columns or values that are not in the dataset.",
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        })
      );

      const answer = (response.text ?? "").trim();
      if (!answer) {
        res.status(502).json({
          error: "Gemini API returned an empty response.",
        });
        return;
      }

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
