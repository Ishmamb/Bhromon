import type { Train } from '../types';

export type TransportMode = 'Train' | 'Bus' | 'Plane' | 'Car' | 'Mixed';
export type TicketMode = 'Train' | 'Bus' | 'Plane';

export const fareProviders: Record<TicketMode, { name: string; url: string }> = {
  Train: { name: 'Bangladesh Railway', url: 'https://eticket.railway.gov.bd/' },
  Bus: { name: 'Shohoz bus tickets', url: 'https://www.shohoz.com/bus-tickets' },
  Plane: { name: 'Shohoz air tickets', url: 'https://www.shohoz.com/air-tickets' },
};

export function isTicketMode(mode: TransportMode): mode is TicketMode {
  return mode === 'Train' || mode === 'Bus' || mode === 'Plane';
}

export interface FareQuote {
  id: string;
  mode: TicketMode;
  from: string;
  to: string;
  operator: string;
  classLabel: string;
  fareBdt: number;
  status: 'snapshot' | 'catalogue';
  sourceUrl: string;
  checkedOn?: string;
  travelDate?: string;
  durationMins?: number;
}

export type TrainFareRecord = Pick<Train, 'id' | 'name' | 'trainNumber' | 'fromStation' | 'toStation' | 'fareBdt' | 'durationMins'>;

const checkedOn = '2026-12-12';
const travelDate = '2026-12-15';

function busQuote(id: string, from: string, to: string, operator: string, classLabel: string, fareBdt: number, durationMins: number): FareQuote {
  const params = new URLSearchParams({ fromcity: from, tocity: to, doj: '15-Dec-2026', dor: '' });
  return { id, mode: 'Bus', from, to, operator, classLabel, fareBdt, durationMins,
    status: 'snapshot', checkedOn, travelDate,
    sourceUrl: `https://www.shohoz.com/bus-tickets/booking/bus/search?${params}` };
}

function flightQuote(id: string, from: string, to: string, operator: string, fareBdt: number, durationMins?: number): FareQuote {
  const airport = (district: string) => district === 'Dhaka' ? 'DAC' : 'CXB';
  return { id, mode: 'Plane', from, to, operator, classLabel: 'Economy', fareBdt, durationMins,
    status: 'snapshot', checkedOn, travelDate,
    sourceUrl: `https://www.shohoz.com/air-tickets/flight?way=One-Way&pax=1_0_0&trip=${airport(from)},${airport(to)},${travelDate}` };
}

// Public one-way listings observed on the check date, not a live inventory or permanent tariff.
const publishedFares: FareQuote[] = [
  busQuote('bus-dac-zyl-ena', 'Dhaka', 'Sylhet', 'Ena Transport', 'Non-AC', 760, 360),
  busQuote('bus-dac-zyl-bilash', 'Dhaka', 'Sylhet', 'Bilash', 'Premium Economy AC', 900, 370),
  busQuote('bus-zyl-dac-ena', 'Sylhet', 'Dhaka', 'Ena Transport', 'Non-AC', 760, 360),
  busQuote('bus-zyl-dac-bilash', 'Sylhet', 'Dhaka', 'Bilash', 'Premium Economy AC', 900, 285),
  busQuote('bus-dac-cxb-hanif', 'Dhaka', "Cox's Bazar", 'Hanif', 'Non-AC', 1200, 451),
  busQuote('bus-dac-cxb-qatar', 'Dhaka', "Cox's Bazar", 'Qatar Paribahan', 'Economy AC', 1500, 570),
  busQuote('bus-cxb-dac-hanif', "Cox's Bazar", 'Dhaka', 'Hanif', 'Non-AC', 1200, 540),
  busQuote('bus-cxb-dac-hanif-ac', "Cox's Bazar", 'Dhaka', 'Hanif', 'Volvo AC', 2100, 600),
  flightQuote('flight-dac-cxb-bs141', 'Dhaka', "Cox's Bazar", 'US-Bangla BS141', 6949, 65),
  flightQuote('flight-dac-cxb-2a441', 'Dhaka', "Cox's Bazar", 'Air Astra 2A441', 8049),
  flightQuote('flight-cxb-dac-vq922', "Cox's Bazar", 'Dhaka', 'Novoair VQ922', 4687, 65),
  flightQuote('flight-cxb-dac-2a442', "Cox's Bazar", 'Dhaka', 'Air Astra 2A442', 5349),
];

export function normalizeLocation(name: string): string {
  const normalized = name.toLowerCase().replace(/[’‘']/g, '').replace(/\s+/g, ' ').trim();
  return ({ chittagong: 'chattogram', comilla: 'cumilla', bogra: 'bogura', jessore: 'jashore' } as Record<string, string>)[normalized] || normalized;
}

export function lookupFareOptions(mode: TicketMode, from: string, to: string, trains: TrainFareRecord[] = []): FareQuote[] {
  const matches = (a: string, b: string) => normalizeLocation(a) === normalizeLocation(b);
  if (mode !== 'Train') {
    return publishedFares.filter((q) => q.mode === mode && matches(q.from, from) && matches(q.to, to))
      .sort((a, b) => a.fareBdt - b.fareBdt);
  }
  // The existing railway catalogue has demo/reference amounts, not independently verified ticket quotes.
  const valid = trains.filter((t) => Number.isFinite(t.fareBdt) && t.fareBdt > 0);
  return valid.filter((t) => matches(t.fromStation, from) && matches(t.toStation, to))
    .map((t): FareQuote => ({
      id: t.id, mode, from, to, operator: `${t.name} (${t.trainNumber})`,
      classLabel: 'Catalogue fare (class unspecified)', fareBdt: t.fareBdt, status: 'catalogue',
      sourceUrl: fareProviders.Train.url,
    })).sort((a, b) => a.fareBdt - b.fareBdt);
}

export interface TransportLeg {
  id: string;
  from: string;
  to: string;
  day: number;
  mode: TicketMode;
  options: FareQuote[];
  quote: FareQuote | null;
  manual: boolean;
  fareBdt: number | null;
}

export interface FarePreferences {
  trains?: TrainFareRecord[];
  fareSelections?: Record<string, string>;
  manualFares?: Record<string, string>;
}

export function makeFareLeg(mode: TicketMode, from: string, to: string, day: number, sequence: number, preferences: FarePreferences): TransportLeg {
  const id = JSON.stringify([mode, normalizeLocation(from), normalizeLocation(to), day, sequence]);
  const options = lookupFareOptions(mode, from, to, preferences.trains);
  const selectedId = preferences.fareSelections?.[id];
  // Train estimates are never silently counted as real ticket prices; the user may explicitly select one.
  const quote = options.find((q) => q.id === selectedId) ||
    (selectedId === 'manual' || mode === 'Train' ? null : options[0] ?? null);
  const input = preferences.manualFares?.[id]?.trim() ?? '';
  const amount = input === '' ? null : Number(input);
  const manual = amount !== null && Number.isFinite(amount) && amount > 0;
  return { id, mode, from, to, day, options, quote, manual,
    fareBdt: input !== '' ? (manual ? amount : null) : quote?.fareBdt ?? null };
}
