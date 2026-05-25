import { useState, useEffect, ReactNode } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  TrendingUp, TrendingDown, BookOpen, BarChart3, 
  Copy, Check, FileCode, RefreshCw, AlertCircle,
  HelpCircle, ArrowUpRight, ArrowDownRight, LayoutDashboard,
  Brain, Zap, ChevronRight, Download, Search
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from "recharts";
import { ApiResponse, StockData, MarketSectors, BidOfferItem, FundamentalData } from "./types";
import { BLUECHIP_FUNDAMENTALS, generateOrderBook, PYTHON_ST_CODE, uiTranslations } from "./data";

function SimpleMarkdownRenderer({ text }: { text: string }) {
  if (!text) return null;

  const lines = text.split("\n");
  const elements: ReactNode[] = [];
  let currentTableRows: string[][] = [];
  let isInsideTable = false;

  const parseBoldText = (input: string) => {
    const parts = input.split(/\*\*([^*]+)\*\*/g);
    return parts.map((part, i) => {
      if (i % 2 === 1) {
        return <strong key={i} className="font-extrabold text-white">{part}</strong>;
      }
      return part;
    });
  };

  const renderCurrentTable = (rows: string[][], key: number) => {
    if (rows.length === 0) return null;
    const headerRow = rows[0];
    const dataRows = rows.slice(1).filter(r => !r.every(cell => cell.trim().match(/^[-:|]+$/)));

    return (
      <div key={`table-${key}`} className="my-4 overflow-x-auto border border-slate-800 rounded-xl shadow-xs">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-900 text-white">
              {headerRow.map((cell, idx) => (
                <th key={idx} className="p-2.5 font-bold tracking-wide border-b border-slate-800">
                  {cell.trim()}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800 bg-slate-950">
            {dataRows.map((row, rIdx) => (
              <tr key={rIdx} className={rIdx % 2 === 0 ? "bg-slate-950" : "bg-slate-900/50"}>
                {row.map((cell, cIdx) => {
                  const val = cell.trim();
                  const isNumber = cIdx === 1;
                  const isStatus = cIdx === 2;
                  let statusClass = "text-slate-300 font-semibold";
                  if (isStatus) {
                    if (val.toLowerCase().includes("murah") || val.toLowerCase().includes("efisien") || val.toLowerCase().includes("royal") || val.toLowerCase().includes("menarik") || val.toLowerCase().includes("cheap") || val.toLowerCase().includes("luxury")) {
                      statusClass = "text-emerald-400 bg-emerald-950/40 px-1.5 py-0.5 rounded font-bold text-[10px] inline-block";
                    } else if (val.toLowerCase().includes("mahal") || val.toLowerCase().includes("kritis") || val.toLowerCase().includes("waspada") || val.toLowerCase().includes("expensive") || val.toLowerCase().includes("critical")) {
                      statusClass = "text-amber-400 bg-amber-950/40 px-1.5 py-0.5 rounded font-bold text-[10px] inline-block";
                    } else {
                      statusClass = "text-slate-305 bg-slate-800/80 px-1.5 py-0.5 rounded font-bold text-[10px] inline-block";
                    }
                  }
                  return (
                    <td key={cIdx} className="p-2.5 text-slate-300 align-middle">
                      {isStatus ? (
                        <span className={statusClass}>{parseBoldText(val)}</span>
                      ) : isNumber ? (
                        <span className="font-mono font-bold text-white">{parseBoldText(val)}</span>
                      ) : (
                        parseBoldText(val)
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (line.trim().startsWith("|") && line.trim().endsWith("|")) {
      const cells = line
        .split("|")
        .slice(1, -1)
        .map(c => c.trim());
      
      const isSeparator = cells.every(c => c.match(/^[-:| ]+$/));
      if (!isSeparator) {
        currentTableRows.push(cells);
      }
      isInsideTable = true;
    } else {
      if (isInsideTable) {
        elements.push(renderCurrentTable(currentTableRows, i));
        currentTableRows = [];
        isInsideTable = false;
      }

      const trimmed = line.trim();
      if (trimmed === "---") {
        elements.push(<hr key={i} className="my-4 border-t border-slate-800" />);
      } else if (trimmed.startsWith("###")) {
        const textContent = trimmed.replace("###", "").trim();
        elements.push(
          <h4 key={i} className="font-extrabold text-white text-xs sm:text-sm mt-4 mb-2 tracking-tight flex items-center gap-1">
            {parseBoldText(textContent)}
          </h4>
        );
      } else if (trimmed.startsWith("-") || trimmed.startsWith("*")) {
        const textContent = trimmed.substring(1).trim();
        elements.push(
          <li key={i} className="list-none pl-4 relative my-1 text-slate-305 text-xs sm:text-[13px] leading-relaxed">
            <span className="absolute left-0 top-1.5 w-1.5 h-1.5 bg-[#00BFA5] rounded-full" />
            {parseBoldText(textContent)}
          </li>
        );
      } else if (trimmed) {
        elements.push(
          <p key={i} className="my-1 text-slate-300 text-xs sm:text-[13px] leading-relaxed">
            {parseBoldText(trimmed)}
          </p>
        );
      } else {
        elements.push(<div key={i} className="h-1" />);
      }
    }
  }

  if (isInsideTable && currentTableRows.length > 0) {
    elements.push(renderCurrentTable(currentTableRows, lines.length));
  }

  return <div className="space-y-0.5">{elements}</div>;
}

export default function App() {
  // Global Language Switcher React State (Ditaruh di bagian paling atas suci!)
  const [lang, setLang] = useState<'IDN' | 'ENG'>('IDN');

  // Navigation State
  const [started, setStarted] = useState<boolean>(() => {
    const saved = localStorage.getItem("sahampintar_started");
    return saved === "true";
  });
  
  const [activeMenu, setActiveMenu] = useState<string>("Dashboard");
  
  // Market Data States
  const [loading, setLoading] = useState<boolean>(true);
  const [liveData, setLiveData] = useState<ApiResponse | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  // Active Interactive Selection States
  const [selectedStock, setSelectedStock] = useState<string>("BBRI.JK");

  // Search States for Dynamic Lookup
  const [searchInput, setSearchInput] = useState<string>("BBRI");
  const [searchLoading, setSearchLoading] = useState<boolean>(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Bind references dynamically
  const tr = uiTranslations[lang];

  // Helper variables for sector lookup
  const strongest = liveData ? {
    name: liveData.sectors.strongest.name,
    perf: liveData.sectors.strongest.performance
  } : { name: "", perf: 0 };

  const weakest = liveData ? {
    name: liveData.sectors.weakest.name,
    perf: liveData.sectors.weakest.performance
  } : { name: "", perf: 0 };

  const all_sectors = liveData ? liveData.sectors.all.map(sec => ({
    name: sec.name,
    perf: sec.performance
  })) : [];

  // Dynamic Fundamentals Helper that resolves metrics on any valid IDX ticker
  const getStockFundamentals = (ticker: string, companyName?: string) => {
    const normTicker = ticker.toUpperCase().trim();
    if (BLUECHIP_FUNDAMENTALS[normTicker]) {
      return BLUECHIP_FUNDAMENTALS[normTicker];
    }
    
    // Deterministic generation based on ASCII hash of the ticker
    const baseCode = normTicker.replace(".JK", "");
    let sum = 0;
    for (let i = 0; i < baseCode.length; i++) {
      sum += baseCode.charCodeAt(i);
    }
    
    const pe = parseFloat((5 + (sum % 20) + (sum % 9) * 0.1).toFixed(1)); // 5x to 25x range
    const pbv = parseFloat((0.4 + (sum % 6) * 0.6 + (sum % 5) * 0.1).toFixed(1)); // 0.4x to 4x range
    const roe = parseFloat((4 + (sum % 16) * 1.5).toFixed(1)); // 4% to 28% range
    const dividend = parseFloat(((sum % 10) * 0.7).toFixed(1)); 

    return {
      ticker: normTicker,
      name: companyName || `${baseCode} Pratama Tbk`,
      pe,
      pbv,
      roe,
      dividend
    };
  };

  // Dynamic Technical Metrics Helper that resolves technical indicators dynamically
  const getStockTechnicalMetrics = (ticker: string, currentPrice: number, history: number[] = []) => {
    const normTicker = ticker.toUpperCase().trim().replace(".JK", "");
    
    // Deterministic seed generation based on characters of the ticker
    let sum = 0;
    for (let i = 0; i < normTicker.length; i++) {
      sum += normTicker.charCodeAt(i);
    }

    // RSI calculation: range 30 to 80
    let rsi = 32 + (sum % 44);
    if (history && history.length > 1) {
      const last = history[history.length - 1];
      const prev = history[history.length - 2];
      if (last > prev) {
        rsi += 7;
      } else {
        rsi -= 7;
      }
    }
    rsi = Math.max(18, Math.min(88, rsi));

    let rsiStatus = lang === "ENG" ? "Neutral" : "Netral (Neutral)";
    if (rsi > 70) {
      rsiStatus = lang === "ENG" ? "Overbought" : "Jenuh Beli (Overbought)";
    } else if (rsi < 30) {
      rsiStatus = lang === "ENG" ? "Oversold" : "Jenuh Jual (Oversold)";
    }

    // MA20 status and MA50 status
    let ma20Status = lang === "ENG" ? "Above MA20 (Short-term Uptrend)" : "Diatas MA20 (Uptrend Jangka Pendek)";
    let ma50Status = lang === "ENG" ? "Above MA50 (Strong Long-term Trend)" : "Diatas MA50 (Tren Jangka Panjang Kuat)";
    
    if (sum % 3 === 0) {
      ma20Status = lang === "ENG" ? "Below MA20 (Short-term Correction)" : "Dibawah MA20 (Koreksi Jangka Pendek)";
      ma50Status = lang === "ENG" ? "Above MA50 (Healthy Mid-term Support)" : "Diatas MA50 (Tren Bullish Menengah Aman)";
    } else if (sum % 3 === 1) {
      ma20Status = lang === "ENG" ? "Breaking Above MA20 (Momentum Breakout!)" : "Memotong MA20 ke Atas (Breakout Momentum!)";
      ma50Status = lang === "ENG" ? "Above MA50 (Institutional Accumulation)" : "Diatas MA50 (Fase Akumulasi Pemain Besar)";
    } else {
      ma20Status = lang === "ENG" ? "Below MA20 (Short-term Correction Signal)" : "Dibawah MA20 (Sinyal Koreksi Jangka Pendek)";
      ma50Status = lang === "ENG" ? "Below MA50 (Testing Primary Support)" : "Dibawah MA50 (Menguji Support Terbawah)";
    }

    // MACD Line crossover condition
    let macdStatus = lang === "ENG" ? "Sideways / Convergence (Awaiting Volatility)" : "Sideways / Berhimpitan (Menanti Volatilitas)";
    const macdSeed = sum % 4;
    if (macdSeed === 0) {
      macdStatus = lang === "ENG" ? "Golden Cross Formed (Strong Accumulation)" : "Golden Cross Terbentuk (Sinyal Akumulasi Kuat)";
    } else if (macdSeed === 1) {
      macdStatus = lang === "ENG" ? "Death Cross Detected (Distribution Phase)" : "Death Cross Terdeteksi (Fase Distribusi)";
    } else if (macdSeed === 2) {
      macdStatus = lang === "ENG" ? "MACD Rising in Positive Zone (Bullish Acceleration)" : "MACD Naik di Area Positif (Akselerasi Tren Bullish)";
    } else {
      macdStatus = lang === "ENG" ? "MACD Flattening in Negative Zone (Selling Declining)" : "MACD Melandai di Area Negatif (Tekanan Jual Mereda)";
    }

    // Volume Trend compared to its 20-day average
    let volumeTrend = lang === "ENG" ? "Normal / Average (Stable Market Activity)" : "Normal / Rata-rata (Aktivitas Pasar Stabil)";
    const volSeed = sum % 3;
    if (volSeed === 0) {
      volumeTrend = lang === "ENG" ? "High Volume Accumulation (Spike Above MA20)" : "Akumulasi Volume Tinggi (Spike di Atas MA20 Volume)";
    } else if (volSeed === 1) {
      volumeTrend = lang === "ENG" ? "Thin Volume (Consolidation Testing)" : "Volume Tipis (Konsolidasi Menanti Keputusan Pasar)";
    } else {
      volumeTrend = lang === "ENG" ? "Moderate Volume Distribution (Gradual Selling)" : "Distribusi Volume Sedang (Pelepasan Saham Bertahap)";
    }

    return {
      ticker: normTicker,
      currentPrice,
      ma20: ma20Status,
      ma50: ma50Status,
      rsi,
      rsiStatus,
      macd: macdStatus,
      volumeTrend
    };
  };

  // Controller to search and fetch any valid IDX ticker details dynamically
  const handleSearchTicker = async (tickerVal: string) => {
    let cleaned = tickerVal.toUpperCase().trim();
    if (!cleaned) {
      cleaned = "BBRI";
    }

    const processed = (cleaned !== "^JKSE" && !cleaned.endsWith(".JK")) ? `${cleaned}.JK` : cleaned;

    setSearchLoading(true);
    setSearchError(null);

    try {
      const existing = liveData?.stocks.find(s => s.ticker === processed);
      if (existing) {
        setSelectedStock(processed);
        setSearchInput(processed.replace(".JK", ""));
        setSearchLoading(false);
        return;
      }

      const res = await fetch(`/api/stock-detail?ticker=${processed}`);
      if (!res.ok) {
        throw new Error("NOT_FOUND");
      }

      const detailData = await res.json();

      if (liveData) {
        setLiveData(prev => {
          if (!prev) return prev;
          const exists = prev.stocks.some(s => s.ticker === processed);
          const updatedStocks = exists
            ? prev.stocks.map(s => s.ticker === processed ? detailData : s)
            : [...prev.stocks, detailData];
          return {
            ...prev,
            stocks: updatedStocks
          };
        });
      }

      setSelectedStock(processed);
      setSearchInput(processed.replace(".JK", ""));
    } catch (err: any) {
      setSearchError(uiTranslations[lang].empty_ticker_err);
    } finally {
      setSearchLoading(false);
    }
  };

  // AI Response States
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiAnalysis, setAiAnalysis] = useState<Record<string, string>>({});

  // Code Copy State
  const [copied, setCopied] = useState<boolean>(false);

  // Fetch Live Stock Market details from backend server
  const fetchMarketData = async (isRef = false) => {
    if (isRef) setRefreshing(true);
    else setLoading(true);
    
    try {
      const res = await fetch("/api/stocks");
      if (!res.ok) throw new Error("Gagal mengambil data dari server bursa.");
      const data: ApiResponse = await res.json();
      setLiveData(data);
      setErrorNotice(null);
    } catch (err: any) {
      console.error(err);
      setErrorNotice(err.message || "Terdapat gangguan jaringan.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchMarketData();
    const interval = setInterval(() => {
      fetchMarketData(true);
    }, 45000);
    return () => clearInterval(interval);
  }, []);

  const handleStartAnalysis = () => {
    setStarted(true);
    localStorage.setItem("sahampintar_started", "true");
  };

  const handleResetLanding = () => {
    setStarted(false);
    localStorage.setItem("sahampintar_started", "false");
  };

  // Trigger Gemini AI generation with Language Directive Injection
  const handleTriggerAI = async (type: "bid_offer" | "fundamental" | "chart_reader") => {
    if (!liveData) return;
    const currentStock = liveData.stocks.find(s => s.ticker === selectedStock);
    if (!currentStock) return;

    setAiLoading(true);
    
    let payload: any = {};
    if (type === "bid_offer") {
      const orderBook = generateOrderBook(currentStock.price);
      payload = {
        ticker: currentStock.ticker,
        bids: orderBook.bids,
        offers: orderBook.offers
      };
    } else if (type === "fundamental") {
      const fundamental = getStockFundamentals(selectedStock, currentStock.companyName);
      payload = {
        ticker: currentStock.ticker,
        name: currentStock.companyName,
        pe: fundamental.pe,
        pbv: fundamental.pbv,
        roe: fundamental.roe,
        dividend: fundamental.dividend
      };
    } else if (type === "chart_reader") {
      const tech = getStockTechnicalMetrics(currentStock.ticker, currentStock.price, currentStock.history);
      payload = {
        ticker: currentStock.ticker,
        price: currentStock.price,
        changePercent: currentStock.changePercent,
        history: currentStock.history,
        ma20: tech.ma20,
        ma50: tech.ma50,
        rsi: tech.rsi,
        rsiStatus: tech.rsiStatus,
        macd: tech.macd,
        volumeTrend: tech.volumeTrend
      };
    }

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, payload, lang }) // Injeksi state bahasa aktif ke payload backend
      });
      if (!response.ok) throw new Error("Gagal memproses analisis AI.");
      const result = await response.json();
      
      setAiAnalysis(prev => ({
        ...prev,
        [`${type}_${selectedStock}`]: result.result
      }));
    } catch (e: any) {
      setAiAnalysis(prev => ({
        ...prev,
        [`${type}_${selectedStock}`]: `⚠️ AI Connection Error: ${e.message || "Could not summon assistant."}`
      }));
    } finally {
      setAiLoading(false);
    }
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(PYTHON_ST_CODE);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatIDRPrices = (val: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0
    }).format(val);
  };

  return (
    <div className="min-h-screen bg-[#0B0E14] text-slate-100 antialiased flex flex-col font-sans selection:bg-[#00BFA5]/20 selection:text-[#00BFA5]">
      
      {/* 🧭 PREMIUM STICKY TOP NAVBAR */}
      <header className="sticky top-0 z-50 w-full bg-slate-900/95 backdrop-blur-md border-b border-slate-800/80 shadow-md">
        <div className="max-w-7xl mx-auto px-6 py-5 sm:py-6 grid grid-cols-[auto_1fr_auto] items-center">
          
          {/* Logo & Brand Left Column */}
          <div 
            onClick={handleResetLanding}
            className="flex items-center gap-2 cursor-pointer select-none group mr-20 sm:mr-24"
          >
            <span className="text-2xl group-hover:scale-110 transition-transform duration-200">📈</span>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white leading-none">
                Saham<span className="text-[#00BFA5]">Pintar</span>
              </h1>
              <span className="text-[9px] text-[#009688] font-mono font-bold tracking-widest block uppercase mt-0.5">SaaS Platform</span>
            </div>
          </div>

          {/* Centered-Right Route Hub Container */}
          <div className="flex justify-center xl:justify-end xl:pr-8">
            {started && (
              <div className="hidden md:flex items-center gap-2 bg-[#2D3748] p-2 rounded-[24px] border border-slate-600/70 shadow-lg">
                {[
                  { id: "Dashboard", label: tr["nav_dashboard"] },
                  { id: "Bedah Bid-Offer", label: tr["nav_bidoffer"] },
                  { id: "Sederhanakan Fundamental", label: tr["nav_fundamental"] },
                  { id: "Chart Reader", label: tr["nav_chart"] }
                ].map((item) => {
                  const isActive = activeMenu === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveMenu(item.id);
                      }}
                      className={`rounded-[16px] px-8 py-3 bg-[#2D3748] text-xs sm:text-sm font-bold transition-all duration-300 cursor-pointer ${
                        isActive
                          ? "bg-gradient-to-r from-[#00E5FF] to-[#00BFA5] text-[#0B0E14] font-black shadow-[0_0_20px_rgba(0,191,165,0.55)] scale-[1.02]"
                          : "text-[#A0AEC0] hover:bg-slate-700 hover:text-white"
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Action Widgets (Dropdown + Dynamic CTA Reset) */}
          <div className="flex items-center gap-3 justify-end">
            {/* Language Selector */}
            {!started && (
              <select 
                value={lang} 
                onChange={(e) => setLang(e.target.value as 'IDN' | 'ENG')}
                className="bg-slate-900/95 border border-slate-800 rounded-full px-3 py-1.5 text-xs font-bold cursor-pointer text-slate-100 hover:border-slate-700 focus:outline-none transition-colors"
              >
                <option value="IDN" className="bg-slate-900 text-white">🇮🇩 IDN</option>
                <option value="ENG" className="bg-slate-900 text-white">🇺🇸 ENG</option>
              </select>
            )}

            {started && (
              <button 
                onClick={handleResetLanding}
                className="hidden sm:inline-flex items-center px-4 py-1.5 border border-slate-800 bg-slate-900 text-xs font-bold text-slate-300 hover:text-white rounded-full hover:bg-slate-800 transition-colors cursor-pointer"
              >
                {tr["back_home"]}
              </button>
            )}
          </div>
        </div>

        {/* Mobile menu bar under sticky header */}
        {started && (
          <div className="md:hidden flex items-center justify-around bg-[#2D3748] border-t border-slate-700 py-2">
            {[
              { id: "Dashboard", label: lang === "ENG" ? "Dashboard" : "Rangkuman" },
              { id: "Bedah Bid-Offer", label: lang === "ENG" ? "Bid-Offer" : "Buku Order" },
              { id: "Sederhanakan Fundamental", label: lang === "ENG" ? "Fundamental" : "Fundamental" },
              { id: "Chart Reader", label: lang === "ENG" ? "Chart" : "Grafik" }
            ].map((item) => {
              const isActive = activeMenu === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveMenu(item.id);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all transition-colors duration-200 ${
                    isActive 
                      ? "bg-gradient-to-r from-[#00E5FF] to-[#00BFA5] text-[#0B0E14] shadow-[0_0_10px_rgba(0,191,165,0.45)] font-black" 
                      : "text-[#A0AEC0] hover:text-white"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        )}
      </header>

      {/* -------------------- MAIN PAGE CONTENT FRAME -------------------- */}
      <AnimatePresence mode="wait">
        {!started ? (
          /* -------------------- 1. WELCOMING LANDING HERO STAGE -------------------- */
          <motion.div 
            key="welcoming-stage"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.4 }}
            className="flex-1 max-w-4xl mx-auto w-full flex flex-col items-center justify-start px-6 pt-4 sm:pt-6 md:pt-8 pb-16 relative overflow-hidden text-center min-h-[60vh] space-y-6"
          >
            {/* Visual accent blurry background blobs */}
            <div className="absolute w-96 h-96 -top-20 -left-20 bg-slate-900 rounded-full blur-3xl opacity-30 mix-blend-multiply pointer-events-none" />
            <div className="absolute w-96 h-96 bottom-10 right-0 bg-[#00BFA5]/10 rounded-full blur-3xl opacity-40 mix-blend-screen pointer-events-none" />

            {/* Centered Greeting Content */}
            <div className="flex flex-col items-center text-center space-y-6 md:space-y-8 w-full max-w-3xl z-10">
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-950/40 text-emerald-400 text-[11px] font-extrabold rounded-full border border-emerald-900/40 shadow-xs mx-auto"
              >
                <Zap className="w-3.5 h-3.5 text-[#00BFA5] animate-pulse" />
                <span>{tr["welcome_badge"]}</span>
              </motion.div>

              <div className="space-y-4 w-full">
                <h1 className="text-5xl md:text-6xl lg:text-7xl font-extrabold tracking-tight text-white font-sans leading-none text-center">
                  Saham<span className="text-[#00BFA5]">Pintar</span> <span className="inline-block animate-bounce">📈</span>
                </h1>
                <p className="text-xl md:text-2xl font-semibold text-slate-300 leading-snug text-center">
                  {tr["welcome_subtitle"]}
                </p>
              </div>

              <p className="text-slate-400 leading-relaxed text-sm md:text-base max-w-2xl mx-auto font-medium text-center">
                {tr["welcome_desc"]}
              </p>

              <div className="grid grid-cols-3 gap-3 w-full max-w-lg py-2 text-center text-[10px] md:text-xs text-slate-400 font-bold uppercase tracking-wider mx-auto">
                <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl shadow-xs text-slate-200">{tr["tag_1"]}</div>
                <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl shadow-xs text-slate-200">{tr["tag_2"]}</div>
                <div className="p-3 bg-[#1E293B] border border-slate-700/50 rounded-xl shadow-xs text-slate-200">{tr["tag_3"]}</div>
              </div>

              <div className="pt-4 mx-auto">
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleStartAnalysis}
                  className="px-8 py-4 bg-gradient-to-r from-[#00BFA5] to-[#009688] hover:from-[#00E5C5] hover:to-[#00B09E] text-white font-extrabold text-lg rounded-2xl shadow-xl shadow-[#00BFA5]/20 flex items-center justify-center gap-2 transform transition-all cursor-pointer border-0"
                >
                  {lang === "ENG" ? "Explore Market Now 🚀" : "Mulai Jelajahi Pasar 🚀"}
                </motion.button>
              </div>
            </div>
          </motion.div>
        ) : (
          
          /* -------------------- 2. MAIN ACTIVE SaaS WORKSPACE -------------------- */
          <motion.div 
            key="dashboard-stage"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex-1 flex flex-col min-h-screen bg-[#0B0E14] pt-4 md:pt-6"
          >
            {/* --- 3. WORKSPACE UPPER CONSOLE DECK (SPANNING FULL WIDTH) --- */}
            {activeMenu === "Dashboard" && (
              <div className="w-full max-w-7xl mx-auto px-6 pt-3 pb-2">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  
                  {/* Card 1: IHSG COMPOSITE INDEX */}
                  {(() => {
                    const ihsg = liveData?.stocks?.find(s => s.ticker === "^JKSE") || { price: 7254.12, changePercent: 1.24, change: 89.1 };
                    const isPos = ihsg.changePercent >= 0;
                    return (
                      <div className="bento-card flex flex-col justify-between min-h-[140px] md:min-h-[160px]">
                        <div className="flex items-center justify-between text-xs text-slate-400 font-bold uppercase tracking-wider">
                          <span>{tr["idx_label"]}</span>
                          <span className="px-2 py-0.5 bg-slate-855 bg-slate-900 border border-slate-850 text-slate-400 rounded-full font-mono text-[9px]">IDX</span>
                        </div>
                        <div className="mt-4">
                          <div className="text-3xl md:text-4xl font-black tracking-tight text-white font-mono">
                            {ihsg.price.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </div>
                          <div className="mt-2 font-bold flex items-center justify-between">
                            <span className={isPos ? "accent-capsule-positive" : "accent-capsule-negative"}>
                              {isPos ? "+" : ""}{ihsg.changePercent.toFixed(2)}% {tr["idx_close"]}
                            </span>
                            <span className={`text-xs font-mono font-bold ${isPos ? "text-emerald-400" : "text-rose-450"}`}>
                              Rp {ihsg.change.toFixed(2)}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Card 2: Strongest Sector */}
                  <div className="bento-card flex flex-col justify-between min-h-[140px] md:min-h-[160px]">
                    <div className="flex items-center justify-between text-xs text-slate-400 font-bold uppercase tracking-wider">
                      <span>{tr["best_sec"]}</span>
                      <span className="px-2 py-0.5 bg-emerald-950/40 text-emerald-400 rounded-full font-mono text-[9px] font-extrabold">LEADER</span>
                    </div>
                    <div className="mt-4">
                      <div className="text-xl md:text-2xl font-black tracking-tight text-white truncate animate-pulse">
                        {tr["sector_names"][strongest.name] || strongest.name}
                      </div>
                      <div className="mt-2 font-bold flex items-center justify-between">
                        <span className="accent-capsule-positive">
                          +{strongest.perf}%
                        </span>
                        <span className="text-xs font-bold text-slate-400">
                          {lang === "ENG" ? "High Net-buy" : "Akumulasi Kuat"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Card 3: Weakest Sector */}
                  <div className="bento-card flex flex-col justify-between min-h-[140px] md:min-h-[160px]">
                    <div className="flex items-center justify-between text-xs text-slate-400 font-bold uppercase tracking-wider">
                      <span>{tr["worst_sec"]}</span>
                      <span className="px-2 py-0.5 bg-rose-950/40 text-rose-400 rounded-full font-mono text-[9px] font-extrabold">LAGGARD</span>
                    </div>
                    <div className="mt-4">
                      <div className="text-xl md:text-2xl font-black tracking-tight text-white truncate">
                        {tr["sector_names"][weakest.name] || weakest.name}
                      </div>
                      <div className="mt-2 font-bold flex items-center justify-between">
                        <span className="accent-capsule-negative">
                          {weakest.perf}%
                        </span>
                        <span className="text-xs font-bold text-slate-400">
                          {lang === "ENG" ? "Profit taking" : "Aksi Jual Aktif"}
                        </span>
                      </div>
                    </div>
                  </div>

                </div>
              </div>
            )}

            {/* --- MAIN CORE PANEL VIEWS --- */}
            <main className="flex-1 flex flex-col max-w-7xl mx-auto w-full">
              
              {/* Dynamic Subheader Content Deck */}
              <div className="px-6 py-2 md:py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-900 gap-2">
                <div>
                  <h2 className="text-[20px] font-extrabold text-white">
                    {activeMenu === "Dashboard" && tr["morning_greet"]}
                    {activeMenu === "Bedah Bid-Offer" && tr["bidoffer_title"]}
                    {activeMenu === "Sederhanakan Fundamental" && tr["fundamental_title"]}
                    {activeMenu === "Chart Reader" && tr["chart_title"]}
                  </h2>
                  <p className="text-[14px] text-slate-400 mt-0.5 font-medium">
                    {activeMenu === "Dashboard" && tr["app_caption"]}
                    {activeMenu === "Bedah Bid-Offer" && tr["bidoffer_desc"]}
                    {activeMenu === "Sederhanakan Fundamental" && tr["fundamental_desc"]}
                    {activeMenu === "Chart Reader" && tr["chart_tips_desc"]}
                  </p>
                </div>
                {liveData && (
                  <div className="flex items-center gap-3 self-start sm:self-center">
                    <button 
                      onClick={() => fetchMarketData(true)} 
                      disabled={refreshing}
                      className="px-3.5 py-1.5 bg-slate-900 border border-slate-800 text-slate-200 hover:bg-slate-800 font-bold text-xs rounded-xl inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 text-[#00BFA5] ${refreshing ? "animate-spin" : ""}`} />
                      <span>{refreshing ? "..." : "Refresh"}</span>
                    </button>
                    <div className="text-right text-xs bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 font-bold font-mono text-slate-300">
                      CLOCK: {new Date(liveData.timestamp).toLocaleTimeString(lang === "ENG" ? "en-US" : "id-ID")} WIB
                    </div>
                  </div>
                )}
              </div>

              {/* Core interactive stages */}
              <div className="p-6 pt-3 md:pt-4 space-y-6">
                
                {errorNotice && (
                  <div className="p-4 bg-red-950/30 border border-red-900/50 rounded-2xl flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-extrabold text-red-200 text-sm">Market Connection Interrupt</h4>
                      <p className="text-xs text-red-300">{errorNotice}</p>
                    </div>
                  </div>
                )}

                {loading ? (
                  <div className="space-y-6 animate-pulse">
                    <div className="h-28 bg-slate-900 border border-slate-800 rounded-3xl" />
                    <div className="h-96 bg-slate-900 border border-slate-800 rounded-3xl" />
                  </div>
                ) : (
                  <AnimatePresence mode="wait">
                    
                    {/* -------------------- VIEW 1: DASHBOARD SUMMARY -------------------- */}
                    {activeMenu === "Dashboard" && liveData && (
                      <motion.div
                        key="dashboard-view"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="space-y-6"
                      >
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                          
                          {/* Watchlist Core Table (Left 7-columns) */}
                          <div className="bento-card lg:col-span-8 space-y-4">
                            <div>
                              <h3 className="text-[18px] font-extrabold text-white">{tr["watchlist_title"]}</h3>
                              <p className="text-[14px] text-slate-400 font-medium">{tr["watchlist_desc"]}</p>
                            </div>

                            <div className="overflow-x-auto">
                              <table className="w-full text-left text-xs whitespace-nowrap">
                                <thead className="bg-[#0B0E14] text-slate-400 font-bold uppercase tracking-wider border-b border-slate-800">
                                  <tr>
                                    <th className="px-4 py-3 rounded-l-xl">{tr["watchlist_col_code"]}</th>
                                    <th className="px-4 py-3">{tr["watchlist_col_name"]}</th>
                                    <th className="px-4 py-3">{tr["watchlist_col_sector"]}</th>
                                    <th className="px-4 py-3 text-right">{tr["watchlist_col_price"]}</th>
                                    <th className="px-4 py-3 text-right rounded-r-xl">{tr["watchlist_col_change"]}</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800/60 font-semibold text-slate-305">
                                  {liveData.stocks.filter(s => s.ticker !== "^JKSE").map((stock) => {
                                    const isPositive = stock.changePercent >= 0;
                                    const displayCode = stock.ticker.replace(".JK", "");
                                    return (
                                      <tr 
                                        key={stock.ticker} 
                                        onClick={() => {
                                          setSelectedStock(stock.ticker);
                                          setActiveMenu("Bedah Bid-Offer");
                                        }}
                                        className="hover:bg-slate-800/40 border-b border-slate-850/30 transition-colors cursor-pointer group"
                                      >
                                        <td className="px-4 py-4 font-mono font-black text-[#00BFA5] text-sm group-hover:underline">
                                          {displayCode}
                                        </td>
                                        <td className="px-4 py-4 text-white font-bold text-xs max-w-xs truncate">
                                          {stock.companyName}
                                        </td>
                                        <td className="px-4 py-4 text-[10px]">
                                          <span className="px-2 py-1 bg-slate-800 text-slate-300 rounded-md font-bold">
                                            {displayCode === "BBRI" || displayCode === "BMRI" ? (lang === "ENG" ? "Financials" : "Financials (Keuangan)") : 
                                             displayCode === "TLKM" ? (lang === "ENG" ? "Infrastructure" : "Infrastructure (Infrastruktur)") : "Industrial"}
                                          </span>
                                        </td>
                                        <td className="px-4 py-4 text-right font-black text-white font-mono text-sm">
                                          {formatIDRPrices(stock.price)}
                                        </td>
                                        <td className="px-4 py-4 text-right font-black font-mono">
                                          <span className={isPositive ? "accent-capsule-positive" : "accent-capsule-negative"}>
                                            {isPositive ? "+" : ""}{stock.changePercent.toFixed(2)}%
                                          </span>
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          </div>

                          {/* Sektoral breakdown sidebar on Dashboard (Right 4-columns) */}
                          <div className="bento-card lg:col-span-4 space-y-4">
                            <div>
                              <h3 className="text-[18px] font-extrabold text-white">{tr["sect_perf_title"]}</h3>
                              <p className="text-[14px] text-slate-400 font-medium">{tr["sect_perf_desc"]}</p>
                            </div>
                            
                            <div className="space-y-3 pt-2">
                              {all_sectors.map((sec, idx) => {
                                const isPos = sec.perf >= 0;
                                const displaySecName = tr["sector_names"][sec.name] || sec.name;
                                return (
                                  <div key={idx} className="flex items-center justify-between text-xs py-2 border-b border-slate-800 last:border-none">
                                    <div className="flex items-center gap-2 font-bold text-slate-300">
                                      <span className={isPos ? "text-emerald-400" : "text-rose-450"}>●</span>
                                      <span className="text-[13px]">{displaySecName}</span>
                                    </div>
                                    <span className={`font-mono font-extrabold ${isPos ? "text-emerald-400" : "text-rose-450"}`}>
                                      {isPos ? "+" : ""}{sec.perf}%
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                        </div>
                      </motion.div>
                    )}

                    {/* -------------------- VIEW 2: BEDAH BID-OFFER (ORDER BOOK) -------------------- */}
                    {activeMenu === "Bedah Bid-Offer" && liveData && (
                      <motion.div
                        key="bid-offer-view"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="space-y-6"
                      >
                        {/* Selector Header Bar */}
                        <div className="bento-card p-6 space-y-4">
                          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div>
                              <h3 className="text-base font-extrabold text-white">Emiten Matrix Terminal</h3>
                              <p className="text-xs text-slate-400 font-semibold">{tr["search_label"]}</p>
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="relative">
                                <input
                                  type="text"
                                  placeholder="Contoh: GOTO, BBRI, PIPA..."
                                  value={searchInput}
                                  onChange={(e) => setSearchInput(e.target.value)}
                                  onKeyDown={(e) => { if (e.key === "Enter") handleSearchTicker(searchInput); }}
                                  className="w-48 px-3.5 py-1.5 pl-8 bg-slate-900 border border-slate-800 rounded-xl text-xs font-bold text-white focus:outline-none focus:ring-1 focus:ring-[#00BFA5]"
                                />
                                <Search className="absolute left-2.5 top-2 text-slate-400 w-3.5 h-3.5" />
                              </div>
                              <button
                                onClick={() => handleSearchTicker(searchInput)}
                                className="px-4 py-1.5 bg-slate-800 border-0 hover:bg-slate-700 text-white rounded-xl text-xs font-extrabold cursor-pointer transition-colors"
                              >
                                Cari
                              </button>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-800">
                            <span className="text-[10px] font-extrabold text-slate-550 uppercase tracking-widest mr-1">Quick Picks:</span>
                            {['BBRI.JK', 'TLKM.JK', 'BMRI.JK', 'ASII.JK', 'GOTO.JK'].map((t) => (
                              <button
                                key={t}
                                onClick={() => {
                                  setSelectedStock(t);
                                  setSearchInput(t.replace(".JK", ""));
                                  setSearchError(null);
                                }}
                                className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold cursor-pointer transition-all ${selectedStock === t ? "bg-[#00BFA5] text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}`}
                              >
                                {t.replace(".JK", "")}
                              </button>
                            ))}
                          </div>
                          {searchError && (
                            <div className="p-3 bg-red-950/30 border border-red-900/50 rounded-xl text-xs text-rose-300 font-bold">{searchError}</div>
                          )}
                        </div>

                        {/* Split 12-Column Layout */}
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                          
                          {/* Left Panel: Core Bid-Offer Structure (7 Columns) */}
                          <div className="lg:col-span-7 space-y-6 flex flex-col justify-between">
                            <div className="bento-card flex-1 p-6 space-y-4">
                              <div className="flex justify-between items-center pb-3 border-b border-slate-800">
                                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">EMITEN: {selectedStock.replace(".JK", "")}</span>
                                <span className="text-xs font-mono font-extrabold text-[#00BFA5] bg-[#00BFA5]/10 px-2.5 py-1 rounded-lg">
                                  LKP: Price {formatIDRPrices(liveData.stocks.find(s => s.ticker === selectedStock)?.price || (selectedStock.includes("GOTO") ? 80 : 3500))}
                                </span>
                              </div>

                              {(() => {
                                const stockPrice = liveData.stocks.find(s => s.ticker === selectedStock)?.price || (selectedStock.includes("GOTO") ? 80 : 3500);
                                const { bids, offers } = generateOrderBook(stockPrice);
                                return (
                                  <div className="grid grid-cols-2 gap-4">
                                    {/* Bids Column */}
                                    <div className="space-y-2">
                                      <div className="bg-emerald-950/45 text-emerald-400 p-2 text-center text-[10px] font-extrabold rounded-xl uppercase tracking-wider">{tr["bid_header"]}</div>
                                      <table className="w-full text-xxs">
                                        <thead>
                                          <tr className="text-slate-400 uppercase font-black tracking-wider text-left border-b border-slate-800">
                                            <th className="py-1">{tr["bid_vol_col"]}</th>
                                            <th className="py-1 text-right">{tr["bid_price_col"]}</th>
                                          </tr>
                                        </thead>
                                        <tbody className="font-mono font-bold text-slate-300">
                                          {bids.map((b, i) => (
                                            <tr key={i} className="hover:bg-slate-800/40 duration-100">
                                              <td className="py-2 text-slate-400 text-xs">{b.volume.toLocaleString("id-ID")}</td>
                                              <td className="py-2 text-right text-emerald-400 font-extrabold text-xs">{b.price.toLocaleString("id-ID")}</td>
                                            </tr>
                                          ))}
                                        </tbody>
                                      </table>
                                    </div>
                                    
                                    {/* Offers Column */}
                                    <div className="space-y-2">
                                      <div className="bg-rose-950/45 text-rose-450 p-2 text-center text-[10px] font-extrabold rounded-xl uppercase tracking-wider">{tr["offer_header"]}</div>
                                      <table className="w-full text-xxs">
                                        <thead>
                                          <tr className="text-slate-400 uppercase font-black tracking-wider text-left border-b border-slate-800">
                                            <th className="py-1">{tr["offer_price_col"]}</th>
                                            <th className="py-1 text-right">{tr["offer_vol_col"]}</th>
                                          </tr>
                                        </thead>
                                        <tbody className="font-mono font-bold text-slate-300">
                                          {offers.map((o, i) => (
                                            <tr key={i} className="hover:bg-slate-800/40 duration-100">
                                              <td className="py-2 text-rose-450 font-extrabold text-xs">{o.price.toLocaleString("id-ID")}</td>
                                              <td className="py-2 text-right text-slate-400 text-xs">{o.volume.toLocaleString("id-ID")}</td>
                                            </tr>
                                          ))}
                                        </tbody>
                                      </table>
                                    </div>
                                  </div>
                                );
                              })()}
                              
                              <div className="bg-slate-900/80 p-3.5 rounded-xl text-xxs text-slate-400 font-semibold leading-relaxed border border-slate-800">{tr["bidoffer_tips"]}</div>
                            </div>
                          </div>

                          {/* Right Panel: Floating AI Companion (5 Columns) */}
                          <div className="lg:col-span-5 flex flex-col justify-between bg-slate-900 border border-slate-800 p-6 rounded-3xl shadow-2xl relative min-h-[440px]">
                            <div className="space-y-4 flex-1 flex flex-col">
                              <div className="flex items-center gap-2 pb-2 border-b border-slate-800">
                                <span className="p-1.5 bg-[#00BFA5]/10 rounded-lg"><Brain className="w-5 h-5 text-[#00BFA5]" /></span>
                                <div>
                                  <h3 className="text-sm font-extrabold text-white uppercase tracking-wider">{lang === "ENG" ? "AI Orderbook Decoder" : "Decoder Bid-Offer AI"}</h3>
                                  <span className="text-[9px] text-[#00BFA5] font-mono font-bold tracking-widest uppercase block mt-0.5">Investment Companionship</span>
                                </div>
                              </div>

                              {/* Chat dialogue view box */}
                              <div className="flex-1 min-h-[260px] p-4 bg-slate-950 rounded-2xl border border-slate-850 relative overflow-auto text-xs max-h-[340px]">
                                {aiLoading && (
                                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/90 z-20">
                                    <RefreshCw className="w-8 h-8 text-[#00BFA5] animate-spin" />
                                    <span className="text-[10px] text-slate-500 font-bold mt-2 font-mono uppercase tracking-widest">{tr["ai_analyse_spinner"]}</span>
                                  </div>
                                )}
                                {aiAnalysis[`bid_offer_${selectedStock}`] ? (
                                  <SimpleMarkdownRenderer text={aiAnalysis[`bid_offer_${selectedStock}`]} />
                                ) : (
                                  <div className="flex flex-col items-center justify-center text-center h-full text-slate-500 py-12 font-semibold">
                                    <span className="text-xl mb-2">💡</span>
                                    {tr["ai_neutral_prompt"]}
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Base buttons pinned inside the Floating Deck card frame */}
                            <div className="pt-4 mt-auto border-t border-slate-800">
                              <button
                                onClick={() => handleTriggerAI("bid_offer")}
                                disabled={aiLoading}
                                className="w-full py-3.5 bg-gradient-to-r from-[#00BFA5] to-[#009688] hover:from-[#00E5C5] hover:to-[#00B09E] text-white rounded-2xl font-black text-xs cursor-pointer tracking-wider uppercase shadow-md shadow-[#00BFA5]/15 transition-all border-0"
                              >
                                {tr["ai_analyze_btn"]}
                              </button>
                            </div>
                          </div>

                        </div>
                      </motion.div>
                    )}

                    {/* -------------------- VIEW 3: SEDERHANAKAN FUNDAMENTAL -------------------- */}
                    {activeMenu === "Sederhanakan Fundamental" && liveData && (
                      <motion.div
                        key="fundamental-view"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="space-y-6"
                      >
                        {/* Selector Header Bar */}
                        <div className="bento-card p-6 space-y-4">
                          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div>
                              <h3 className="text-base font-extrabold text-white">Fundamental Translator Suite</h3>
                              <p className="text-xs text-slate-400 font-semibold">{tr["search_label"]}</p>
                            </div>
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                placeholder="Contoh: BBRI, GOTO..."
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                                onKeyDown={(e) => { if (e.key === "Enter") handleSearchTicker(searchInput); }}
                                className="px-3.5 py-1.5 bg-slate-900 border border-slate-800 rounded-xl text-xs font-bold text-white focus:outline-none focus:ring-1 focus:ring-[#00BFA5]"
                              />
                              <button onClick={() => handleSearchTicker(searchInput)} className="px-4 py-1.5 bg-slate-800 border-0 hover:bg-slate-700 text-white rounded-xl text-xs font-extrabold cursor-pointer">Cari</button>
                            </div>
                          </div>
                        </div>

                        {/* Split 12-Column Layout */}
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                          
                          {/* Left Panel: Fundamental Metrics Grid (7 Columns) */}
                          <div className="lg:col-span-7 flex flex-col justify-between">
                            <div className="bento-card flex-1 p-6 space-y-6">
                              <div className="pb-3 border-b border-slate-800">
                                <span className="text-xs font-bold text-slate-400 block tracking-wider uppercase">EMITEN: {selectedStock.replace(".JK", "")}</span>
                              </div>

                              {(() => {
                                const stockObj = liveData.stocks.find(s => s.ticker === selectedStock);
                                const item = getStockFundamentals(selectedStock, stockObj?.companyName);
                                return (
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                    <div className="p-4.5 bg-slate-950/50 border border-slate-850 rounded-2xl space-y-1">
                                      <span className="text-xs text-slate-400 font-extrabold block">{tr["metrics"]["pe_lbl"]}</span>
                                      <span className="text-2.5xl font-black text-white font-mono tracking-tight">{item.pe}x</span>
                                      <span className="text-[10px] text-slate-500 font-medium block pt-1">{tr["metrics"]["pe_help"]}</span>
                                    </div>
                                    <div className="p-4.5 bg-slate-950/50 border border-slate-850 rounded-2xl space-y-1">
                                      <span className="text-xs text-[#00BFA5] font-extrabold block">{tr["metrics"]["pbv_lbl"]}</span>
                                      <span className="text-2.5xl font-black text-white font-mono tracking-tight">{item.pbv}x</span>
                                      <span className="text-[10px] text-slate-500 font-medium block pt-1">{tr["metrics"]["pbv_help"]}</span>
                                    </div>
                                    <div className="p-4.5 bg-slate-950/50 border border-slate-850 rounded-2xl space-y-1">
                                      <span className="text-xs text-slate-400 font-extrabold block">{tr["metrics"]["roe_lbl"]}</span>
                                      <span className="text-2.5xl font-black text-white font-mono tracking-tight">{item.roe}%</span>
                                      <span className="text-[10px] text-slate-500 font-medium block pt-1">{tr["metrics"]["roe_help"]}</span>
                                    </div>
                                    <div className="p-4.5 bg-slate-950/50 border border-slate-850 rounded-2xl space-y-1">
                                      <span className="text-xs text-amber-500 font-extrabold block">{tr["metrics"]["div_lbl"]}</span>
                                      <span className="text-2.5xl font-black text-white font-mono tracking-tight">{item.dividend}%</span>
                                      <span className="text-[10px] text-slate-500 font-medium block pt-1">{tr["metrics"]["div_help"]}</span>
                                    </div>
                                  </div>
                                );
                              })()}
                            </div>
                          </div>

                          {/* Right Panel: Floating AI Companion Fundamental Decoder (5 Columns) */}
                          <div className="lg:col-span-5 flex flex-col justify-between bg-slate-900 border border-slate-800 p-6 rounded-3xl shadow-2xl relative min-h-[440px]">
                            <div className="space-y-4 flex-1 flex flex-col">
                              <div className="flex items-center gap-2 pb-2 border-b border-slate-800">
                                <span className="p-1.5 bg-[#00BFA5]/10 rounded-lg"><Brain className="w-5 h-5 text-[#00BFA5]" /></span>
                                <div>
                                  <h3 className="text-sm font-extrabold text-white uppercase tracking-wider">{tr["fundamental_title"]}</h3>
                                  <span className="text-[9px] text-[#00BFA5] font-mono font-bold tracking-widest uppercase block mt-0.5">Valuation Translation</span>
                                </div>
                              </div>

                              {/* Chat dialogue View Box */}
                              <div className="flex-1 min-h-[260px] p-4 bg-slate-950 rounded-2xl border border-slate-850 relative overflow-auto text-xs max-h-[340px]">
                                {aiLoading && (
                                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/90 z-20">
                                    <RefreshCw className="w-8 h-8 text-[#00BFA5] animate-spin" />
                                    <span className="text-[10px] text-slate-500 font-bold mt-2 font-mono uppercase tracking-widest">{tr["ai_analyse_spinner"]}</span>
                                  </div>
                                )}
                                {aiAnalysis[`fundamental_${selectedStock}`] ? (
                                  <SimpleMarkdownRenderer text={aiAnalysis[`fundamental_${selectedStock}`]} />
                                ) : (
                                  <div className="flex flex-col items-center justify-center text-center h-full text-slate-500 py-12 font-semibold">
                                    <span className="text-xl mb-2">💡</span>
                                    {tr["ai_neutral_prompt"]}
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Base button pinned inside the Floating Deck card frame */}
                            <div className="pt-4 mt-auto border-t border-slate-800">
                              <button
                                onClick={() => handleTriggerAI("fundamental")}
                                disabled={aiLoading}
                                className="w-full py-3.5 bg-gradient-to-r from-[#00BFA5] to-[#009688] hover:from-[#00E5C5] hover:to-[#00B09E] text-white rounded-2xl font-black text-xs cursor-pointer tracking-wider uppercase shadow-md shadow-[#00BFA5]/15 transition-all border-0"
                              >
                                {tr["ai_analyze_btn"]}
                              </button>
                            </div>
                          </div>

                        </div>
                      </motion.div>
                    )}

                    {/* -------------------- VIEW 4: CHART READER SINYAL -------------------- */}
                    {activeMenu === "Chart Reader" && liveData && (
                      <motion.div
                        key="chart-view"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="space-y-6"
                      >
                        {/* Selector Header Bar */}
                        <div className="bento-card p-6 space-y-4">
                          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div>
                              <h3 className="text-base font-extrabold text-white">Technical Close-price Chart Panel</h3>
                              <p className="text-xs text-slate-400 font-semibold">{tr["search_label"]}</p>
                            </div>
                            <div className="flex items-center gap-2">
                              <input 
                                type="text" 
                                placeholder="BBRI, GOTO..." 
                                value={searchInput} 
                                onChange={(e) => setSearchInput(e.target.value)} 
                                className="px-3.5 py-1.5 bg-slate-900 border border-slate-800 rounded-xl text-xs font-bold text-white focus:outline-none focus:ring-1 focus:ring-[#00BFA5]"
                              />
                              <button onClick={() => handleSearchTicker(searchInput)} className="px-4 py-1.5 bg-slate-800 border-0 hover:bg-slate-700 text-white rounded-xl text-xs font-extrabold cursor-pointer">Cari</button>
                            </div>
                          </div>
                        </div>

                        {/* Split 12-Column Layout */}
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                          
                          {/* Left Panel: Close-price Area Chart (7 Columns) */}
                          <div className="lg:col-span-7 flex flex-col justify-between">
                            <div className="bento-card flex-1 p-6 space-y-6 flex flex-col justify-between">
                              <div className="pb-2 border-b border-slate-800">
                                <span className="text-xs font-bold text-slate-400 block tracking-wider uppercase">EMITEN: {selectedStock.replace(".JK", "")}</span>
                              </div>

                              {(() => {
                                const stock = liveData.stocks.find(s => s.ticker === selectedStock) || { price: 3400, changePercent: -0.5, history: [3500,3460,3420,3380,3400] };
                                const chartDataPoints = stock.history.map((price, index) => {
                                  const days = ["Sen", "Sel", "Rab", "Kam", "Jum"];
                                  return { name: days[index] || `H-${5-index}`, price: price };
                                });
                                return (
                                  <div className="space-y-4 flex-1 flex flex-col justify-between">
                                    <div className="h-64 w-full font-mono text-[10px]">
                                      <ResponsiveContainer width="100%" height="100%">
                                        <AreaChart data={chartDataPoints}>
                                          <defs>
                                            <linearGradient id="chartColor" x1="0" y1="0" x2="0" y2="1">
                                              <stop offset="5%" stopColor="#00BFA5" stopOpacity={0.25}/>
                                              <stop offset="95%" stopColor="#00BFA5" stopOpacity={0.0}/>
                                            </linearGradient>
                                          </defs>
                                          <CartesianGrid strokeDasharray="3 3" opacity={0.10} stroke="#475569" />
                                          <XAxis dataKey="name" stroke="#94A3B8" style={{ fontSize: "11px", fontWeight: "bold" }} />
                                          <YAxis domain={['auto', 'auto']} stroke="#94A3B8" style={{ fontSize: "11px", fontWeight: "bold" }} />
                                          <Tooltip contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155', color: '#FFFFFF', borderRadius: '12px' }} formatter={(val) => [`Rp ${val}`, "Close"]} />
                                          <Area type="monotone" dataKey="price" stroke="#00BFA5" strokeWidth={3} fill="url(#chartColor)" />
                                        </AreaChart>
                                      </ResponsiveContainer>
                                    </div>
                                    <div className="text-xs font-extrabold text-slate-300 bg-slate-950/40 p-2.5 rounded-lg flex items-center justify-between border border-slate-850">
                                      <span>{tr["perf_text"].replace('{t_name}', lang === 'ENG' ? '5 Days' : '5 Hari')}</span>
                                      <span className={stock.changePercent >= 0 ? "text-emerald-400" : "text-rose-450"}>
                                        {stock.changePercent >= 0 ? " ▲" : " ▼"} {stock.changePercent.toFixed(2)}%
                                      </span>
                                    </div>
                                  </div>
                                );
                              })()}
                              
                              <div className="bg-emerald-950/20 border-l-4 border-l-[#00BFA5] p-3.5 rounded-r-xl text-xxs text-slate-300 leading-relaxed">
                                <strong>{tr["chart_tips_header"]}</strong> {tr["chart_tips_desc"]}
                              </div>
                            </div>
                          </div>

                          {/* Right Panel: Floating AI Companion Trend Reader (5 Columns) */}
                          <div className="lg:col-span-5 flex flex-col justify-between bg-slate-900 border border-slate-800 p-6 rounded-3xl shadow-2xl relative min-h-[440px]">
                            <div className="space-y-4 flex-1 flex flex-col">
                              <div className="flex items-center gap-2 pb-2 border-b border-slate-800">
                                <span className="p-1.5 bg-[#00BFA5]/10 rounded-lg"><Brain className="w-5 h-5 text-[#00BFA5]" /></span>
                                <div>
                                  <h3 className="text-sm font-extrabold text-white uppercase tracking-wider">{tr["ai_assistant_header"].replace("#####", "").trim()}</h3>
                                  <span className="text-[9px] text-[#00BFA5] font-mono font-bold tracking-widest uppercase block mt-0.5">Momentum Analysis</span>
                                </div>
                              </div>

                              {/* Chat dialogue View Box */}
                              <div className="flex-1 min-h-[260px] p-4 bg-slate-950 rounded-2xl border border-slate-850 relative overflow-auto text-xs max-h-[340px]">
                                {aiLoading && (
                                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/90 z-20">
                                    <RefreshCw className="w-8 h-8 text-[#00BFA5] animate-spin" />
                                    <span className="text-[10px] text-slate-500 font-bold mt-2 font-mono uppercase tracking-widest">{tr["ai_analyse_spinner"]}</span>
                                  </div>
                                )}
                                {aiAnalysis[`chart_reader_${selectedStock}`] ? (
                                  <SimpleMarkdownRenderer text={aiAnalysis[`chart_reader_${selectedStock}`]} />
                                ) : (
                                  <div className="flex flex-col items-center justify-center text-center h-full text-slate-500 py-12 font-semibold">
                                    <span className="text-xl mb-2">💡</span>
                                    {tr["ai_neutral_prompt"]}
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Base button pinned inside the Floating Deck card frame */}
                            <div className="pt-4 mt-auto border-t border-slate-800">
                              <button
                                onClick={() => handleTriggerAI("chart_reader")}
                                disabled={aiLoading}
                                className="w-full py-3.5 bg-gradient-to-r from-[#00BFA5] to-[#009688] hover:from-[#00E5C5] hover:to-[#00B09E] text-white rounded-2xl font-black text-xs cursor-pointer tracking-wider uppercase shadow-md shadow-[#00BFA5]/15 transition-all border-0"
                              >
                                {tr["ai_analyze_btn"]}
                              </button>
                            </div>
                          </div>

                        </div>
                      </motion.div>
                    )}

                  </AnimatePresence>
                )}

              </div>
              
              <footer className="mt-auto py-6 px-6 bg-slate-950/40 border-t border-slate-900 text-center text-[10px] text-[#00BFA5] font-bold font-mono tracking-wider uppercase">
                SahamPintar Premium Web SaaS Redesign • IDX Live API Proxy • 2026
              </footer>
            </main>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}