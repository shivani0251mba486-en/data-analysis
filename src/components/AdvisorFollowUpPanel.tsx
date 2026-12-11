import React, { useState } from "react";
import { Send } from "lucide-react";
import type {
  AdvisorFollowUpMessage,
  DatasetProfile,
  GeminiAnalyticsReport,
} from "../types/analytics";

interface AdvisorFollowUpPanelProps {
  profile: DatasetProfile;
  report: GeminiAnalyticsReport | null;
  messages: AdvisorFollowUpMessage[];
  onSendQuestion: (question: string) => Promise<void>;
  isAsking: boolean;
  error: string | null;
}

export const AdvisorFollowUpPanel: React.FC<AdvisorFollowUpPanelProps> = ({
  profile,
  report,
  messages,
  onSendQuestion,
  isAsking,
  error,
}) => {
  const [input, setInput] = useState("");

  const starterPrompts = [
    `Which columns in ${profile.fileName} pose a risk of data leakage?`,
    "What train/validation split and evaluation metrics should I use here?",
    "Give me a concise Python scikit-learn preprocessing plan for these columns.",
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = input.trim();
    if (!q || isAsking) return;
    setInput("");
    await onSendQuestion(q);
  };

  return (
    <section className="space-y-5 border-t border-slate-200 pt-10">
      <div className="space-y-1">
        <h2 className="font-display text-lg font-semibold text-slate-900">
          Dataset-Grounded Follow-Up Consultation
        </h2>
        <p className="text-xs text-slate-500">
          Ask Gemini follow-up questions about feature engineering, evaluation metrics,
          data leakage, or business deployment for {profile.fileName}.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-200">
        {messages.length === 0 ? (
          <div className="p-6 space-y-3">
            <p className="text-xs font-medium text-slate-600">
              Suggested questions for this dataset:
            </p>
            <div className="flex flex-wrap gap-2">
              {starterPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={isAsking}
                  onClick={() => onSendQuestion(prompt)}
                  className="text-left rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 hover:bg-slate-100 hover:border-slate-300 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="p-6 space-y-5 max-h-[420px] overflow-y-auto">
            {messages.map((msg) => (
              <div key={msg.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-semibold text-slate-800">
                    {msg.role === "user" ? "You" : "Analytics Advisor (Gemini)"}
                  </span>
                  <span className="font-mono tabular-nums">
                    {new Date(msg.timestamp).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <div
                  className={`text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === "user" ? "text-slate-900 font-medium" : "text-slate-700"
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))}
            {isAsking && (
              <div className="text-xs text-slate-500">
                Advisor is reviewing {profile.fileName}
                {report ? " and the generated strategy" : ""}...
              </div>
            )}
          </div>
        )}

        {error && (
          <div className="px-6 py-3 bg-red-50 text-xs text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-4 flex items-center gap-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Ask a specific question about ${profile.fileName}...`}
            disabled={isAsking}
            className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:outline-none"
          />
          <button
            type="submit"
            disabled={isAsking || !input.trim()}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-medium text-white hover:bg-slate-800 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Ask Advisor</span>
          </button>
        </form>
      </div>
    </section>
  );
};
