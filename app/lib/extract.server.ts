import { UserFacingError } from "./deepseek.server";

export const MAX_FILE_BYTES = 5 * 1024 * 1024;

/** Extracts plain text from an uploaded resume (PDF, DOCX, TXT, MD). */
export async function extractResumeText(file: File): Promise<string> {
  if (file.size === 0) throw new UserFacingError("The uploaded file is empty.");
  if (file.size > MAX_FILE_BYTES) {
    throw new UserFacingError("The resume file is larger than 5 MB.");
  }

  const name = file.name.toLowerCase();
  const bytes = new Uint8Array(await file.arrayBuffer());
  let text: string;

  try {
    if (name.endsWith(".pdf") || file.type === "application/pdf") {
      const { getDocumentProxy, extractText } = await import("unpdf");
      const pdf = await getDocumentProxy(bytes);
      const out = await extractText(pdf, { mergePages: true });
      text = out.text;
    } else if (name.endsWith(".docx")) {
      const mod = (await import("mammoth")) as unknown as {
        default?: MammothLike;
      } & MammothLike;
      const mammoth = mod.default ?? mod;
      const out = await mammoth.extractRawText({ buffer: Buffer.from(bytes) });
      text = out.value;
    } else if (name.endsWith(".txt") || name.endsWith(".md")) {
      text = new TextDecoder().decode(bytes);
    } else if (name.endsWith(".doc")) {
      throw new UserFacingError(
        "Legacy .doc files are not supported. Save the resume as PDF or DOCX and upload again.",
      );
    } else {
      throw new UserFacingError("Unsupported file type. Upload a PDF, DOCX or TXT file.");
    }
  } catch (err) {
    if (err instanceof UserFacingError) throw err;
    console.error("[extract] failed:", err);
    throw new UserFacingError(
      "Could not read this file. It may be corrupted or password-protected.",
    );
  }

  return cleanText(text);
}

interface MammothLike {
  extractRawText(input: { buffer: Buffer }): Promise<{ value: string }>;
}

export function cleanText(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    .replace(/\u0000/g, "")
    .replace(/[ \t\f\v ]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}
