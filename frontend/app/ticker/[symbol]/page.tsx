import { fetchTicker } from "@/lib/api";
import TickerPageClient from "@/app/ticker/[symbol]/TickerPageClient";

interface TickerPageProps {
  params: Promise<{ symbol: string }>;
  searchParams: Promise<{ range?: string; ai?: string }>;
}

export default async function TickerPage({ params, searchParams }: TickerPageProps) {
  const { symbol } = await params;
  const resolvedSearch = await searchParams;
  const range = (resolvedSearch?.range as string) || "1y";
  const ai = resolvedSearch?.ai !== "false";

  let data;
  let error: string | null = null;

  try {
    data = await fetchTicker(symbol, range as any, ai);
  } catch (e) {
    error = e instanceof Error ? e.message : "Failed to load ticker data";
  }

  if (error || !data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 p-8">
        <div className="text-6xl">📉</div>
        <h1 className="text-2xl font-bold">Ticker Not Found</h1>
        <p className="text-[var(--muted)]">{error || `Could not find data for "${symbol}"`}</p>
      </div>
    );
  }

  return <TickerPageClient data={data} />;
}
