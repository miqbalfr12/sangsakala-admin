import { TargetFaceType } from "@/lib/targetFace";

export interface ValidationModalState {
  participant: any;
  stage: "KUALIFIKASI" | "ELIMINASI";
  activeRNum: number;
  arrowCount: number;
  numRambahans: number;
  allRambahans: any[];
  photoUrl?: string;
}

export interface AduanModalState {
  row: any;
  roundKey: string;
  detail: any;
  activeAthlete: "A" | "B";
  activeRNum: number;
  arrowCount: number;
  numRambahans: number;
  athleteA: {
    id: string;
    name: string;
    uniqueId: string;
    gbt: string;
    kontingen: string;
    allRambahans: any[];
    photoUrl?: string;
  };
  athleteB?: {
    id: string;
    name: string;
    uniqueId: string;
    gbt: string;
    kontingen: string;
    allRambahans: any[];
    photoUrl?: string;
  } | null;
}

export function getPhotoUrl(path?: string): string {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://") || path.startsWith("data:")) return path;
  const defaultBase =
    typeof window !== "undefined" && window.location.hostname.includes("sangsakala.com")
      ? "https://api.sangsakala.com"
      : "http://localhost:4000";
  const apiBase = process.env.NEXT_PUBLIC_API_URL || defaultBase;
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${apiBase}${cleanPath}`;
}

export function getColumnLetter(colIndex: number): string {
  let letter = "";
  colIndex++; // 1-indexed
  while (colIndex > 0) {
    const rem = (colIndex - 1) % 26;
    letter = String.fromCharCode(65 + rem) + letter;
    colIndex = Math.floor((colIndex - 1) / 26);
  }
  return letter;
}
