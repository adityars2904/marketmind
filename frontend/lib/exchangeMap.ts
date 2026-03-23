export const exchangeMap: Record<string, string> = {
  ".NS": "National Stock Exchange of India",
  ".BO": "Bombay Stock Exchange",
  ".L": "London Stock Exchange",
  "=X": "Forex pair",
  "=F": "Futures contract",
  "-USD": "Crypto / USD pair",
};

export function getFullExchangeName(symbolOrSuffix: string): string | null {
  if (!symbolOrSuffix) return null;
  for (const [suffix, fullName] of Object.entries(exchangeMap)) {
    if (symbolOrSuffix.endsWith(suffix) || symbolOrSuffix === suffix) {
      return fullName;
    }
  }
  return null;
}
