"use client";

import { useState } from "react";
import type { AnalystReportBlock, TickerResponse } from "@/lib/types";
import { formatRelativeTime } from "@/lib/formatters";

interface AnalystReportPanelProps {
  report: AnalystReportBlock;
  ticker: TickerResponse;
  onRefresh: () => void;
  isRefreshing: boolean;
}

export default function AnalystReportPanel({ report, ticker, onRefresh, isRefreshing }: AnalystReportPanelProps) {
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    thesis: true, // open by default
    cases: true,
    risks: false,
  });
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);

  const handleDownloadPDF = async () => {
    setIsGeneratingPDF(true);
    try {
      const AnalystReportPDF = (await import('./AnalystReportPDF')).default;
      const { pdf } = await import('@react-pdf/renderer');
      
      const blob = await pdf(<AnalystReportPDF report={report} ticker={ticker} />).toBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${ticker.symbol}-analyst-report-${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Failed to generate PDF:", err);
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const toggleSection = (key: string) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const getRatingColor = (rating: string) => {
    switch (rating.toLowerCase()) {
      case "strong buy": return "bg-emerald-500/20 text-emerald-400 border-emerald-500/30";
      case "buy": return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
      case "neutral": return "bg-yellow-500/10 text-yellow-500 border-yellow-500/20";
      case "sell": return "bg-red-500/10 text-red-400 border-red-500/20";
      case "strong sell": return "bg-red-500/20 text-red-500 border-red-500/30";
      default: return "bg-[var(--surface-alt)] text-[var(--muted)] border-[var(--border)]";
    }
  };

  return (
    <div className="space-y-6 animate-fade-in relative">
      
      {/* Header & Outlook Card */}
      <div className="flex flex-col md:flex-row gap-4">
        {/* Rating Overview */}
        <div className={`p-5 rounded-2xl border flex-1 backdrop-blur-xl ${getRatingColor(report.outlook_rating)}`}>
          <div className="text-xs font-bold uppercase tracking-wider mb-1 opacity-80">AI Outlook Rating</div>
          <div className="text-2xl font-bold mb-3">{report.outlook_rating}</div>
          <p className="text-sm opacity-90 leading-relaxed font-medium">"{report.outlook_rationale}"</p>
        </div>
        
        {/* Market Context */}
        <div className="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface-alt)] flex-1 min-w-[300px]">
          <div className="text-xs font-bold uppercase tracking-wider text-[var(--muted)] mb-3">Model Info</div>
          <div className="space-y-2">
            <div className="flex justify-between items-center text-sm">
              <span className="text-[var(--text-secondary)]">Generated</span>
              <span className="font-mono text-[var(--text-primary)]">{formatRelativeTime(report.generated_at)}</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-[var(--text-secondary)]">Engine</span>
              <span className="font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">{report.model}</span>
            </div>
          </div>
          
          <div className="mt-4 pt-4 border-t border-[var(--border)] flex gap-2">
            <button
              onClick={onRefresh}
              disabled={isRefreshing}
              className="flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-[var(--surface)] border border-[var(--border)] hover:bg-[var(--surface-hover)] transition-colors text-sm font-medium disabled:opacity-50"
            >
              {isRefreshing ? (
                <div className="w-4 h-4 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin" />
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
              )}
              {isRefreshing ? "Regenerating..." : "Refresh Report"}
            </button>
            
            {/* Download PDF button */}
            <button 
              onClick={handleDownloadPDF}
              disabled={isGeneratingPDF}
              className="flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-[var(--accent)] text-black hover:bg-[var(--accent)]/90 transition-colors text-sm font-bold disabled:opacity-50"
            >
              {isGeneratingPDF ? (
                <>
                  <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
                  PDF Report
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Accordion Sections */}
      <div className="space-y-3">
        {/* Executive Summary */}
        <Accordion 
          title="Executive Summary & Thesis" 
          isOpen={openSections.thesis} 
          onToggle={() => toggleSection("thesis")}
        >
          <div className="space-y-4">
            <div>
              <h4 className="text-sm font-semibold text-[var(--text-primary)] mb-1">Market Overview</h4>
              <p className="text-sm text-[var(--muted)] leading-relaxed">{report.summary}</p>
            </div>
            {report.investment_thesis && report.investment_thesis !== "N/A — not applicable for this asset class" && (
              <div>
                <h4 className="text-sm font-semibold text-[var(--text-primary)] mb-1">Investment Thesis</h4>
                <p className="text-sm text-[var(--muted)] leading-relaxed">{report.investment_thesis}</p>
              </div>
            )}
            <div>
              <h4 className="text-sm font-semibold text-[var(--text-primary)] mb-1">Price Action Context</h4>
              <p className="text-sm text-[var(--muted)] leading-relaxed">{report.price_action}</p>
            </div>
          </div>
        </Accordion>

        {/* Bull vs Bear Case */}
        <Accordion 
          title="Bull vs Bear Arguments" 
          isOpen={openSections.cases} 
          onToggle={() => toggleSection("cases")}
        >
          <div className="grid md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/10">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>
                </div>
                <h4 className="font-semibold text-emerald-400">Bull Case</h4>
              </div>
              <ul className="space-y-2">
                {report.bull_case.map((point, i) => (
                  <li key={i} className="text-sm text-[var(--text-secondary)] flex items-start gap-2">
                    <span className="text-emerald-500 mt-1">•</span>
                    <span className="leading-relaxed">{point}</span>
                  </li>
                ))}
              </ul>
            </div>
            
            <div className="p-4 rounded-xl bg-red-500/5 border border-red-500/10">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-6 h-6 rounded-full bg-red-500/20 text-red-400 flex items-center justify-center">
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </div>
                <h4 className="font-semibold text-red-400">Bear Case</h4>
              </div>
              <ul className="space-y-2">
                {report.bear_case.map((point, i) => (
                  <li key={i} className="text-sm text-[var(--text-secondary)] flex items-start gap-2">
                    <span className="text-red-500 mt-1">•</span>
                    <span className="leading-relaxed">{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Accordion>

        {/* Catalysts & Risks */}
        <Accordion 
          title="Catalysts & Key Risks" 
          isOpen={openSections.risks} 
          onToggle={() => toggleSection("risks")}
        >
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <h4 className="text-sm font-semibold text-[var(--text-primary)] mb-3 flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-blue-400"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
                Upcoming Catalysts
              </h4>
              {report.catalysts && report.catalysts.length > 0 ? (
                <ul className="space-y-3">
                  {report.catalysts.map((cat, i) => (
                    <li key={i} className="text-sm text-[var(--muted)] leading-relaxed pl-3 border-l-2 border-blue-500/30">
                      {cat}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-[var(--muted)] italic">No specific catalysts identified.</p>
              )}
            </div>
            
            <div>
              <h4 className="text-sm font-semibold text-[var(--text-primary)] mb-3 flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-orange-400"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                Key Risks
              </h4>
              <ul className="space-y-3">
                {report.key_risks.map((risk, i) => (
                  <li key={i} className="text-sm text-[var(--muted)] leading-relaxed pl-3 border-l-2 border-orange-500/30">
                    {risk}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          
          {report.valuation_commentary && report.valuation_commentary !== "N/A — not applicable for this asset class" && (
            <div className="mt-6 pt-4 border-t border-[var(--border)]">
              <h4 className="text-sm font-semibold text-[var(--text-primary)] mb-1">Valuation Commentary</h4>
              <p className="text-sm text-[var(--muted)] leading-relaxed">{report.valuation_commentary}</p>
            </div>
          )}
        </Accordion>
      </div>
      
    </div>
  );
}

// Sub-component for accordion sections
function Accordion({ title, isOpen, onToggle, children }: { title: string, isOpen: boolean, onToggle: () => void, children: React.ReactNode }) {
  return (
    <div className="border border-[var(--border)] rounded-xl overflow-hidden bg-[var(--surface-alt)]">
      <button 
        onClick={onToggle}
        className="w-full px-5 py-4 flex items-center justify-between hover:bg-[var(--surface-hover)] transition-colors text-left"
      >
        <span className="font-semibold">{title}</span>
        <svg 
          xmlns="http://www.w3.org/2000/svg" 
          width="16" height="16" 
          viewBox="0 0 24 24" fill="none" 
          stroke="currentColor" strokeWidth="2"
          className={`text-[var(--muted)] transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
        >
          <path d="m6 9 6 6 6-6"/>
        </svg>
      </button>
      
      {isOpen && (
        <div className="px-5 pb-5 pt-1 animate-fade-in border-t border-[var(--border)] border-opacity-50">
          {children}
        </div>
      )}
    </div>
  );
}
