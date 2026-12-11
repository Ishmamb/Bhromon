export type Language = 'en' | 'bn';

export interface Division {
  id: string;
  name: string;
  nameBn: string;
}

export interface District {
  id: string;
  name: string;
  nameBn: string;
  divisionId: string;
  lat: number;
  lng: number;
  mainAttraction: string;
  mainAttractionBn: string;
  about: string;
  aboutBn: string;
  bestTime: string;
  howToReach: string;
  transportCost: string;
  accommodation: string;
  emergency: string;
  nearbyDistricts: string[];
  imageUrl: string;
  destinationCount?: number;
}

export interface Destination {
  id: string;
  name: string;
  nameBn: string;
  districtId: string;
  districtName?: string;
  districtNameBn?: string;
  divisionId?: string;
  category: string;
  description: string;
  descriptionBn: string;
  lat: number;
  lng: number;
  imageUrl: string;
  bestTime: string;
  estimatedCostBdt: number;
  entryFeeBdt: number;
  nearbyHotels: string;
  nearbyRestaurants: string;
  transportInfo: string;
  safetyNotes: string;
  openingHours: string;
  isPopular: boolean;
  isHiddenGem: boolean;
  published: boolean;
}

export interface FoodProduct {
  id: string;
  name: string;
  nameBn: string;
  type: 'Famous Food' | 'Sweets' | 'Fruits' | 'Handicrafts' | 'Traditional Products' | 'Clothing';
  districtId: string;
  districtName?: string;
  districtNameBn?: string;
  description: string;
  imageUrl: string;
  recognition?: string | null;
  catalogId?: string | null;
}

export interface Train {
  id: string;
  name: string;
  nameBn: string;
  trainNumber: string;
  fromStation: string;
  toStation: string;
  departureTime: string;
  arrivalTime: string;
  durationMins: number;
  weeklyOff: string;
  seatClasses: string;
  fareBdt: number;
}

export interface QuizQuestion {
  id: string;
  mode: 'general' | 'guess_place' | 'guess_district' | 'map_puzzle';
  question: string;
  questionBn: string;
  options: string[];
  correctAnswer: string;
  districtName?: string;
  lat?: number;
  lng?: number;
  imageUrl?: string;
  explanation: string;
}

export interface Article {
  id: string;
  title: string;
  titleBn: string;
  author: string;
  category: string;
  readingTime: number;
  coverImage: string;
  excerpt: string;
  content: string;
  published: boolean;
  createdAt: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'USER' | 'ADMIN';
  preferredLang: string;
  savedDestinationIds: string[];
  savedFoodIds: string[];
  visitedDistrictIds: string[];
  passportStamps: Array<{ stampName: string; district: string; stampedAt: string }>;
}

export interface Trip {
  id: string;
  userId: string;
  title: string;
  startLocation: string;
  days: number;
  people: number;
  budgetBdt: number;
  travelStyle: string;
  transportMode: string;
  totalEstimatedBdt: number;
  destinationIds: string[];
  createdAt: string;
}
