import Papa from "papaparse";
import * as XLSX from "xlsx";
import type {
  ColumnDataType,
  ColumnProfile,
  CorrelationPair,
  DataQualityIssue,
  DatasetProfile,
  NumericStats,
} from "../types/analytics";

const MISSING_TOKENS = new Set([
  "",
  "na",
  "n/a",
  "null",
  "nan",
  "none",
  "undefined",
  "-",
  "--",
  "?",
]);

function isMissingValue(val: unknown): boolean {
  if (val === null || val === undefined) return true;
  if (typeof val === "number") return Number.isNaN(val);
  if (val instanceof Date) return Number.isNaN(val.getTime());
  const str = String(val).trim().toLowerCase();
  return MISSING_TOKENS.has(str);
}

function parseNumericToken(val: unknown): number | null {
  if (typeof val === "number") return Number.isFinite(val) ? val : null;
  if (typeof val === "boolean") return null;
  if (val instanceof Date) return null;
  const raw = String(val).trim();
  if (!raw) return null;
  // Strip common currency symbols, commas, and trailing percent
  const cleaned = raw.replace(/^[$€£¥₹]\s*/, "").replace(/%$/, "").replace(/,/g, "");
  if (!/^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/.test(cleaned)) {
    return null;
  }
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function parseDateToken(val: unknown): Date | null {
  if (val instanceof Date) {
    return Number.isNaN(val.getTime()) ? null : val;
  }
  if (typeof val === "number") return null;
  const raw = String(val).trim();
  if (raw.length < 6 || /^\d+$/.test(raw)) return null;
  // Must contain a date separator like -, /, or month name
  if (!/[-/:]/.test(raw) && !/[a-zA-Z]{3}/.test(raw)) return null;

  // Handle DD/MM/YYYY, MM/DD/YYYY, DD-MM-YYYY, or YYYY/MM/DD explicitly
  const slashOrDash = raw.match(/^(\d{1,4})[/-](\d{1,2})[/-](\d{1,4})(?:\s.*)?$/);
  if (slashOrDash) {
    const p1 = Number(slashOrDash[1]);
    const p2 = Number(slashOrDash[2]);
    const p3 = Number(slashOrDash[3]);
    let year: number;
    let month: number;
    let day: number;

    if (slashOrDash[1].length === 4) {
      // YYYY-MM-DD or YYYY/MM/DD
      year = p1;
      month = p2;
      day = p3;
    } else if (slashOrDash[3].length === 4) {
      year = p3;
      if (p1 > 12 && p2 <= 12) {
        // DD/MM/YYYY
        day = p1;
        month = p2;
      } else if (p2 > 12 && p1 <= 12) {
        // MM/DD/YYYY
        month = p1;
        day = p2;
      } else {
        // Ambiguous (both <= 12): treat as DD/MM/YYYY if valid
        day = p1;
        month = p2;
      }
    } else {
      year = p3 < 50 ? 2000 + p3 : 1900 + p3;
      day = p1 > 12 ? p1 : p2;
      month = p1 > 12 ? p2 : p1;
    }

    if (
      year >= 1900 &&
      year <= 2100 &&
      month >= 1 &&
      month <= 12 &&
      day >= 1 &&
      day <= 31
    ) {
      const candidate = new Date(Date.UTC(year, month - 1, day));
      if (
        candidate.getUTCFullYear() === year &&
        candidate.getUTCMonth() === month - 1 &&
        candidate.getUTCDate() === day
      ) {
        return candidate;
      }
    }
  }

  const timestamp = Date.parse(raw);
  if (Number.isNaN(timestamp)) return null;
  const date = new Date(timestamp);
  const year = date.getUTCFullYear();
  if (year < 1900 || year > 2100) return null;
  return date;
}

function isBooleanToken(val: unknown): boolean {
  if (typeof val === "boolean") return true;
  const s = String(val).trim().toLowerCase();
  return ["true", "false", "yes", "no", "y", "n"].includes(s);
}

function computeQuantile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = (sorted.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

function computeNumericStats(values: number[]): NumericStats {
  const n = values.length;
  const sorted = [...values].sort((a, b) => a - b);
  const min = sorted[0];
  const max = sorted[n - 1];
  const sum = values.reduce((acc, v) => acc + v, 0);
  const mean = sum / n;
  const median = computeQuantile(sorted, 0.5);
  const q1 = computeQuantile(sorted, 0.25);
  const q3 = computeQuantile(sorted, 0.75);
  const iqr = q3 - q1;

  const variance =
    n > 1
      ? values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / (n - 1)
      : 0;
  const stdDev = Math.sqrt(variance);

  let skewness = 0;
  if (n > 2 && stdDev > 0) {
    const m3 =
      values.reduce((acc, v) => acc + ((v - mean) / stdDev) ** 3, 0) / n;
    skewness = m3;
  }

  const lowerFence = q1 - 1.5 * iqr;
  const upperFence = q3 + 1.5 * iqr;
  const outlierCount =
    iqr > 0
      ? values.filter((v) => v < lowerFence || v > upperFence).length
      : 0;
  const zerosCount = values.filter((v) => v === 0).length;

  return {
    min,
    max,
    mean,
    median,
    stdDev,
    q1,
    q3,
    skewness,
    outlierCount,
    zerosCount,
  };
}

function formatPreviewCell(val: unknown): string | number | boolean | null {
  if (isMissingValue(val)) return null;
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  if (typeof val === "number" || typeof val === "boolean") return val;
  return String(val).trim();
}

function looksLikeIdentifierName(colName: string): boolean {
  const lower = colName.trim().toLowerCase();
  return (
    lower === "id" ||
    lower.endsWith("_id") ||
    lower.endsWith("id") && lower.length <= 12 ||
    lower.includes("uuid") ||
    lower.includes("email") ||
    lower.includes("phone") ||
    lower.includes("account_no") ||
    lower.includes("serial")
  );
}

function computePearson(x: (number | null)[], y: (number | null)[]): number | null {
  const pairs: [number, number][] = [];
  for (let i = 0; i < x.length; i++) {
    const xi = x[i];
    const yi = y[i];
    if (xi !== null && yi !== null) {
      pairs.push([xi, yi]);
    }
  }
  if (pairs.length < 5) return null;
  const n = pairs.length;
  let sumX = 0;
  let sumY = 0;
  for (const [xi, yi] of pairs) {
    sumX += xi;
    sumY += yi;
  }
  const meanX = sumX / n;
  const meanY = sumY / n;
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (const [xi, yi] of pairs) {
    const dx = xi - meanX;
    const dy = yi - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const denom = Math.sqrt(denX * denY);
  if (denom === 0) return null;
  return num / denom;
}

export function profileParsedRows(
  rows: Record<string, unknown>[],
  meta: {
    fileName: string;
    fileFormat: "csv" | "xlsx" | "xls";
    fileSizeBytes: number;
    sheetName?: string;
    availableSheets?: string[];
  }
): DatasetProfile {
  if (rows.length === 0) {
    throw new Error("The uploaded dataset contains no data rows.");
  }

  const headerSet = new Set<string>();
  for (const row of rows.slice(0, 100)) {
    for (const key of Object.keys(row)) {
      const trimmed = key.trim();
      if (trimmed) headerSet.add(trimmed);
    }
  }
  const headers = Array.from(headerSet);
  if (headers.length === 0) {
    throw new Error("No valid column headers could be detected in the dataset.");
  }

  const rowCount = rows.length;
  const columnCount = headers.length;

  // Duplicate row detection
  const seenRowSignatures = new Set<string>();
  let duplicateRowCount = 0;
  for (const row of rows) {
    const sig = headers
      .map((h) => {
        const v = row[h];
        return isMissingValue(v) ? "__NULL__" : String(v).trim();
      })
      .join("\u241F");
    if (seenRowSignatures.has(sig)) {
      duplicateRowCount++;
    } else {
      seenRowSignatures.add(sig);
    }
  }

  let totalMissingCells = 0;
  const numericColumnVectors: Record<string, (number | null)[]> = {};
  const columns: ColumnProfile[] = [];
  const qualityIssues: DataQualityIssue[] = [];

  for (const colName of headers) {
    const rawValues = rows.map((r) => r[colName]);
    const nonMissingValues: unknown[] = [];
    let missingCount = 0;

    for (const val of rawValues) {
      if (isMissingValue(val)) {
        missingCount++;
      } else {
        nonMissingValues.push(val);
      }
    }

    totalMissingCells += missingCount;
    const nonNullCount = nonMissingValues.length;
    const missingPct = (missingCount / rowCount) * 100;

    const normalizedStrings = nonMissingValues.map((v) =>
      v instanceof Date ? v.toISOString().slice(0, 10) : String(v).trim()
    );
    const valueCounts = new Map<string, number>();
    for (const s of normalizedStrings) {
      valueCounts.set(s, (valueCounts.get(s) ?? 0) + 1);
    }
    const uniqueCount = valueCounts.size;
    const uniquePct = nonNullCount > 0 ? (uniqueCount / nonNullCount) * 100 : 0;

    // Evaluate type candidates
    const numericParsed = nonMissingValues.map(parseNumericToken);
    const numericValidCount = numericParsed.filter((n) => n !== null).length;

    const dateParsed = nonMissingValues.map(parseDateToken);
    const dateValidCount = dateParsed.filter((d) => d !== null).length;

    const booleanValidCount = nonMissingValues.filter(isBooleanToken).length;

    let inferredType: ColumnDataType = "categorical";
    let numericStats: NumericStats | undefined;
    let dateRange: { minDate: string; maxDate: string; spanDays: number } | undefined;
    let topCategories: { value: string; count: number; pct: number }[] | undefined;
    const flags: string[] = [];

    const numericRatio = nonNullCount > 0 ? numericValidCount / nonNullCount : 0;
    const dateRatio = nonNullCount > 0 ? dateValidCount / nonNullCount : 0;
    const boolRatio = nonNullCount > 0 ? booleanValidCount / nonNullCount : 0;

    if (nonNullCount === 0) {
      inferredType = "categorical";
      flags.push("100% missing values");
    } else if (boolRatio >= 0.95 && uniqueCount <= 2) {
      inferredType = "boolean";
    } else if (dateRatio >= 0.85) {
      inferredType = "datetime";
      const validDates = dateParsed.filter((d): d is Date => d !== null);
      const timestamps = validDates.map((d) => d.getTime());
      const minTs = Math.min(...timestamps);
      const maxTs = Math.max(...timestamps);
      dateRange = {
        minDate: new Date(minTs).toISOString().slice(0, 10),
        maxDate: new Date(maxTs).toISOString().slice(0, 10),
        spanDays: Math.max(0, Math.round((maxTs - minTs) / (1000 * 60 * 60 * 24))),
      };
    } else if (numericRatio >= 0.85) {
      const nums = numericParsed.filter((n): n is number => n !== null);
      const allIntegers = nums.every((n) => Number.isInteger(n));
      if (
        allIntegers &&
        uniqueCount === 2 &&
        nums.every((n) => n === 0 || n === 1)
      ) {
        inferredType = "boolean";
      } else if (
        looksLikeIdentifierName(colName) &&
        allIntegers &&
        uniquePct >= 90 &&
        rowCount >= 15
      ) {
        inferredType = "identifier";
      } else {
        inferredType = allIntegers ? "numeric_integer" : "numeric_continuous";
      }
      numericStats = computeNumericStats(nums);
      numericColumnVectors[colName] = rawValues.map((v) =>
        isMissingValue(v) ? null : parseNumericToken(v)
      );

      if (numericRatio < 1) {
        flags.push(
          `Mixed numeric/text tokens (${((1 - numericRatio) * 100).toFixed(1)}% non-numeric)`
        );
      }
      if (Math.abs(numericStats.skewness) > 1.0 && uniqueCount > 2) {
        flags.push(`Skewed distribution (skew=${numericStats.skewness.toFixed(2)})`);
      }
      if (numericStats.outlierCount > 0 && inferredType !== "identifier") {
        flags.push(`${numericStats.outlierCount} IQR outliers`);
      }
    } else {
      // String / Categorical / Identifier / Free text
      const avgLen =
        normalizedStrings.reduce((acc, s) => acc + s.length, 0) / nonNullCount;
      const avgWords =
        normalizedStrings.reduce((acc, s) => acc + s.split(/\s+/).length, 0) /
        nonNullCount;

      if (
        (looksLikeIdentifierName(colName) && uniquePct >= 75) ||
        (uniquePct >= 95 && rowCount >= 20 && avgWords <= 2)
      ) {
        inferredType = "identifier";
      } else if (avgWords >= 4 || avgLen >= 48) {
        inferredType = "text";
      } else {
        inferredType = "categorical";
      }

      if (numericRatio >= 0.15 && numericRatio < 0.85) {
        flags.push(
          `Mixed data types (${(numericRatio * 100).toFixed(0)}% numeric, ${((1 - numericRatio) * 100).toFixed(0)}% text)`
        );
      }
    }

    if (
      inferredType === "categorical" ||
      inferredType === "boolean"
    ) {
      const sortedCats = Array.from(valueCounts.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
        .map(([value, count]) => ({
          value,
          count,
          pct: (count / nonNullCount) * 100,
        }));
      topCategories = sortedCats;

      if (inferredType === "categorical" && uniqueCount > 25) {
        flags.push(`High cardinality (${uniqueCount} unique values)`);
      }
    }

    if (uniqueCount <= 1 && nonNullCount > 0) {
      flags.push("Constant column (zero variance)");
    }
    if (missingPct > 20) {
      flags.push(`High missingness (${missingPct.toFixed(1)}%)`);
    } else if (missingCount > 0) {
      flags.push(`Missing values (${missingCount})`);
    }
    if (inferredType === "identifier") {
      flags.push("Likely identifier / key column");
    }

    columns.push({
      name: colName,
      inferredType,
      nonNullCount,
      missingCount,
      missingPct,
      uniqueCount,
      uniquePct,
      sampleValues: Array.from(valueCounts.keys()).slice(0, 5),
      numericStats,
      topCategories,
      dateRange,
      flags,
    });
  }

  // Pairwise numeric correlations
  const numericCols = Object.keys(numericColumnVectors);
  const correlations: CorrelationPair[] = [];
  for (let i = 0; i < numericCols.length; i++) {
    for (let j = i + 1; j < numericCols.length; j++) {
      const r = computePearson(
        numericColumnVectors[numericCols[i]],
        numericColumnVectors[numericCols[j]]
      );
      if (r !== null && Math.abs(r) >= 0.25) {
        correlations.push({
          colA: numericCols[i],
          colB: numericCols[j],
          r,
        });
      }
    }
  }
  correlations.sort((a, b) => Math.abs(b.r) - Math.abs(a.r));

  // Build quality issues summary
  const highMissingCols = columns.filter((c) => c.missingPct > 20);
  if (highMissingCols.length > 0) {
    qualityIssues.push({
      severity: "critical",
      title: "High Missing Value Rate (>20%)",
      affectedColumns: highMissingCols.map((c) => c.name),
      metric: `${highMissingCols.length} column${highMissingCols.length > 1 ? "s" : ""}`,
      details:
        "Substantial missingness may bias statistical estimates or require targeted imputation/dropping.",
    });
  }

  const moderateMissingCols = columns.filter(
    (c) => c.missingCount > 0 && c.missingPct <= 20
  );
  if (moderateMissingCols.length > 0) {
    qualityIssues.push({
      severity: "warning",
      title: "Partial Missing Values Detected",
      affectedColumns: moderateMissingCols.map((c) => c.name),
      metric: `${moderateMissingCols.reduce((s, c) => s + c.missingCount, 0)} cells`,
      details:
        "Requires median/mode, KNN, or model-based imputation before training algorithms sensitive to nulls.",
    });
  }

  if (duplicateRowCount > 0) {
    qualityIssues.push({
      severity: "warning",
      title: "Duplicate Records Found",
      affectedColumns: [],
      metric: `${duplicateRowCount} row${duplicateRowCount > 1 ? "s" : ""}`,
      details:
        "Exact duplicate rows can cause train-test data leakage and overstate validation performance.",
    });
  }

  const constantCols = columns.filter(
    (c) => c.uniqueCount <= 1 && c.nonNullCount > 0
  );
  if (constantCols.length > 0) {
    qualityIssues.push({
      severity: "critical",
      title: "Zero-Variance (Constant) Columns",
      affectedColumns: constantCols.map((c) => c.name),
      metric: `${constantCols.length} column${constantCols.length > 1 ? "s" : ""}`,
      details:
        "Constant columns carry zero predictive signal and should be removed prior to modeling.",
    });
  }

  const mixedTypeCols = columns.filter((c) =>
    c.flags.some((f) => f.startsWith("Mixed"))
  );
  if (mixedTypeCols.length > 0) {
    qualityIssues.push({
      severity: "warning",
      title: "Mixed Data Types in Column",
      affectedColumns: mixedTypeCols.map((c) => c.name),
      metric: `${mixedTypeCols.length} column${mixedTypeCols.length > 1 ? "s" : ""}`,
      details:
        "Columns contain both numeric and non-numeric entries and need strict parsing/cleaning.",
    });
  }

  const highCollinear = correlations.filter((c) => Math.abs(c.r) >= 0.85);
  if (highCollinear.length > 0) {
    qualityIssues.push({
      severity: "info",
      title: "Strong Multicollinearity (|r| >= 0.85)",
      affectedColumns: Array.from(
        new Set(highCollinear.flatMap((p) => [p.colA, p.colB]))
      ),
      metric: `${highCollinear.length} pair${highCollinear.length > 1 ? "s" : ""}`,
      details:
        "Highly correlated predictors can destabilize linear models; consider regularization, VIF pruning, or tree ensembles.",
    });
  }

  const skewedOrOutlierCols = columns.filter(
    (c) =>
      c.numericStats &&
      (Math.abs(c.numericStats.skewness) > 1.5 ||
        c.numericStats.outlierCount >= Math.max(3, rowCount * 0.03))
  );
  if (skewedOrOutlierCols.length > 0) {
    qualityIssues.push({
      severity: "info",
      title: "Skewed Numeric Distributions / Outliers",
      affectedColumns: skewedOrOutlierCols.map((c) => c.name),
      metric: `${skewedOrOutlierCols.length} column${skewedOrOutlierCols.length > 1 ? "s" : ""}`,
      details:
        "Consider log/Box-Cox transformations, robust scaling, or tree-based models resilient to extreme values.",
    });
  }

  const idCols = columns.filter((c) => c.inferredType === "identifier");
  if (idCols.length > 0) {
    qualityIssues.push({
      severity: "info",
      title: "Identifier / Key Columns Detected",
      affectedColumns: idCols.map((c) => c.name),
      metric: `${idCols.length} column${idCols.length > 1 ? "s" : ""}`,
      details:
        "Identifier columns should be excluded from model features to prevent overfitting and spurious memorization.",
    });
  }

  const previewRows = rows.slice(0, 25).map((r) => {
    const out: Record<string, string | number | boolean | null> = {};
    for (const h of headers) {
      out[h] = formatPreviewCell(r[h]);
    }
    return out;
  });

  const totalCells = rowCount * columnCount;
  const overallMissingPct =
    totalCells > 0 ? (totalMissingCells / totalCells) * 100 : 0;

  return {
    fileName: meta.fileName,
    fileFormat: meta.fileFormat,
    sheetName: meta.sheetName,
    availableSheets: meta.availableSheets,
    fileSizeBytes: meta.fileSizeBytes,
    rowCount,
    columnCount,
    duplicateRowCount,
    totalMissingCells,
    overallMissingPct,
    columns,
    qualityIssues,
    correlations: correlations.slice(0, 15),
    previewRows,
  };
}

export async function parseCsvString(
  csvText: string,
  fileName: string,
  fileSizeBytes: number
): Promise<DatasetProfile> {
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, unknown>>(csvText, {
      header: true,
      skipEmptyLines: "greedy",
      dynamicTyping: false,
      complete: (results) => {
        try {
          if (results.errors.length > 0 && results.data.length === 0) {
            reject(
              new Error(`CSV parsing failed: ${results.errors[0].message}`)
            );
            return;
          }
          const profile = profileParsedRows(results.data, {
            fileName,
            fileFormat: "csv",
            fileSizeBytes,
          });
          resolve(profile);
        } catch (err) {
          reject(err);
        }
      },
      error: (err: Error) => reject(err),
    });
  });
}

export async function parseDatasetFile(
  file: File,
  preferredSheet?: string
): Promise<DatasetProfile> {
  const lowerName = file.name.toLowerCase();
  if (lowerName.endsWith(".csv")) {
    const text = await file.text();
    return parseCsvString(text, file.name, file.size);
  }

  if (lowerName.endsWith(".xlsx") || lowerName.endsWith(".xls")) {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: "array", cellDates: true });
    const availableSheets = workbook.SheetNames;
    if (!availableSheets || availableSheets.length === 0) {
      throw new Error("The Excel workbook does not contain any worksheets.");
    }
    const targetSheet =
      preferredSheet && availableSheets.includes(preferredSheet)
        ? preferredSheet
        : availableSheets[0];
    const worksheet = workbook.Sheets[targetSheet];
    const jsonRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      worksheet,
      { defval: null }
    );
    const fileFormat = lowerName.endsWith(".xlsx") ? "xlsx" : "xls";
    return profileParsedRows(jsonRows, {
      fileName: file.name,
      fileFormat,
      fileSizeBytes: file.size,
      sheetName: targetSheet,
      availableSheets,
    });
  }

  throw new Error(
    "Unsupported file format. Please upload a .csv, .xlsx, or .xls dataset."
  );
}
