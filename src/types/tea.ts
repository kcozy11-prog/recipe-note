export interface BrewingPreset {
  id: string;
  name: string;
  leafGrams: string;
  waterMl: string;
  tempC: string;
  rinseSeconds: number;
  steepSeconds: number[];
  note?: string;
}

export interface TastingLog {
  id: string;
  date: string;
  vessel: string;
  brewingSummary: string;
  rating: number;
  flavorTags: string[];
  memo: string;
  photoId?: string;
  createdAt: string;
}

export type RepurchaseIntent = '' | 'yes' | 'maybe' | 'no';

export interface TeaNote {
  id: string;
  name: string;
  teaType: string;
  origin: string;
  harvest: string;
  vendor: string;
  weight: string;
  isFavorite: boolean;
  repurchase: RepurchaseIntent;
  photoId?: string;
  presets: BrewingPreset[];
  notes: string;
  tastingLogs: TastingLog[];
  createdAt: string;
  updatedAt: string;
}

export type TeaNoteInput = Omit<TeaNote, 'id' | 'tastingLogs' | 'createdAt' | 'updatedAt'>;

export const TEA_TYPES = [
  '청차(우롱)',
  '녹차',
  '백차',
  '홍차',
  '보이차',
  '흑차',
  '황차',
  '허브/대용차',
  '기타',
] as const;

export const FLAVOR_TAG_SUGGESTIONS = [
  '꽃향',
  '과일향',
  '꿀향',
  '단맛',
  '회감',
  '부드러움',
  '고소함',
  '우디/견과',
  '상쾌함',
  '바디감',
  '로스팅향',
  '떫음',
] as const;

export const REPURCHASE_LABELS: Record<Exclude<RepurchaseIntent, ''>, string> = {
  yes: '재구매 의사 있음',
  maybe: '보류',
  no: '재구매 안 함',
};
