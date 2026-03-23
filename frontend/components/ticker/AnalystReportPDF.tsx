import React from 'react';
import { Document, Page, Text, View, StyleSheet, Font } from '@react-pdf/renderer';
import type { AnalystReportBlock, TickerResponse } from "@/lib/types";
import { formatRelativeTime } from "@/lib/formatters";

// Define simplified styles for PDF
const styles = StyleSheet.create({
  page: {
    padding: 40,
    backgroundColor: '#0d1117', // Match dark theme conceptually, though PDF is usually white. We'll use a dark theme for this PDF.
    color: '#e6edf3',
    fontFamily: 'Helvetica',
  },
  coverPage: {
    padding: 50,
    backgroundColor: '#0d1117',
    color: '#e6edf3',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    height: '100%',
  },
  header: {
    fontSize: 24,
    marginBottom: 20,
    color: '#00d26a', // Accent
    textAlign: 'center',
    fontWeight: 'bold',
  },
  title: {
    fontSize: 36,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 18,
    color: '#8b949e',
    marginBottom: 40,
    textAlign: 'center',
  },
  badge: {
    padding: '10 20',
    borderRadius: 8,
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 30,
  },
  badgeStrongBuy: { backgroundColor: '#052e16', color: '#34d399' },
  badgeBuy: { backgroundColor: '#064e3b', color: '#6ee7b7' },
  badgeNeutral: { backgroundColor: '#422006', color: '#fbbf24' },
  badgeSell: { backgroundColor: '#450a0a', color: '#f87171' },
  badgeStrongSell: { backgroundColor: '#7f1d1d', color: '#ef4444' },
  infoText: {
    fontSize: 12,
    color: '#8b949e',
    marginBottom: 5,
  },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
    borderBottom: '1 solid #30363d',
    paddingBottom: 5,
    color: '#e6edf3',
  },
  text: {
    fontSize: 10,
    lineHeight: 1.5,
    color: '#c9d1d9',
    marginBottom: 10,
  },
  listItem: {
    fontSize: 10,
    lineHeight: 1.5,
    color: '#c9d1d9',
    marginBottom: 5,
    marginLeft: 10,
  },
  row: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 20,
  },
  col: {
    flex: 1,
  },
  disclaimer: {
    marginTop: 'auto',
    fontSize: 8,
    color: '#8b949e',
    textAlign: 'center',
    borderTop: '1 solid #30363d',
    paddingTop: 10,
  }
});

interface AnalystReportPDFProps {
  report: AnalystReportBlock;
  ticker: TickerResponse;
}

const getBadgeStyle = (rating: string) => {
  switch (rating.toLowerCase()) {
    case "strong buy": return styles.badgeStrongBuy;
    case "buy": return styles.badgeBuy;
    case "neutral": return styles.badgeNeutral;
    case "sell": return styles.badgeSell;
    case "strong sell": return styles.badgeStrongSell;
    default: return styles.badgeNeutral;
  }
};

export default function AnalystReportPDF({ report, ticker }: AnalystReportPDFProps) {
  return (
    <Document>
      {/* Cover Page */}
      <Page size="A4" style={styles.coverPage}>
        <Text style={styles.header}>MARKETMIND AI</Text>
        <Text style={styles.title}>{ticker.symbol}</Text>
        <Text style={styles.subtitle}>{ticker.name}</Text>
        
        <View style={[styles.badge, getBadgeStyle(report.outlook_rating)]}>
          <Text>{report.outlook_rating.toUpperCase()}</Text>
        </View>
        
        <Text style={styles.infoText}>Exchange: {ticker.exchange}</Text>
        <Text style={styles.infoText}>Asset Class: {ticker.asset_class}</Text>
        <Text style={styles.infoText}>Generated: {new Date(report.generated_at).toLocaleString()}</Text>
        <Text style={styles.infoText}>Model: {report.model}</Text>
      </Page>

      {/* Report Content */}
      <Page size="A4" style={styles.page}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Executive Summary & Thesis</Text>
          <Text style={styles.text}>{report.summary}</Text>
          {report.investment_thesis && report.investment_thesis !== "N/A — not applicable for this asset class" && (
            <Text style={styles.text}>{report.investment_thesis}</Text>
          )}
          <Text style={styles.text}>Price Action: {report.price_action}</Text>
        </View>

        <View style={styles.row}>
          <View style={styles.col}>
            <Text style={styles.sectionTitle}>Bull Case</Text>
            {report.bull_case.map((point, i) => (
              <Text key={i} style={styles.listItem}>• {point}</Text>
            ))}
          </View>
          <View style={styles.col}>
            <Text style={styles.sectionTitle}>Bear Case</Text>
            {report.bear_case.map((point, i) => (
              <Text key={i} style={styles.listItem}>• {point}</Text>
            ))}
          </View>
        </View>

        <View style={styles.row}>
          <View style={styles.col}>
            <Text style={styles.sectionTitle}>Key Risks</Text>
            {report.key_risks.map((risk, i) => (
              <Text key={i} style={styles.listItem}>• {risk}</Text>
            ))}
          </View>
          <View style={styles.col}>
            <Text style={styles.sectionTitle}>Catalysts</Text>
            {report.catalysts && report.catalysts.length > 0 ? (
              report.catalysts.map((cat, i) => (
                <Text key={i} style={styles.listItem}>• {cat}</Text>
              ))
            ) : (
              <Text style={styles.text}>No specific catalysts identified.</Text>
            )}
          </View>
        </View>

        {report.valuation_commentary && report.valuation_commentary !== "N/A — not applicable for this asset class" && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Valuation</Text>
            <Text style={styles.text}>{report.valuation_commentary}</Text>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Outlook Rationale</Text>
          <Text style={styles.text}>{report.outlook_rationale}</Text>
        </View>

        <Text style={styles.disclaimer}>
          Disclaimer: This AI-generated report is for informational purposes only and does not constitute financial advice. All investments carry risk, including the possible loss of principal. The analysis provided by MarketMind may contain errors or inaccuracies and should be independently verified before making any investment decisions.
        </Text>
      </Page>
    </Document>
  );
}
