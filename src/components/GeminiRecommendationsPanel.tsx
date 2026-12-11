import React from "react";
import { RefreshCw, Download, AlertCircle, CheckCircle2 } from "lucide-react";
import type { DatasetProfile, GeminiAnalyticsReport } from "../types/analytics";

interface GeminiRecommendationsPanelProps {
  profile: DatasetProfile;
  report: GeminiAnalyticsReport | null;
  isLoading: boolean;
  error: string | null;
  customGoal: string;
  onCustomGoalChange: (val: string) => void;
  onRegenerate: () => void;
  onExportReport: () => void;
}

export const GeminiRecommendationsPanel: React.FC<
  GeminiRecommendationsPanelProps
> = ({
  profile,
  report,
  isLoading,
  error,
  customGoal,
  onCustomGoalChange,
  onRegenerate,
  onExportReport,
}) => {
  return (
    <section className="space-y-8 border-t border-slate-200 pt-10">
      {/* Section Header + Re-run with custom goal */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-500">
            Dynamic Gemini API Advisory · Grounded in {profile.fileName}
          </p>
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            ML Algorithms &amp; Analytical Strategy
          </h2>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <input
            type="text"
            value={customGoal}
            onChange={(e) => onCustomGoalChange(e.target.value)}
            placeholder="Refine analytical focus (optional)..."
            aria-label="Refine analytical focus"
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none sm:w-64"
          />
          <button
            type="button"
            disabled={isLoading}
            onClick={onRegenerate}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>{isLoading ? "Analyzing Dataset..." : report ? "Regenerate Advice" : "Generate AI Recommendations"}</span>
          </button>
          {report && (
            <button
              type="button"
              onClick={onExportReport}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export Markdown</span>
            </button>
          )}
        </div>
      </div>

      {/* Loading skeleton */}
      {isLoading && (
        <div
          aria-busy="true"
          className="rounded-xl border border-slate-200 bg-white p-8 space-y-6"
        >
          <div className="space-y-2">
            <div className="h-4 w-56 rounded bg-slate-200 animate-pulse" />
            <div className="h-3 w-full max-w-2xl rounded bg-slate-100 animate-pulse" />
            <div className="h-3 w-3/4 rounded bg-slate-100 animate-pulse" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            <div className="h-36 rounded-lg border border-slate-100 bg-slate-50 animate-pulse" />
            <div className="h-36 rounded-lg border border-slate-100 bg-slate-50 animate-pulse" />
          </div>
          <p className="text-xs text-slate-500">
            Gemini is evaluating {profile.columnCount} columns across{" "}
            {profile.rowCount.toLocaleString()} records to formulate objectives and rank algorithms...
          </p>
        </div>
      )}

      {/* Error state */}
      {!isLoading && error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-red-900">
                Gemini Analysis Failed
              </h3>
              <p className="text-xs text-red-800">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRegenerate}
            className="rounded-lg bg-red-700 px-4 py-2 text-xs font-medium text-white hover:bg-red-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Retry Analysis
          </button>
        </div>
      )}

      {/* Populated Report */}
      {!isLoading && report && (
        <div className="space-y-10">
          {/* 01. Domain Summary & Preprocessing */}
          <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-200">
            <div className="p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-base font-semibold text-slate-900">
                  01. Domain Context &amp; Data Readiness
                </h3>
                <span className="text-xs font-medium text-slate-700">
                  Verdict: {report.dataQualityAndPreprocessing.overallReadiness}
                </span>
              </div>
              <p className="text-sm leading-relaxed text-slate-700 max-w-4xl">
                {report.datasetDomainSummary}
              </p>
            </div>

            {report.dataQualityAndPreprocessing.criticalIssues.length > 0 && (
              <div className="p-6 space-y-4">
                <h4 className="text-xs font-semibold tracking-wide text-slate-500">
                  Identified Quality Issues &amp; Remediation
                </h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="pb-2.5 pr-4 font-medium">Issue</th>
                        <th className="pb-2.5 pr-4 font-medium">Affected Columns</th>
                        <th className="pb-2.5 pr-4 font-medium">Analytical Impact</th>
                        <th className="pb-2.5 font-medium">Recommended Remediation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {report.dataQualityAndPreprocessing.criticalIssues.map(
                        (item, idx) => (
                          <tr key={idx}>
                            <td className="py-3 pr-4 font-medium text-slate-900 align-top">
                              {item.issue}
                            </td>
                            <td className="py-3 pr-4 font-mono text-slate-700 align-top">
                              {item.affectedColumns.join(", ") || "All"}
                            </td>
                            <td className="py-3 pr-4 text-slate-600 align-top">
                              {item.impact}
                            </td>
                            <td className="py-3 text-slate-800 align-top">
                              {item.remediationStep}
                            </td>
                          </tr>
                        )
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="p-6 space-y-4">
              <h4 className="text-xs font-semibold tracking-wide text-slate-500">
                Recommended Preprocessing Pipeline
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="pb-2.5 pr-4 font-medium w-14">Step</th>
                      <th className="pb-2.5 pr-4 font-medium">Operation</th>
                      <th className="pb-2.5 pr-4 font-medium">Technique</th>
                      <th className="pb-2.5 pr-4 font-medium">Target Columns</th>
                      <th className="pb-2.5 font-medium">Rationale</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {report.dataQualityAndPreprocessing.preprocessingPipeline.map(
                      (step) => (
                        <tr key={step.stepOrder}>
                          <td className="py-3 pr-4 font-mono text-slate-500 tabular-nums align-top">
                            0{step.stepOrder}
                          </td>
                          <td className="py-3 pr-4 font-medium text-slate-900 align-top">
                            {step.stepName}
                          </td>
                          <td className="py-3 pr-4 text-blue-800 font-medium align-top">
                            {step.technique}
                          </td>
                          <td className="py-3 pr-4 font-mono text-slate-700 align-top">
                            {step.targetColumns.join(", ") || "Dataset-wide"}
                          </td>
                          <td className="py-3 text-slate-600 align-top">
                            {step.rationale}
                          </td>
                        </tr>
                      )
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* 02. Analytical Objectives & Best Algorithm Per Objective */}
          <div className="space-y-4">
            <div className="space-y-1">
              <h3 className="font-display text-base font-semibold text-slate-900">
                02. Analytical Objectives, Target &amp; Feature Mapping
              </h3>
              <p className="text-xs text-slate-500">
                Each objective identifies the target variable, input features, columns to exclude, and the single best-suited algorithm.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {report.analyticalObjectives.map((obj, idx) => (
                <div
                  key={obj.id || idx}
                  className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <span>Objective 0{idx + 1}</span>
                      <span className="font-medium text-slate-700">
                        {obj.problemType}
                      </span>
                    </div>
                    <h4 className="font-display text-base font-semibold text-slate-900">
                      {obj.title}
                    </h4>
                    <p className="text-xs leading-relaxed text-slate-600">
                      {obj.businessQuestion}
                    </p>

                    <div className="pt-2 space-y-2.5 border-t border-slate-100 text-xs">
                      <div className="flex items-baseline justify-between gap-4">
                        <span className="text-slate-500 shrink-0">Target Variable</span>
                        <span className="font-mono font-medium text-slate-900 text-right">
                          {obj.targetVariable ?? "None (Unsupervised)"}
                        </span>
                      </div>
                      <div className="space-y-1">
                        <span className="text-slate-500 block">
                          Recommended Input Variables
                        </span>
                        <p className="font-mono text-slate-800 leading-relaxed">
                          {obj.inputVariables.join(", ")}
                        </p>
                      </div>
                      {obj.excludedVariables.length > 0 && (
                        <div className="space-y-1">
                          <span className="text-slate-500 block">
                            Excluded Variables
                          </span>
                          <ul className="space-y-1 text-slate-600">
                            {obj.excludedVariables.map((ex, i) => (
                              <li key={i}>
                                <span className="font-mono text-slate-800">
                                  {ex.column}
                                </span>{" "}
                                — {ex.reason}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="border-t border-slate-200 pt-4 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                      <span>Best-Suited Algorithm: {obj.bestAlgorithm}</span>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-600">
                      {obj.bestAlgorithmJustification}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 03. Ranked ML Algorithms */}
          <div className="space-y-4">
            <div className="space-y-1">
              <h3 className="font-display text-base font-semibold text-slate-900">
                03. Ranked Machine Learning Algorithms
              </h3>
              <p className="text-xs text-slate-500">
                Dynamically selected and ranked by suitability for your dataset&apos;s feature types, sample size, and distributional properties.
              </p>
            </div>

            <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
              {report.recommendedAlgorithms.map((algo) => (
                <div key={algo.rank} className="p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                    <div className="flex items-baseline gap-3">
                      <span className="font-mono text-sm font-semibold text-blue-700 tabular-nums">
                        #{algo.rank}
                      </span>
                      <h4 className="font-display text-base font-semibold text-slate-900">
                        {algo.algorithmName}
                      </h4>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span>{algo.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>Objective: {algo.addressedObjective}</span>
                    </div>
                  </div>

                  <p className="text-sm leading-relaxed text-slate-700">
                    {algo.suitabilityRationale}
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2 text-xs">
                    <div className="space-y-1.5">
                      <span className="font-semibold text-slate-800 block">
                        Strengths for This Dataset
                      </span>
                      <ul className="space-y-1 text-slate-600 list-disc pl-4">
                        {algo.strengthsForThisData.map((s, i) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-1.5">
                      <span className="font-semibold text-slate-800 block">
                        Configuration &amp; Setup Notes
                      </span>
                      <ul className="space-y-1 text-slate-600 list-disc pl-4">
                        {algo.keySetupNotes.map((n, i) => (
                          <li key={i}>{n}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-1.5">
                      <span className="font-semibold text-slate-800 block">
                        Limitations &amp; Risks
                      </span>
                      <ul className="space-y-1 text-slate-600 list-disc pl-4">
                        {algo.limitationsAndRisks.map((l, i) => (
                          <li key={i}>{l}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 04. Statistical & Exploratory Techniques */}
          <div className="space-y-4">
            <h3 className="font-display text-base font-semibold text-slate-900">
              04. Statistical &amp; Analytical Techniques
            </h3>
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 font-medium">
                    <th className="py-3 px-4">Technique</th>
                    <th className="py-3 px-4">Analytical Purpose</th>
                    <th className="py-3 px-4">Applicable Columns</th>
                    <th className="py-3 px-4">Expected Insight</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {report.statisticalTechniques.map((tech, idx) => (
                    <tr key={idx}>
                      <td className="py-3.5 px-4 font-semibold text-slate-900 align-top">
                        {tech.techniqueName}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 align-top">
                        {tech.purpose}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-700 align-top">
                        {tech.applicableColumns.join(", ")}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 align-top">
                        {tech.expectedInsight}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 05. Business Applications, Outcomes & Limitations */}
          <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-200">
            <div className="p-6 space-y-4">
              <h3 className="font-display text-base font-semibold text-slate-900">
                05. Business Applications, Expected Outcomes &amp; Limitations
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {report.businessApplicationsAndOutcomes.applications.map(
                  (app, idx) => (
                    <div key={idx} className="space-y-1.5 text-xs">
                      <p className="text-slate-500 font-medium">
                        Stakeholder: {app.stakeholder}
                      </p>
                      <h4 className="font-display text-sm font-semibold text-slate-900">
                        {app.useCase}
                      </h4>
                      <p className="text-slate-600 leading-relaxed">
                        {app.actionability}
                      </p>
                    </div>
                  )
                )}
              </div>
            </div>

            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-8 text-xs">
              <div className="space-y-2">
                <h4 className="font-semibold text-slate-900">
                  Expected Measurable Outcomes
                </h4>
                <ul className="space-y-1.5 text-slate-600 list-disc pl-4">
                  {report.businessApplicationsAndOutcomes.expectedOutcomes.map(
                    (o, i) => (
                      <li key={i}>{o}</li>
                    )
                  )}
                </ul>
              </div>
              <div className="space-y-2">
                <h4 className="font-semibold text-slate-900">
                  Key Methodological &amp; Data Limitations
                </h4>
                <ul className="space-y-1.5 text-slate-600 list-disc pl-4">
                  {report.businessApplicationsAndOutcomes.keyLimitations.map(
                    (l, i) => (
                      <li key={i}>{l}</li>
                    )
                  )}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
