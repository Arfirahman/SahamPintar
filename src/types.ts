export interface StockData {
  ticker: string;
  companyName: string;
  sector: string;
  price: number;
  prevClose: number;
  change: number;
  changePercent: number;
  history: number[];
  live: boolean;
}

export interface SectorData {
  name: string;
  performance: number;
}

export interface MarketSectors {
  strongest: SectorData;
  weakest: SectorData;
  all: SectorData[];
}

export interface ApiResponse {
  stocks: StockData[];
  sectors: MarketSectors;
  timestamp: string;
}

export interface BidOfferItem {
  price: number;
  volume: number;
}

export interface FundamentalData {
  ticker: string;
  name: string;
  pe: number;
  pbv: number;
  roe: number;
  dividend: number;
}
