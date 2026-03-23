import { create } from "zustand";

interface LiveMarketsState {
  symbols: string[];
  indicators: Record<string, string[]>;
  addSymbol: (symbol: string) => void;
  removeSymbol: (symbol: string) => void;
  swapSymbols: (from: number, to: number) => void;
  toggleIndicator: (symbol: string, indicator: string) => void;
  clearAll: () => void;
}

export const useLiveMarketsStore = create<LiveMarketsState>((set) => ({
  symbols: [],
  indicators: {},
  addSymbol: (symbol) =>
    set((state) => {
      if (state.symbols.length >= 4) return state;
      if (state.symbols.includes(symbol.toUpperCase())) return state;
      return { 
        symbols: [...state.symbols, symbol.toUpperCase()],
        indicators: { ...state.indicators, [symbol.toUpperCase()]: [] } // Start with none
      };
    }),
  removeSymbol: (symbol) =>
    set((state) => {
      const newInd = { ...state.indicators };
      delete newInd[symbol];
      return {
        symbols: state.symbols.filter((s) => s !== symbol),
        indicators: newInd,
      };
    }),
  swapSymbols: (from, to) =>
    set((state) => {
      const next = [...state.symbols];
      [next[from], next[to]] = [next[to], next[from]];
      return { symbols: next };
    }),
  toggleIndicator: (symbol, indicator) =>
    set((state) => {
      const current = state.indicators[symbol] || [];
      const isSelected = current.includes(indicator);
      
      // MACD and RSI shouldn't be together on live chart ideally, but we'll allow standard toggling
      const newIndicators = isSelected
        ? current.filter((i) => i !== indicator)
        : [...current, indicator];
        
      return {
        indicators: {
          ...state.indicators,
          [symbol]: newIndicators,
        },
      };
    }),
  clearAll: () => set({ symbols: [], indicators: {} }),
}));
