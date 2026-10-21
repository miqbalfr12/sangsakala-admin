export type TabType = "sebaran" | "pelajar" | "dewasa" | "official" | "lunas_no_proof" | "freepass";
export type PelajarFilter = "ALL" | "NO_NISN_NO_WILAYAH" | "NO_NISN_HAS_WILAYAH" | "HAS_NISN_NO_WILAYAH";
export type FreePassView = "LIST" | "LOGS";

export interface SummaryData {
  totalPeserta: number;
  totalProvinsi: number;
  totalPelajar: number;
  totalPelajarIncomplete: number;
  pelajarNoNisnNoWilayahCount: number;
  pelajarNoNisnHasWilayahCount: number;
  pelajarHasNisnNoWilayahCount: number;
  totalDewasa: number;
  dewasaIncompleteCount: number;
  totalOfficial: number;
  officialNoPhotoCount: number;
  totalFreePass?: number;
  totalLunasNoProof?: number;
}

export interface ProvinceItem {
  province: string;
  count: number;
  percentage: number | string;
  rawVariants?: string[];
}

export interface PelajarIncompleteItem {
  uniqueId: string;
  orderId: string;
  name: string;
  gender: string;
  kategori: string;
  asalSekolah: string;
  kontingen: string;
  nisn: string;
  provinsi: string;
  kabupatenKota: string;
  missing: string;
  koordinatorName: string;
  contactWa: string;
  paymentStatus: string;
}

export interface DewasaIncompleteItem {
  uniqueId: string;
  orderId: string;
  name: string;
  gender: string;
  kategori: string;
  kontingen: string;
  provinsi: string;
  kabupatenKota: string;
  missing: string;
  koordinatorName: string;
  contactWa: string;
  paymentStatus: string;
}

export interface OfficialNoPhotoItem {
  uniqueId: string;
  orderId: string;
  name: string;
  kategori: string;
  kontingen: string;
  koordinatorName: string;
  contactWa: string;
  paymentStatus: string;
}

export interface LunasNoProofItem {
  uniqueId: string;
  orderId: string;
  name: string;
  kategori: string;
  kontingen: string;
  provinsi?: string;
  kabupatenKota?: string;
  koordinatorName: string;
  contactWa: string;
  paymentStatus: string;
}

export interface FreePassItem {
  uniqueId: string;
  orderId: string;
  name: string;
  categoryName: string;
  kontingen: string;
  koordinatorName: string;
  isFreePass: boolean;
  paymentStatus: string;
  grantedAt?: string;
  grantedBy?: string;
}

export interface FreePassLogItem {
  id: string;
  userName: string;
  participantName: string;
  uniqueId: string;
  orderId: string;
  categoryName: string;
  action: string;
  ipAddress?: string;
  createdAt: string;
}

export interface RecapData {
  summary?: SummaryData;
  provinces?: ProvinceItem[];
  pelajarIncomplete?: PelajarIncompleteItem[];
  dewasaIncomplete?: DewasaIncompleteItem[];
  officialNoPhoto?: OfficialNoPhotoItem[];
  lunasNoProof?: LunasNoProofItem[];
  freePassList?: FreePassItem[];
  freePassLogs?: FreePassLogItem[];
}
