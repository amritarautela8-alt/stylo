export interface WardrobeItem {
  id: string;
  name: string;
  category: 'top' | 'bottom' | 'dress' | 'outerwear' | 'shoes' | 'accessory';
  imageData: string;
  colors: string[];
  uploadedAt: string;
  lastWorn?: string;
  forSale?: boolean;
  forDonation?: boolean;
}

export interface OutfitCombination {
  id: string;
  items: WardrobeItem[];
  occasion: string;
  weatherSuitability: string;
  aiSuggestion: string;
  createdAt: string;
}

export interface WeatherData {
  temp: number;
  feelsLike: number;
  description: string;
  humidity: number;
  windSpeed: number;
  icon: string;
}
