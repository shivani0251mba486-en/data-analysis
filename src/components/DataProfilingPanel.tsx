import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  AlertCircle,
  Info,
  Search,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import type { ColumnDataType, ColumnProfile, DatasetProfile } from "../types/analytics";

interface DataProfilingPanelProps {
  profile: DatasetProfile;
  onSheetChange?: (sheetName: string) => void;
}

type ProfileSubTab = "schema" | "quality" | "preview";

const TYPE_LABELS: Record<ColumnDataType, string> = {
  numeric_continuous: "Numeric (Float)",
  numeric_integer: "Numeric (Int)",
  categorical: "Categorical",
  boolean: "Boolean",
  datetime: "Date / Time",
  text: "Free Text",
  identifier: "Identifier",
};

function formatNumber(val: number): string {
  if (Math.abs(val) >= 10000) {
    return val.toLocaleString(undefined, { maximumFractionDigits: 1 });
  }
  if (Number.isInteger(val)) return val.toLocaleString();
  return val.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const DataProfilingPanel: React.FC<DataProfilingPanelProps> = ({
  profile,
  onSheetChange,
}) => {
  const [activeTab, setActiveTab] = useState<ProfileSubTab>("schema");
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [expandedCol, setExpandedCol] = useState<string | null>(
    profile.columns[0]?.name ?? null
  );

  const filteredColumns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return profile.columns.filter((col) => {
      const matchesSearch =
        !q ||
        col.name.toLowerCase().includes(q) ||
        col.flags.some((f) => f.toLowerCase().includes(q));
      const matchesType =
        typeFilter === "all" || col.inferredType === typeFilter;
      return matchesSearch && matchesType;
    });
  }, [profile.columns, searchQuery, typeFilter]);

  const presentTypes = useMemo(() => {
    return Array.from(new Set(profile.columns.map((c) => c.inferredType)));
  }, [profile.columns]);

  const previewHeaders = useMemo(() => {
    return profile.columns.map((c) => c.name);
  }, [profile.columns]);

  const renderColumnSummaryCell = (col: ColumnProfile) => {
    if (col.numericStats) {
      const s = col.numericStats;
      return (
        <div className="font-mono text-xs text-slate-700 tabular-nums">
          <span>
            {formatNumber(s.min)} .. {formatNumber(s.max)}
          </span>
          <span className="text-slate-400 mx-1.5">·</span>
          <span className="text-slate-500">mean {formatNumber(s.mean)}</span>
        </div>
      );
    }
    if (col.dateRange) {
      return (
        <div className="font-mono text-xs text-slate-700 tabular-nums">
          {col.dateRange.minDate} to {col.dateRange.maxDate} ({col.dateRange.spanDays}d)
        </div>
      );
    }
    if (col.topCategories && col.topCategories.length > 0) {
      const top = col.topCategories[0];
      return (
        <div className="text-xs text-slate-700 truncate max-w-[260px]">
          Top: <span className="font-medium">{top.value}</span>{" "}
          <span className="font-mono text-slate-500 tabular-nums">
            ({top.pct.toFixed(1)}%)
          </span>
        </div>
      );
    }
    return (
      <div className="text-xs text-slate-500 truncate max-w-[260px]">
        {col.sampleValues.slice(0, 3).join(", ") || "No non-null samples"}
      </div>
    );
  };

  return (
    <section className="space-y-6">
      {/* Dataset header bar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Automatic Dataset Profile</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono uppercase">{profile.fileFormat}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {formatBytes(profile.fileSizeBytes)}
            </span>
          </div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            {profile.fileName}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {profile.availableSheets &&
            profile.availableSheets.length > 1 &&
            onSheetChange && (
              <div className="flex items-center gap-2">
                <label
                  htmlFor="excel-sheet-select"
                  className="text-xs font-medium text-slate-600 whitespace-nowrap"
                >
                  Worksheet
                </label>
                <select
                  id="excel-sheet-select"
                  value={profile.sheetName}
                  onChange={(e) => onSheetChange(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
                >
                  {profile.availableSheets.map((sheet) => (
                    <option key={sheet} value={sheet}>
                      {sheet}
                    </option>
                  ))}
                </select>
              </div>
            )}

          <div
            role="tablist"
            aria-label="Dataset profile views"
            className="flex items-center gap-1 rounded-lg bg-slate-100 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "schema"}
              onClick={() => setActiveTab("schema")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === "schema"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Schema &amp; Stats ({profile.columnCount})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "quality"}
              onClick={() => setActiveTab("quality")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === "quality"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Quality &amp; Correlations ({profile.qualityIssues.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "preview"}
              onClick={() => setActiveTab("preview")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === "preview"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Data Preview
            </button>
          </div>
        </div>
      </div>

      {/* 4-column summary strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 rounded-xl border border-slate-200 bg-white">
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Total Records</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {profile.rowCount.toLocaleString()}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Columns</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {profile.columnCount}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Missing Cells</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {profile.overallMissingPct.toFixed(1)}%
            <span className="ml-2 text-xs font-normal text-slate-500">
              ({profile.totalMissingCells.toLocaleString()})
            </span>
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Duplicate Rows</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {profile.duplicateRowCount.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Tab 1: Schema & Column Stats */}
      {activeTab === "schema" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter columns or quality flags..."
                className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label
                htmlFor="type-filter-select"
                className="text-xs text-slate-500"
              >
                Data type:
              </label>
              <select
                id="type-filter-select"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
              >
                <option value="all">All types ({profile.columns.length})</option>
                {presentTypes.map((t) => (
                  <option key={t} value={t}>
                    {TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Column Name</th>
                  <th className="py-3 px-4">Inferred Type</th>
                  <th className="py-3 px-4 text-right">Missing</th>
                  <th className="py-3 px-4 text-right">Unique</th>
                  <th className="py-3 px-4">Distribution / Range</th>
                  <th className="py-3 px-4">Diagnostics</th>
                  <th className="py-3 px-4 w-10 text-right">
                    <span className="sr-only">Expand</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredColumns.map((col) => {
                  const isExpanded = expandedCol === col.name;
                  return (
                    <React.Fragment key={col.name}>
                      <tr
                        onClick={() =>
                          setExpandedCol(isExpanded ? null : col.name)
                        }
                        className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                      >
                        <td className="py-3 px-4 font-mono text-xs font-medium text-slate-900">
                          {col.name}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                          {TYPE_LABELS[col.inferredType]}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                          <span
                            className={
                              col.missingPct > 20
                                ? "text-red-700 font-medium"
                                : col.missingCount > 0
                                  ? "text-amber-700"
                                  : "text-slate-600"
                            }
                          >
                            {col.missingPct.toFixed(1)}%
                          </span>
                          <span className="text-slate-400 ml-1">
                            ({col.missingCount})
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-700 whitespace-nowrap">
                          {col.uniqueCount.toLocaleString()}
                        </td>
                        <td className="py-3 px-4">{renderColumnSummaryCell(col)}</td>
                        <td className="py-3 px-4 text-xs">
                          {col.flags.length > 0 ? (
                            <span
                              className={
                                col.missingPct > 20 ||
                                col.flags.some((f) => f.includes("Constant"))
                                  ? "text-red-700"
                                  : "text-amber-700"
                              }
                            >
                              {col.flags.join(" · ")}
                            </span>
                          ) : (
                            <span className="text-emerald-700">Nominal</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right text-slate-400">
                          {isExpanded ? (
                            <ChevronUp className="h-4 w-4 inline" />
                          ) : (
                            <ChevronDown className="h-4 w-4 inline" />
                          )}
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-slate-50/70">
                          <td colSpan={7} className="px-6 py-4">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
                              {col.numericStats && (
                                <div className="md:col-span-2 grid grid-cols-2 sm:grid-cols-5 gap-4">
                                  <div>
                                    <span className="text-slate-500 block">Min</span>
                                    <span className="font-mono font-medium text-slate-900 tabular-nums">
                                      {formatNumber(col.numericStats.min)}
                                    </span>
                                  </div>
                                  <div>
                                    <span className="text-slate-500 block">Q1 / Median / Q3</span>
                                    <span className="font-mono font-medium text-slate-900 tabular-nums">
                                      {formatNumber(col.numericStats.q1)} /{" "}
                                      {formatNumber(col.numericStats.median)} /{" "}
                                      {formatNumber(col.numericStats.q3)}
                                    </span>
                                  </div>
                                  <div>
                                    <span className="text-slate-500 block">Max</span>
                                    <span className="font-mono font-medium text-slate-900 tabular-nums">
                                      {formatNumber(col.numericStats.max)}
                                    </span>
                                  </div>
                                  <div>
                                    <span className="text-slate-500 block">Mean ± StdDev</span>
                                    <span className="font-mono font-medium text-slate-900 tabular-nums">
                                      {formatNumber(col.numericStats.mean)} ±{" "}
                                      {formatNumber(col.numericStats.stdDev)}
                                    </span>
                                  </div>
                                  <div>
                                    <span className="text-slate-500 block">Skew / Outliers</span>
                                    <span className="font-mono font-medium text-slate-900 tabular-nums">
                                      {col.numericStats.skewness.toFixed(2)} /{" "}
                                      {col.numericStats.outlierCount}
                                    </span>
                                  </div>
                                </div>
                              )}

                              {col.topCategories && col.topCategories.length > 0 && (
                                <div className="md:col-span-2 space-y-2">
                                  <span className="text-slate-500 font-medium block">
                                    Top Category Frequencies
                                  </span>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
                                    {col.topCategories.slice(0, 6).map((cat) => (
                                      <div key={cat.value} className="space-y-1">
                                        <div className="flex items-center justify-between text-xs">
                                          <span className="text-slate-800 truncate max-w-[160px]">
                                            {cat.value}
                                          </span>
                                          <span className="font-mono text-slate-600 tabular-nums">
                                            {cat.count} ({cat.pct.toFixed(1)}%)
                                          </span>
                                        </div>
                                        <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                                          <div
                                            className="h-full bg-slate-700"
                                            style={{
                                              width: `${Math.min(100, cat.pct)}%`,
                                            }}
                                          />
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              <div className="space-y-1">
                                <span className="text-slate-500 font-medium block">
                                  Sample Distinct Values
                                </span>
                                <p className="font-mono text-slate-700 break-words">
                                  {col.sampleValues.join("  |  ") || "None"}
                                </p>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
                {filteredColumns.length === 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-8 text-center text-xs text-slate-500"
                    >
                      No columns match your current filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Quality & Correlations */}
      {activeTab === "quality" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-3">
            <h3 className="font-display text-sm font-semibold text-slate-900">
              Automated Data Quality Diagnostics
            </h3>
            {profile.qualityIssues.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
                No severe missingness, duplicate rows, zero-variance columns, or structural anomalies detected.
              </div>
            ) : (
              <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
                {profile.qualityIssues.map((issue, idx) => (
                  <div key={idx} className="p-4 sm:p-5 space-y-1.5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-center gap-2">
                        {issue.severity === "critical" ? (
                          <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
                        ) : issue.severity === "warning" ? (
                          <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                        ) : (
                          <Info className="h-4 w-4 text-blue-600 shrink-0" />
                        )}
                        <span className="text-sm font-semibold text-slate-900">
                          {issue.title}
                        </span>
                      </div>
                      <span className="font-mono text-xs text-slate-600 tabular-nums shrink-0">
                        {issue.severity.toUpperCase()} · {issue.metric}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-600 pl-6">
                      {issue.details}
                    </p>
                    {issue.affectedColumns.length > 0 && (
                      <p className="text-xs font-mono text-slate-700 pl-6">
                        Columns: {issue.affectedColumns.join(", ")}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 space-y-3">
            <h3 className="font-display text-sm font-semibold text-slate-900">
              Notable Numeric Correlations (|r| &ge; 0.25)
            </h3>
            {profile.correlations.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-6 text-xs text-slate-600">
                Fewer than two numeric columns or no linear correlations above threshold detected.
              </div>
            ) : (
              <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                      <th className="py-2.5 px-4">Feature Pair</th>
                      <th className="py-2.5 px-4 text-right">Pearson r</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs">
                    {profile.correlations.map((pair, idx) => (
                      <tr key={idx}>
                        <td className="py-2.5 px-4 font-mono text-slate-800">
                          {pair.colA}{" "}
                          <span className="text-slate-400">&harr;</span>{" "}
                          {pair.colB}
                        </td>
                        <td
                          className={`py-2.5 px-4 text-right font-mono font-medium tabular-nums ${
                            pair.r >= 0 ? "text-blue-700" : "text-amber-700"
                          }`}
                        >
                          {pair.r >= 0 ? `+${pair.r.toFixed(3)}` : pair.r.toFixed(3)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Preview */}
      {activeTab === "preview" && (
        <div className="space-y-2">
          <p className="text-xs text-slate-500">
            Showing first {profile.previewRows.length} of{" "}
            {profile.rowCount.toLocaleString()} records.
          </p>
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-mono font-medium text-slate-600">
                  <th className="py-2.5 px-3 text-slate-400 w-10">#</th>
                  {previewHeaders.map((h) => (
                    <th key={h} className="py-2.5 px-3 whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {profile.previewRows.map((row, rowIdx) => (
                  <tr key={rowIdx} className="hover:bg-slate-50/60">
                    <td className="py-2 px-3 font-mono text-slate-400 tabular-nums">
                      {rowIdx + 1}
                    </td>
                    {previewHeaders.map((h) => {
                      const val = row[h];
                      return (
                        <td
                          key={h}
                          className="py-2 px-3 font-mono text-slate-800 whitespace-nowrap max-w-[220px] truncate tabular-nums"
                        >
                          {val === null || val === undefined ? (
                            <span className="text-slate-400 italic">null</span>
                          ) : (
                            String(val)
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
};
