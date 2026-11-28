import { readFileSync } from "node:fs";
import { parse } from "csv-parse/sync";

// Reads a CSV with a UTF-8 byte order mark and typed numeric columns.
export function readTable<T extends object>(path: string): T[] {
  const raw = readFileSync(path, "utf8");
  const rows = parse(raw, { columns: true, bom: true, skip_empty_lines: true, cast: false }) as Record<string, string>[];
  return rows.map((row) => {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(row)) {
      if (v === "") out[k] = null;
      else if (v === "TRUE") out[k] = true;
      else if (v === "FALSE") out[k] = false;
      else if (v !== "" && !Number.isNaN(Number(v)) && /^-?\d+(\.\d+)?$/.test(v)) out[k] = Number(v);
      else out[k] = v;
    }
    return out as T;
  });
}
