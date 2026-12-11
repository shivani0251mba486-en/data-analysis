import type { DatasetProfile, GeminiAnalyticsReport } from "../types/analytics";

export function buildMarkdownReport(
  profile: DatasetProfile,
  report: GeminiAnalyticsReport
): string {
  const lines: string[] = [];

  lines.push(`# AI-Powered Data Analytics Advisory Report`);
  lines.push(`**Dataset:** ${profile.fileName} (${profile.fileFormat.toUpperCase()})`);
  if (profile.sheetName) {
    lines.push(`**Worksheet:** ${profile.sheetName}`);
  }
  lines.push(
    `**Dimensions:** ${profile.rowCount.toLocaleString()} rows × ${profile.columnCount} columns`
  );
  lines.push(
    `**Missing Cells:** ${profile.totalMissingCells.toLocaleString()} (${profile.overallMissingPct.toFixed(2)}%)`
  );
  lines.push(`**Duplicate Rows:** ${profile.duplicateRowCount.toLocaleString()}`);
  lines.push(`**Generated At:** ${new Date(report.meta.generatedAt).toLocaleString()}`);
  if (report.meta.customGoal) {
    lines.push(`**Analytical Focus:** ${report.meta.customGoal}`);
  }
  lines.push("");

  lines.push(`## 1. Domain Context & Data Readiness`);
  lines.push(`**Readiness Verdict:** ${report.dataQualityAndPreprocessing.overallReadiness}`);
  lines.push("");
  lines.push(report.datasetDomainSummary);
  lines.push("");

  lines.push(`### Column Summary`);
  lines.push(`| Column | Type | Missing | Unique | Flags |`);
  lines.push(`| --- | --- | ---: | ---: | --- |`);
  for (const col of profile.columns) {
    lines.push(
      `| ${col.name} | ${col.inferredType} | ${col.missingPct.toFixed(1)}% | ${col.uniqueCount} | ${col.flags.join("; ") || "Nominal"} |`
    );
  }
  lines.push("");

  if (report.dataQualityAndPreprocessing.criticalIssues.length > 0) {
    lines.push(`### Data Quality Issues & Remediation`);
    for (const issue of report.dataQualityAndPreprocessing.criticalIssues) {
      lines.push(
        `- **${issue.issue}** (${issue.affectedColumns.join(", ") || "All"}): ${issue.impact} *Remediation:* ${issue.remediationStep}`
      );
    }
    lines.push("");
  }

  lines.push(`### Recommended Preprocessing Pipeline`);
  for (const step of report.dataQualityAndPreprocessing.preprocessingPipeline) {
    lines.push(
      `${step.stepOrder}. **${step.stepName}** — *${step.technique}* (${step.targetColumns.join(", ") || "Dataset-wide"}): ${step.rationale}`
    );
  }
  lines.push("");

  lines.push(`## 2. Analytical Objectives & Variable Mapping`);
  for (const obj of report.analyticalObjectives) {
    lines.push(`### ${obj.title} (${obj.problemType})`);
    lines.push(`- **Business Question:** ${obj.businessQuestion}`);
    lines.push(`- **Target Variable:** ${obj.targetVariable ?? "None (Unsupervised)"}`);
    lines.push(`- **Input Variables:** ${obj.inputVariables.join(", ")}`);
    if (obj.excludedVariables.length > 0) {
      lines.push(
        `- **Excluded Variables:** ${obj.excludedVariables.map((e) => `${e.column} (${e.reason})`).join("; ")}`
      );
    }
    lines.push(`- **Best-Suited Algorithm:** ${obj.bestAlgorithm}`);
    lines.push(`- **Selection Justification:** ${obj.bestAlgorithmJustification}`);
    lines.push("");
  }

  lines.push(`## 3. Ranked Machine Learning Algorithms`);
  for (const algo of report.recommendedAlgorithms) {
    lines.push(
      `### #${algo.rank} ${algo.algorithmName} (${algo.category}) — ${algo.addressedObjective}`
    );
    lines.push(algo.suitabilityRationale);
    lines.push(`- **Strengths:** ${algo.strengthsForThisData.join("; ")}`);
    lines.push(`- **Setup Notes:** ${algo.keySetupNotes.join("; ")}`);
    lines.push(`- **Limitations:** ${algo.limitationsAndRisks.join("; ")}`);
    lines.push("");
  }

  lines.push(`## 4. Statistical & Analytical Techniques`);
  for (const tech of report.statisticalTechniques) {
    lines.push(
      `- **${tech.techniqueName}** (${tech.applicableColumns.join(", ")}): ${tech.purpose} *Expected insight:* ${tech.expectedInsight}`
    );
  }
  lines.push("");

  lines.push(`## 5. Business Applications, Expected Outcomes & Limitations`);
  for (const app of report.businessApplicationsAndOutcomes.applications) {
    lines.push(
      `- **${app.useCase}** (*${app.stakeholder}*): ${app.actionability}`
    );
  }
  lines.push("");
  lines.push(`**Expected Outcomes:**`);
  for (const outcome of report.businessApplicationsAndOutcomes.expectedOutcomes) {
    lines.push(`- ${outcome}`);
  }
  lines.push("");
  lines.push(`**Key Limitations:**`);
  for (const lim of report.businessApplicationsAndOutcomes.keyLimitations) {
    lines.push(`- ${lim}`);
  }

  return lines.join("\n");
}

export function downloadMarkdownReport(
  profile: DatasetProfile,
  report: GeminiAnalyticsReport
): void {
  const markdown = buildMarkdownReport(profile, report);
  const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const baseName = profile.fileName.replace(/\.[^.]+$/, "");
  const a = document.createElement("a");
  a.href = url;
  a.download = `${baseName}_analytics_advisory.md`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
