import { useState } from 'react';
import { ArrowUpRight, Send, Sparkles } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkBreaks from 'remark-breaks';
import remarkGfm from 'remark-gfm';
import type {
  AiDecisionAnalysis,
  ChatMessage,
  ScenarioInput,
} from '../../types/finance';

interface AdvisorPanelProps {
  scenario: ScenarioInput;
  analysis: AiDecisionAnalysis | null;
  isAnalyzing: boolean;
  analysisError: string | null;
  onRunAnalysis: () => void;
  onApplyAlternative: (patch: Partial<ScenarioInput>) => void;
  chatMessages: ChatMessage[];
  isChatting: boolean;
  chatError: string | null;
  onSendChat: (message: string) => void;
}

const SUGGESTED_QUESTIONS = [
  'What happens if I cancel 2 streaming/AI subs first?',
  'Is 0% EMI safer than paying upfront cash?',
  'How long to rebuild my emergency buffer?',
];

export function AdvisorPanel({
  scenario,
  analysis,
  isAnalyzing,
  analysisError,
  onRunAnalysis,
  onApplyAlternative,
  chatMessages,
  isChatting,
  chatError,
  onSendChat,
}: AdvisorPanelProps) {
  const [question, setQuestion] = useState('');

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || isChatting) return;
    onSendChat(question.trim());
    setQuestion('');
  };

  const verdictColor =
    analysis?.verdict === 'Recommended'
      ? 'text-emerald-400'
      : analysis?.verdict === 'Proceed with Caution'
        ? 'text-amber-400'
        : 'text-rose-400';

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs text-slate-400">Active Scenario</div>
          <div className="text-sm font-semibold text-white truncate">{scenario.title}</div>
        </div>
        <button
          type="button"
          onClick={onRunAnalysis}
          disabled={isAnalyzing}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-400 hover:bg-emerald-300 disabled:opacity-60 text-slate-950 shrink-0 cursor-pointer transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{isAnalyzing ? 'Analyzing...' : analysis ? 'Re-Analyze' : 'Run AI Review'}</span>
        </button>
      </div>

      {analysisError && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200">
          {analysisError}
        </div>
      )}

      {isAnalyzing && !analysis && (
        <div className="space-y-2.5 p-4 rounded-xl bg-[#090E1A] border border-white/10 animate-pulse">
          <div className="h-4 w-2/5 bg-slate-800 rounded" />
          <div className="h-3 w-full bg-slate-800 rounded" />
          <div className="h-3 w-4/5 bg-slate-800 rounded" />
        </div>
      )}

      {!analysis && !isAnalyzing && !analysisError && (
        <div className="p-4 rounded-xl bg-[#090E1A] border border-white/10 space-y-2">
          <div className="text-xs font-semibold text-slate-200">Instant Decision Clarity</div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Click <strong className="text-white">Run AI Review</strong> to evaluate how this purchase affects your 12-month emergency buffer, monthly savings target, and EMI load.
          </p>
        </div>
      )}

      {analysis && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-[#090E1A] border border-white/10 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className={`font-semibold ${verdictColor}`}>{analysis.verdict}</span>
              <span className="text-slate-500 font-mono-tabular">Updated {analysis.generatedAt}</span>
            </div>
            <h4 className="text-sm font-semibold text-white font-display leading-snug">
              {analysis.headline}
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed">{analysis.summary}</p>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-200">Cash-Flow & Buffer Notes</div>
            <ul className="space-y-1.5 text-xs text-slate-300">
              {analysis.cashFlowImpactNotes.map((note, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-emerald-400 mt-0.5 shrink-0">•</span>
                  <span className="leading-relaxed">{note}</span>
                </li>
              ))}
            </ul>
          </div>

          {analysis.alternatives.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-200">Smart Alternatives</div>
              <div className="space-y-2">
                {analysis.alternatives.map((alt, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-white/[0.03] border border-white/8 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white">{alt.title}</span>
                      {alt.suggestedScenario && (
                        <button
                          type="button"
                          onClick={() => onApplyAlternative(alt.suggestedScenario!)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 shrink-0 cursor-pointer"
                        >
                          <span>Apply 3D</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                    <div className="text-[11px] font-mono-tabular text-sky-300">{alt.monthlyImpact}</div>
                    <p className="text-[11px] text-slate-400 leading-relaxed">{alt.rationale}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {analysis.actionPlan.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-white/8">
              <div className="text-xs font-semibold text-slate-200">Action Plan This Month</div>
              <ol className="space-y-1 text-xs text-slate-300">
                {analysis.actionPlan.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="font-mono-tabular text-slate-500 shrink-0">0{idx + 1}.</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      )}

      <div className="pt-4 border-t border-white/10 space-y-3">
        <div className="text-xs font-semibold text-slate-200">Ask FinWise AI Follow-Up</div>

        <div className="flex flex-wrap gap-1.5">
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => onSendChat(q)}
              disabled={isChatting}
              className="text-[11px] text-left px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 cursor-pointer transition-colors"
            >
              {q}
            </button>
          ))}
        </div>

        {chatMessages.length > 0 && (
          <div className="space-y-2.5 max-h-52 overflow-y-auto finwise-scroll pr-1">
            {chatMessages.map((msg) => (
              <div
                key={msg.id}
                className={`p-2.5 rounded-xl text-xs leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-slate-800/80 text-white ml-6'
                    : 'bg-[#090E1A] border border-white/10 text-slate-200 mr-4'
                }`}
              >
                <div className="text-[10px] text-slate-400 mb-0.5">
                  {msg.role === 'user' ? 'You' : 'FinWise AI'} · {msg.timestamp}
                </div>
                {msg.role === 'user' ? (
                  <div className="whitespace-pre-wrap">{msg.content}</div>
                ) : (
                  <div className="space-y-2 leading-relaxed [&_p]:my-2 [&_p:first-child]:mt-0 [&_p:last-child]:mb-0 [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:my-1 [&_strong]:font-semibold [&_strong]:text-white [&_h1]:mt-3 [&_h1]:text-sm [&_h1]:font-semibold [&_h1]:text-white [&_h2]:mt-3 [&_h2]:text-xs [&_h2]:font-semibold [&_h2]:text-emerald-300 [&_h3]:mt-2 [&_h3]:font-semibold [&_h3]:text-emerald-300 [&_code]:rounded [&_code]:bg-white/10 [&_code]:px-1 [&_code]:py-0.5 [&_code]:text-emerald-200 [&_a]:text-emerald-300 [&_a]:underline">
                    <ReactMarkdown remarkPlugins={[remarkGfm, remarkBreaks]}>
                      {msg.content}
                    </ReactMarkdown>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {chatError && <div className="text-xs text-rose-300">{chatError}</div>}

        <form onSubmit={handleChatSubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask about EMIs, savings, or trade-offs..."
            className="flex-1 px-3 py-2 text-xs rounded-lg bg-[#090E1A] border border-white/10 text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
          />
          <button
            type="submit"
            disabled={isChatting || !question.trim()}
            aria-label="Send question"
            className="p-2 rounded-lg bg-emerald-400 hover:bg-emerald-300 disabled:opacity-50 text-slate-950 cursor-pointer transition-colors"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
}
