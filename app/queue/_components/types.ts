export interface QueueItem {
  id?: string;
  aduanMatchId?: string;
  matchNumber?: number;
  participantId?: string;
  participantName?: string;
  uniqueId?: string;
  "Nama Peserta"?: string;
  "ID Peserta"?: string;
  Runner?: string;
  runnerName?: string;
  "Data-Entry"?: string;
  dataEntryName?: string;
  Kategori?: string;
  kategoriNama?: string;
  kategoriSlug?: string;
  Tahapan?: string;
  tahapan?: string;
  targetRambahan?: number;
  TargetRambahan?: number;
  Arrow?: number;
  arrowCount?: number;
  scores?: string[];
  photoUrl?: string;
  "URL Foto"?: string;
  status?: string;
  Status?: string;
  createdAt?: string;
  Timestamp?: string;
}

export interface ScorecardModalState {
  pesertaName: string;
  uniqueId: string;
  displayId?: string;
  participantId?: string;
  categorySlug?: string;
  rambahanNomor: number;
  arrows: any[];
  total: number | string;
  photoUrl?: string;
  runnerName?: string;
  dataEntryName?: string;
  timestamp?: string;
  tahapan?: string;
  allRambahans?: any[];
  arrowCount?: number;
  numRambahans?: number;
  targetFaceType?: string;
}

export interface ViewerData {
  kualifikasi: any[];
  eliminasi: any[];
  aduan: any | null;
}

export interface SelectedMatch {
  id?: string;
  matchNumber?: number;
  roundTitle?: string;
  round?: string;
  status?: string;
  photoUrl?: string;
  runnerName?: string;
  dataEntryName?: string;
  participants?: Array<{
    id?: string;
    participantId?: string;
    name?: string;
    uniqueId?: string;
    kontingen?: string;
    label?: string;
    totalScore?: number | string;
    isWinner?: boolean;
    details?: Array<{ header: string; value: any }>;
  }>;
}
