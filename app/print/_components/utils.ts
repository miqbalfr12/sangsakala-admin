// Enkripsi Sandi Geser Caesar Cipher (+3) Salt SS26 persis GenerateScoringSheet.js
const SECRET_KEY = "SS26";

export function encryptQRText(text: string): string {
  const salted = SECRET_KEY + "*" + text;
  let encrypted = "";
  for (let i = 0; i < salted.length; i++) {
    const charCode = salted.charCodeAt(i);
    if (charCode >= 65 && charCode <= 90) {
      // A-Z
      encrypted += String.fromCharCode(((charCode - 65 + 3) % 26) + 65);
    } else if (charCode >= 97 && charCode <= 122) {
      // a-z
      encrypted += String.fromCharCode(((charCode - 97 + 3) % 26) + 97);
    } else {
      encrypted += salted.charAt(i);
    }
  }
  return encrypted;
}
