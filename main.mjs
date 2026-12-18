// Nested JSON -> dotted-column CSV (Node, standard library only).
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const isPlain = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

function flatten(obj, prefix, out) {
  for (const [key, value] of Object.entries(obj)) {
    const name = prefix ? `${prefix}.${key}` : key;
    if (isPlain(value) && Object.keys(value).length) flatten(value, name, out);
    else if (isPlain(value)) out.set(name, "");
    else out.set(name, value);
  }
}

const text = (v) =>
  v === null || v === undefined ? "" : Array.isArray(v) ? JSON.stringify(v) : String(v);
const quote = (s) => (/[",\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s);

function toCsv(raw) {
  if (!raw.trim()) return "";
  const parsed = JSON.parse(raw);
  const rows = Array.isArray(parsed) ? parsed : [parsed];
  if (rows.length === 0) return "";
  const flatRows = rows.map((row) => {
    const flat = new Map();
    if (isPlain(row)) flatten(row, "", flat);
    else flat.set("value", row);
    return flat;
  });
  const header = [...new Set(flatRows.flatMap((r) => [...r.keys()]))].sort();
  const lines = [header.map(quote).join(",")];
  for (const flat of flatRows) {
    lines.push(header.map((col) => quote(text(flat.get(col)))).join(","));
  }
  return lines.join("\n") + "\n";
}

if (existsSync("/input")) {
  const files = readdirSync("/input").filter((f) => f.endsWith(".in"));
  if (files.length) {
    mkdirSync("/output", { recursive: true });
    for (const f of files) {
      writeFileSync(join("/output", f.slice(0, -3) + ".out"), toCsv(readFileSync(join("/input", f), "utf8")));
    }
  }
}

const stdin = readFileSync(0, "utf8");
if (stdin.trim()) process.stdout.write(toCsv(stdin));
