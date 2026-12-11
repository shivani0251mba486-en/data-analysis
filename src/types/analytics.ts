export type ColumnDataType =
  | 'numeric_continuous'
  | 'numeric_integer'
  | 'categorical'
  | 'boolean'
  | 'datetime'
  | 'text'
  | 'identifier';

export interface NumericStats {
  min: number;
  max: number;
  mean: number;
  median: number;
  stdDev: number;
  q1: number;
  q3: number;
  skewness: number;
  outlierCount: number;
  zerosCount: number;
}

export interface CategoryFrequency {
  value: string;
  count: number;
  pct: number;
}

export interface DateRangeStats {
  minDate: string;
  maxDate: string;
  spanDays: number;
}

export interface ColumnProfile {
  name: string;
  inferredType: ColumnDataType;
  nonNullCount: number;
  missingCount: number;
  missingPct: number;
  uniqueCount: number;
  uniquePct: number;
  sampleValues: string[];
  numericStats?: NumericStats;
  topCategories?: CategoryFrequency[];
  dateRange?: DateRangeStats;
  flags: string[];
}

export interface DataQualityIssue {
  severity: 'critical' | 'warning' | 'info';
  title: string;
  affectedColumns: string[];
  details: string;
  metric: string;
}

export interface CorrelationPair {
  colA: string;
  colB: string;
  r: number;
}

export interface DatasetProfile {
  fileName: string;
  fileFormat: 'csv' | 'xlsx' | 'xls';
  sheetName?: string;
  availableSheets?: string[];
  fileSizeBytes: number;
  rowCount: number;
  columnCount: number;
  duplicateRowCount: number;
  totalMissingCells: number;
  overallMissingPct: number;
  columns: ColumnProfile[];
  qualityIssues: DataQualityIssue[];
  correlations: CorrelationPair[];
  previewRows: Record<string, string | number | boolean | null>[];
}

export interface CriticalQualityFinding {
  issue: string;
  affectedColumns: string[];
  impact: string;
  remediationStep: string;
}

export interface PreprocessingStep {
  stepOrder: number;
  stepName: string;
  technique: string;
  targetColumns: string[];
  rationale: string;
}

export interface AnalyticalObjective {
  id: string;
  title: string;
  problemType: string;
  targetVariable: string | null;
  inputVariables: string[];
  excludedVariables: {
    column: string;
    reason: string;
  }[];
  businessQuestion: string;
  bestAlgorithm: string;
  bestAlgorithmJustification: string;
}

export interface AlgorithmRecommendation {
  rank: number;
  algorithmName: string;
  category: string;
  addressedObjective: string;
  suitabilityRationale: string;
  keySetupNotes: string[];
  strengthsForThisData: string[];
  limitationsAndRisks: string[];
}

export interface StatisticalTechnique {
  techniqueName: string;
  purpose: string;
  applicableColumns: string[];
  expectedInsight: string;
}

export interface BusinessApplication {
  useCase: string;
  stakeholder: string;
  actionability: string;
}

export interface GeminiAnalyticsReport {
  datasetDomainSummary: string;
  dataQualityAndPreprocessing: {
    overallReadiness: string;
    criticalIssues: CriticalQualityFinding[];
    preprocessingPipeline: PreprocessingStep[];
  };
  analyticalObjectives: AnalyticalObjective[];
  recommendedAlgorithms: AlgorithmRecommendation[];
  statisticalTechniques: StatisticalTechnique[];
  businessApplicationsAndOutcomes: {
    applications: BusinessApplication[];
    expectedOutcomes: string[];
    keyLimitations: string[];
  };
  meta: {
    model: string;
    generatedAt: string;
    customGoal?: string;
  };
}

export interface AdvisorFollowUpMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}
