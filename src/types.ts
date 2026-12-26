export type PhoneCondition = 'Excellent' | 'Good' | 'Fair';
export type YesNo = 'Yes' | 'No';
export type PakistanCity = 'Islamabad' | 'Lahore' | 'Karachi' | 'Rawalpindi';
export type DealVerdict = 'Overpriced' | 'Good deal' | 'Fair';
export type TabId = 'estimate' | 'compare' | 'recommend' | 'market' | 'chat';

export interface Phone {
  brand: string;
  model: string;
  ram_gb: number;
  storage_gb: number;
  age_months: number;
  battery_health: number | null;
  condition: PhoneCondition;
  pta_approved: YesNo;
  has_box: YesNo;
  city: PakistanCity;
}

export type OptionsMap = Record<string, string[]>;

export interface PredictResponse {
  estimated_price: number;
  range: [number, number];
}

export interface CompareAskingResponse {
  estimated_price: number;
  difference_percent: number;
  verdict: DealVerdict;
}

export interface ForecastPoint {
  months_later: number;
  price: number;
  loss: number;
}

export interface ForecastResponse {
  forecast: ForecastPoint[];
}

export interface ValueFactorsResponse {
  current: number;
  gain: Record<string, number>;
}

export interface RecommendRequest {
  budget_pkr: number;
  min_ram_gb: number;
  min_storage_gb: number;
}

export interface RecommendOption {
  brand: string;
  model: string;
  ram_gb: number;
  storage_gb: number;
  typical_price: number;
  typical_age: number;
  listings: number;
}

export interface RecommendResponse {
  options: RecommendOption[];
}

export interface ComparePhonesResponse {
  first: {
    model: string;
    price: number;
  };
  second: {
    model: string;
    price: number;
  };
  difference: number;
}

export interface AnalyticsResponse {
  total_listings: number;
  by_brand: Record<string, number>;
  by_age_months: Record<string, number>;
  by_condition: Record<string, number>;
  by_city: Record<string, number>;
}

export interface ModelInfoResponse {
  best_model: string;
  test_mae: number;
  test_r2: number;
  rows: number;
  data: unknown;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  isError?: boolean;
}
