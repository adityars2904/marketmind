"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  Cell,
} from "recharts";
import type { FinancialDataPoint, SeasonalityDataPoint, DrawdownDataPoint } from "@/lib/types";
import { formatCurrency, formatPercent } from "@/lib/formatters";

interface Props {
  revenue: FinancialDataPoint[] | null;
  netIncome: FinancialDataPoint[] | null;
  seasonality: SeasonalityDataPoint[] | null;
  drawdown: DrawdownDataPoint[] | null;
  currency?: string;
}

export default function FinancialChartsPanel({
  revenue,
  netIncome,
  seasonality,
  drawdown,
  currency = "USD",
}: Props) {
  return (
    <div className="space-y-8">
      {/* Revenue & Net Income (Side by side on lg) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue */}
        <div className="bg-[var(--surface-alt)] p-4 rounded-xl border border-[var(--border)]">
          <h3 className="text-sm font-semibold text-[var(--muted)] uppercase tracking-wider mb-4">
            Annual Revenue
          </h3>
          <div className="h-[250px] w-full">
            {revenue && revenue.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={revenue} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#8b949e" }} />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12, fill: "#8b949e" }}
                    tickFormatter={(val) => `$${(val / 1e9).toFixed(1)}B`}
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(255,255,255,0.05)" }}
                    contentStyle={{ backgroundColor: "#161b22", borderColor: "#30363d", borderRadius: "8px" }}
                    formatter={(value: number) => formatCurrency(value, currency)}
                    labelStyle={{ color: "#8b949e" }}
                  />
                  <Bar dataKey="value" fill="#00d26a" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-[var(--muted)] text-sm">
                No revenue data available
              </div>
            )}
          </div>
        </div>

        {/* Net Income */}
        <div className="bg-[var(--surface-alt)] p-4 rounded-xl border border-[var(--border)]">
          <h3 className="text-sm font-semibold text-[var(--muted)] uppercase tracking-wider mb-4">
            Annual Net Income
          </h3>
          <div className="h-[250px] w-full">
            {netIncome && netIncome.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={netIncome} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#8b949e" }} />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12, fill: "#8b949e" }}
                    tickFormatter={(val) => `$${(val / 1e9).toFixed(1)}B`}
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(255,255,255,0.05)" }}
                    contentStyle={{ backgroundColor: "#161b22", borderColor: "#30363d", borderRadius: "8px" }}
                    formatter={(value: number) => formatCurrency(value, currency)}
                    labelStyle={{ color: "#8b949e" }}
                  />
                  <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                    {netIncome.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.value >= 0 ? "#00d26a" : "#ef4444"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-[var(--muted)] text-sm">
                No net income data available
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Seasonality */}
      <div className="bg-[var(--surface-alt)] p-4 rounded-xl border border-[var(--border)]">
        <h3 className="text-sm font-semibold text-[var(--muted)] uppercase tracking-wider mb-4">
          Seasonality (Average Monthly Return)
        </h3>
        <div className="h-[250px] w-full">
          {seasonality && seasonality.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={seasonality} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#8b949e" }} />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "#8b949e" }}
                  tickFormatter={(val) => `${(val * 100).toFixed(0)}%`}
                />
                <Tooltip
                  cursor={{ fill: "rgba(255,255,255,0.05)" }}
                  contentStyle={{ backgroundColor: "#161b22", borderColor: "#30363d", borderRadius: "8px" }}
                  formatter={(value: number) => formatPercent(value * 100)}
                  labelStyle={{ color: "#8b949e" }}
                />
                <Bar dataKey="avg_return" radius={[4, 4, 0, 0]}>
                  {seasonality.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.avg_return >= 0 ? "#00d26a" : "#ef4444"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-[var(--muted)] text-sm">
              Need more historical data (5y or Max range) to compute seasonality
            </div>
          )}
        </div>
      </div>

      {/* Underwater Drawdown */}
      <div className="bg-[var(--surface-alt)] p-4 rounded-xl border border-[var(--border)]">
        <h3 className="text-sm font-semibold text-[var(--muted)] uppercase tracking-wider mb-4">
          Underwater Drawdown
        </h3>
        <div className="h-[250px] w-full">
          {drawdown && drawdown.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={drawdown} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                <XAxis
                  dataKey="timestamp"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "#8b949e" }}
                  tickFormatter={(val) => new Date(val).getFullYear().toString()}
                  minTickGap={50}
                />
                <YAxis
                  reversed
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "#8b949e" }}
                  tickFormatter={(val) => `${(val * 100).toFixed(0)}%`}
                />
                <Tooltip
                  contentStyle={{ backgroundColor: "#161b22", borderColor: "#30363d", borderRadius: "8px" }}
                  formatter={(value: number) => formatPercent(value * 100)}
                  labelFormatter={(val) => new Date(val).toLocaleDateString()}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="#ef4444"
                  fill="#ef4444"
                  fillOpacity={0.3}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-[var(--muted)] text-sm">
              Need more historical data (5y or Max range) to compute drawdown
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
