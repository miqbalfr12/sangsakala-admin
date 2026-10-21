export type SortField = "regNum" | "uniqueId" | "name" | "kontingen" | "category" | "gbt" | "status" | "absen";
export type SortDirection = "asc" | "desc";

export interface BuktiModalState {
  isOpen: boolean;
  participant: any | null;
  currentUrl: string;
}

export interface PhotoModalState {
  isOpen: boolean;
  title: string;
  subtitle: string;
  url: string;
}
