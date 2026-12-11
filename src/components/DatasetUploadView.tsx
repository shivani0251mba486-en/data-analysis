import React, { useRef, useState } from "react";
import { FileSpreadsheet, Upload, ArrowRight, FileCheck2 } from "lucide-react";
import { SAMPLE_DATASETS, type SampleDatasetDescriptor } from "../data/sampleDatasets";

interface DatasetUploadViewProps {
  onFileSelected: (file: File) => void;
  onSampleSelected: (sample: SampleDatasetDescriptor) => void;
  customGoal: string;
  onCustomGoalChange: (goal: string) => void;
  isParsing: boolean;
  error: string | null;
  hasActiveDataset: boolean;
}

export const DatasetUploadView: React.FC<DatasetUploadViewProps> = ({
  onFileSelected,
  onSampleSelected,
  customGoal,
  onCustomGoalChange,
  isParsing,
  error,
  hasActiveDataset,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onFileSelected(file);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelected(file);
    }
    e.target.value = "";
  };

  return (
    <section className="space-y-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left column: Hero + Optional Focus */}
        <div className="lg:col-span-5 space-y-5">
          <p className="text-xs font-medium tracking-wide text-slate-500">
            CSV &amp; Excel Profiling · Dynamic Gemini ML Advisory
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-[1.15] text-balance">
            Profile any dataset and discover the right analytical strategy.
          </h1>
          <p className="text-[15px] leading-relaxed text-slate-600 max-w-prose">
            Upload a raw CSV or Excel spreadsheet to inspect column types, missingness,
            distributions, and correlations. Gemini dynamically examines your dataset
            structure to formulate analytical objectives, rank machine learning
            algorithms, and map business outcomes.
          </p>

          <div className="pt-2 space-y-2">
            <label
              htmlFor="custom-goal-input"
              className="block text-xs font-medium text-slate-700"
            >
              Optional business objective or question
            </label>
            <input
              id="custom-goal-input"
              type="text"
              value={customGoal}
              onChange={(e) => onCustomGoalChange(e.target.value)}
              placeholder="e.g. Predict 90-day customer churn or segment high-value buyers"
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            />
            <p className="text-xs text-slate-500">
              Leave blank to let Gemini infer the highest-impact objectives directly from your columns.
            </p>
          </div>
        </div>

        {/* Right column: Dropzone */}
        <div className="lg:col-span-7">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`rounded-xl border transition-colors p-8 sm:p-10 bg-white ${
              isDragging
                ? "border-blue-600 bg-blue-50/40"
                : "border-slate-200 hover:border-slate-300"
            }`}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={handleInputChange}
              className="hidden"
              aria-label="Upload CSV or Excel dataset"
            />

            <div className="flex flex-col items-start gap-5">
              <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700">
                {isParsing ? (
                  <FileCheck2 className="h-5 w-5 text-blue-600" />
                ) : (
                  <Upload className="h-5 w-5" />
                )}
              </div>

              <div className="space-y-1.5">
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  {isParsing
                    ? "Reading and profiling dataset..."
                    : "Drop your CSV or Excel file here"}
                </h2>
                <p className="text-sm text-slate-500">
                  Supports <span className="font-mono text-slate-700">.csv</span>,{" "}
                  <span className="font-mono text-slate-700">.xlsx</span>, and{" "}
                  <span className="font-mono text-slate-700">.xls</span> workbooks.
                  Automatic profiling runs locally in your browser before sending only
                  structural metadata and sample rows to Gemini.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  disabled={isParsing}
                  onClick={() => inputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FileSpreadsheet className="h-4 w-4" />
                  <span>{hasActiveDataset ? "Choose Another File" : "Select Dataset File"}</span>
                </button>
                <span className="text-xs text-slate-500">
                  Multi-sheet Excel supported
                </span>
              </div>

              {error && (
                <div
                  role="alert"
                  className="w-full rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                >
                  <span className="font-medium">Upload error: </span>
                  {error}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Sample datasets */}
      <div className="border-t border-slate-200 pt-8">
        <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2 mb-5">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Or test immediately with a sample business dataset
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Each dataset triggers distinct data quality checks and algorithm recommendations from Gemini.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {SAMPLE_DATASETS.map((sample) => (
            <button
              key={sample.id}
              type="button"
              disabled={isParsing}
              onClick={() => onSampleSelected(sample)}
              className="group text-left rounded-xl border border-slate-200 bg-white p-5 hover:border-slate-300 hover:bg-slate-50/60 transition-colors flex flex-col justify-between gap-4 cursor-pointer disabled:opacity-50"
            >
              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-500">
                  {sample.domain}
                </p>
                <h3 className="font-display text-sm font-semibold text-slate-900 group-hover:text-blue-700 transition-colors">
                  {sample.title}
                </h3>
                <p className="text-xs leading-relaxed text-slate-600">
                  {sample.summary}
                </p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs font-medium text-slate-700">
                <span className="font-mono text-slate-500 truncate max-w-[180px]">
                  {sample.fileName}
                </span>
                <span className="inline-flex items-center gap-1 text-blue-700 whitespace-nowrap shrink-0">
                  Analyze <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};
