import { useCallback, useRef, useState } from "react";
import { DatasetUploadView } from "./components/DatasetUploadView";
import { DataProfilingPanel } from "./components/DataProfilingPanel";
import { GeminiRecommendationsPanel } from "./components/GeminiRecommendationsPanel";
import { AdvisorFollowUpPanel } from "./components/AdvisorFollowUpPanel";
import { parseCsvString, parseDatasetFile } from "./utils/datasetProfiler";
import { downloadMarkdownReport } from "./utils/exportReport";
import type { SampleDatasetDescriptor } from "./data/sampleDatasets";
import type {
  AdvisorFollowUpMessage,
  DatasetProfile,
  GeminiAnalyticsReport,
} from "./types/analytics";

export default function App() {
  const [activeFile, setActiveFile] = useState<File | null>(null);
  const [profile, setProfile] = useState<DatasetProfile | null>(null);
  const [report, setReport] = useState<GeminiAnalyticsReport | null>(null);
  const [customGoal, setCustomGoal] = useState("");

  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const [followUpMessages, setFollowUpMessages] = useState<
    AdvisorFollowUpMessage[]
  >([]);
  const [isAskingFollowUp, setIsAskingFollowUp] = useState(false);
  const [followUpError, setFollowUpError] = useState<string | null>(null);

  const quickFileInputRef = useRef<HTMLInputElement>(null);

  const parseApiJson = async <T,>(res: Response): Promise<T> => {
    const rawText = await res.text();
    try {
      return JSON.parse(rawText) as T;
    } catch {
      const preview = rawText.slice(0, 140).trim();
      throw new Error(
        `API returned HTTP ${res.status} (non-JSON response${preview ? `: "${preview}"` : ""}). Ensure the backend API routes (/api/*) and GEMINI_API_KEY are active.`
      );
    }
  };

  const runGeminiAnalysis = useCallback(
    async (targetProfile: DatasetProfile, goalText: string) => {
      setIsAnalyzing(true);
      setAnalysisError(null);
      try {
        const res = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            profile: targetProfile,
            customGoal: goalText.trim() || undefined,
          }),
        });
        const data = await parseApiJson<{
          report?: GeminiAnalyticsReport;
          error?: string;
        }>(res);
        if (!res.ok || !data.report) {
          throw new Error(
            data.error || `Server returned status ${res.status}.`
          );
        }
        setReport(data.report);
      } catch (err) {
        setAnalysisError(
          err instanceof Error
            ? err.message
            : "Failed to generate Gemini recommendations."
        );
      } finally {
        setIsAnalyzing(false);
      }
    },
    []
  );

  const handleDatasetLoaded = useCallback(
    async (loadedProfile: DatasetProfile, sourceFile: File | null) => {
      setActiveFile(sourceFile);
      setProfile(loadedProfile);
      setReport(null);
      setFollowUpMessages([]);
      setFollowUpError(null);
      setAnalysisError(null);

      // Scroll smoothly to profiling section on load
      requestAnimationFrame(() => {
        document
          .getElementById("profiling")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      });

      await runGeminiAnalysis(loadedProfile, customGoal);
    },
    [customGoal, runGeminiAnalysis]
  );

  const handleFileSelected = async (file: File) => {
    setIsParsing(true);
    setParseError(null);
    try {
      const parsedProfile = await parseDatasetFile(file);
      await handleDatasetLoaded(parsedProfile, file);
    } catch (err) {
      setParseError(
        err instanceof Error ? err.message : "Failed to parse uploaded file."
      );
    } finally {
      setIsParsing(false);
    }
  };

  const handleSampleSelected = async (sample: SampleDatasetDescriptor) => {
    setIsParsing(true);
    setParseError(null);
    try {
      const sizeBytes = new Blob([sample.csvContent]).size;
      const parsedProfile = await parseCsvString(
        sample.csvContent,
        sample.fileName,
        sizeBytes
      );
      await handleDatasetLoaded(parsedProfile, null);
    } catch (err) {
      setParseError(
        err instanceof Error ? err.message : "Failed to load sample dataset."
      );
    } finally {
      setIsParsing(false);
    }
  };

  const handleSheetChange = async (sheetName: string) => {
    if (!activeFile) return;
    setIsParsing(true);
    setParseError(null);
    try {
      const parsedProfile = await parseDatasetFile(activeFile, sheetName);
      await handleDatasetLoaded(parsedProfile, activeFile);
    } catch (err) {
      setParseError(
        err instanceof Error ? err.message : "Failed to parse worksheet."
      );
    } finally {
      setIsParsing(false);
    }
  };

  const handleAskFollowUp = async (question: string) => {
    if (!profile) return;
    const userMsg: AdvisorFollowUpMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: question,
      timestamp: new Date().toISOString(),
    };
    const nextHistory = [...followUpMessages, userMsg];
    setFollowUpMessages(nextHistory);
    setIsAskingFollowUp(true);
    setFollowUpError(null);

    try {
      const res = await fetch("/api/ask-advisor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile,
          report,
          question,
          history: followUpMessages,
        }),
      });
      const data = await parseApiJson<{ answer?: string; error?: string }>(res);
      if (!res.ok || !data.answer) {
        throw new Error(data.error || `Server returned status ${res.status}.`);
      }
      const assistantMsg: AdvisorFollowUpMessage = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: data.answer,
        timestamp: new Date().toISOString(),
      };
      setFollowUpMessages([...nextHistory, assistantMsg]);
    } catch (err) {
      setFollowUpError(
        err instanceof Error ? err.message : "Failed to contact Gemini advisor."
      );
    } finally {
      setIsAskingFollowUp(false);
    }
  };

  const scrollToSection = (id: string) => {
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Hidden quick file input for top-bar CTA */}
      <input
        ref={quickFileInputRef}
        type="file"
        accept=".csv,.xlsx,.xls"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFileSelected(f);
          e.target.value = "";
        }}
        className="hidden"
        aria-label="Quick upload CSV or Excel dataset"
      />

      {/* Top Navigation Bar: strict 3-zone contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="max-w-[1320px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#upload"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection("upload");
            }}
            className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Data Analytics Advisor
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={() => scrollToSection("upload")}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Upload
            </button>
            <button
              type="button"
              disabled={!profile}
              onClick={() => scrollToSection("profiling")}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Data Profile
            </button>
            <button
              type="button"
              disabled={!profile}
              onClick={() => scrollToSection("strategy")}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
            >
              ML Strategy
            </button>
            <button
              type="button"
              disabled={!profile}
              onClick={() => scrollToSection("consultation")}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Ask Advisor
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => quickFileInputRef.current?.click()}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Upload Dataset
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1320px] w-full mx-auto px-6 py-10 space-y-12">
        <div id="upload" className="scroll-mt-24">
          <DatasetUploadView
            onFileSelected={handleFileSelected}
            onSampleSelected={handleSampleSelected}
            customGoal={customGoal}
            onCustomGoalChange={setCustomGoal}
            isParsing={isParsing}
            error={parseError}
            hasActiveDataset={Boolean(profile)}
          />
        </div>

        {profile && (
          <>
            <div id="profiling" className="scroll-mt-24 border-t border-slate-200 pt-10">
              <DataProfilingPanel
                profile={profile}
                onSheetChange={activeFile ? handleSheetChange : undefined}
              />
            </div>

            <div id="strategy" className="scroll-mt-24">
              <GeminiRecommendationsPanel
                profile={profile}
                report={report}
                isLoading={isAnalyzing}
                error={analysisError}
                customGoal={customGoal}
                onCustomGoalChange={setCustomGoal}
                onRegenerate={() => runGeminiAnalysis(profile, customGoal)}
                onExportReport={() => {
                  if (report) downloadMarkdownReport(profile, report);
                }}
              />
            </div>

            <div id="consultation" className="scroll-mt-24">
              <AdvisorFollowUpPanel
                profile={profile}
                report={report}
                messages={followUpMessages}
                onSendQuestion={handleAskFollowUp}
                isAsking={isAskingFollowUp}
                error={followUpError}
              />
            </div>
          </>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-[1320px] mx-auto px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>AI-Powered Data Analytics Advisor</span>
          <span>
            Supports CSV &amp; Excel (.xlsx / .xls) · Dynamic Gemini API Recommendations
          </span>
        </div>
      </footer>
    </div>
  );
}
