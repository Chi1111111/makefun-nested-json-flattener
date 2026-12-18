// Fastest Nested JSON Flattener to Dotted CSV — stdin JSON array in, RFC4180 CSV out.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

function isPlainObject(v) {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}

function flattenInto(obj, prefix, out) {
  for (const key of Object.keys(obj)) {
    const name = prefix ? prefix + "." + key : key;
    const value = obj[key];
    if (isPlainObject(value) && Object.keys(value).length > 0) flattenInto(value, name, out);
    else if (isPlainObject(value)) out.set(name, "");
    else out.set(name, value);
  }
}

function cellText(value) {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) return JSON.stringify(value);
  return String(value);
}

function csvCell(text) {
  return /[",\n\r]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}

function convert(raw) {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  const data = JSON.parse(trimmed);
  const rows = Array.isArray(data) ? data : [data];
  if (rows.length === 0) return "";
  const flatRows = [];
  const columns = new Set();
  for (const row of rows) {
    const flat = new Map();
    if (isPlainObject(row)) flattenInto(row, "", flat);
    else flat.set("value", row);
    for (const key of flat.keys()) columns.add(key);
    flatRows.push(flat);
  }
  const header = [...columns].sort();
  const lines = [header.map(csvCell).join(",")];
  for (const flat of flatRows) {
    lines.push(header.map((col) => csvCell(cellText(flat.get(col)))).join(","));
  }
  return lines.join("\n") + "\n";
}

// File mode: /input/<id>.in -> /output/<id>.out when that directory exists.
if (existsSync("/input")) {
  const inputs = readdirSync("/input").filter((f) => f.endsWith(".in"));
  if (inputs.length > 0) {
    mkdirSync("/output", { recursive: true });
    for (const file of inputs) {
      const raw = readFileSync(join("/input", file), "utf8");
      writeFileSync(join("/output", file.replace(/\.in$/, ".out")), convert(raw));
    }
  }
}

const stdin = readFileSync(0, "utf8");
if (stdin.trim()) process.stdout.write(convert(stdin));
