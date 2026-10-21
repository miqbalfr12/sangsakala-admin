export type DocType = "scoring" | "certificate" | "etiket";
export type SelectedTahap = "kualifikasi" | "eliminasi" | "aduan";
export type AttendanceFilter = "hadir" | "all";
export type PhotoFilter = "has_photo" | "all";
export type SelectedAduanRound = "all" | "r32" | "r16" | "r8" | "r4" | "final";

export interface SlotItem {
  id?: string;
  pCatId?: string;
  uniqueId?: string;
  name?: string;
  kontingen?: string;
  kategoriName?: string;
  categoryName?: string;
  categorySlug?: string;
  gelombang?: number | string;
  bantalan?: number | string;
  urutanBantalan?: string;
  targetFace?: string;
  target?: string;
  label?: string;
  hadir?: boolean;
  fotoUrl?: string;
  juaraLabel?: string;
  certificateNumber?: string;
  isOfficial?: boolean;
  clubLogoUrl?: string;
}

export interface AduanMatch {
  id?: string;
  matchId?: string;
  roundKey?: string;
  round?: string;
  matchNumber?: number;
  gelombang?: number | string;
  bantalan?: number | string;
  targetFace?: string;
  feederA?: string;
  feederB?: string;
  participantA?: SlotItem;
  participantB?: SlotItem;
}
