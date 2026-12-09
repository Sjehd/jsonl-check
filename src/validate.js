import fs from "node:fs";
import readline from "node:readline";

function optionsFor(options) {
  const normalized = {
    allowBlankLines: options.allowBlankLines ?? false,
    requireObject: options.requireObject ?? false,
    maxLineLength: options.maxLineLength ?? 1024 * 1024,
  };
  if (!Number.isInteger(normalized.maxLineLength) || normalized.maxLineLength < 1) {
    throw new RangeError("maxLineLength must be a positive integer.");
  }
  return normalized;
}

function inspectLine(line, lineNumber, options) {
  if (line.trim() === "") {
    return options.allowBlankLines ? { blank: true } : {
      error: { line: lineNumber, code: "BLANK_LINE", message: "Blank lines are not valid JSON Lines records." },
      blank: true,
    };
  }
  if (line.length > options.maxLineLength) {
    return { error: { line: lineNumber, code: "LINE_TOO_LONG", message: "Line exceeds the configured maximum length of " + options.maxLineLength + " characters." } };
  }
  let value;
  try {
    value = JSON.parse(line);
  } catch {
    // Parser messages can include excerpts of the invalid input. Never echo record contents.
    return { error: { line: lineNumber, code: "INVALID_JSON", message: "Record is not valid JSON." } };
  }
  if (options.requireObject && (value === null || typeof value !== "object" || Array.isArray(value))) {
    return { error: { line: lineNumber, code: "JSON_OBJECT_REQUIRED", message: "This record is valid JSON but is not a JSON object." } };
  }
  return { valid: true };
}

function createAccumulator() {
  return { totalLines: 0, validLines: 0, blankLines: 0, errors: [] };
}

function addLine(report, line, lineNumber, options) {
  report.totalLines += 1;
  const result = inspectLine(line, lineNumber, options);
  if (result.blank) report.blankLines += 1;
  if (result.error) report.errors.push(result.error);
  if (result.valid) report.validLines += 1;
}

export function validateJsonl(input, options = {}) {
  if (typeof input !== "string") throw new TypeError("Input must be a string.");
  const normalizedOptions = optionsFor(options);
  const normalized = input.replace(/^\uFEFF/, "");
  const lines = normalized === "" ? [] : normalized.split(/\r?\n/);
  if (lines.length > 1 && lines[lines.length - 1] === "") lines.pop();

  const report = createAccumulator();
  for (let index = 0; index < lines.length; index += 1) {
    addLine(report, lines[index], index + 1, normalizedOptions);
  }
  return { ...report, ok: report.errors.length === 0 };
}

export async function validateJsonlFile(filePath, options = {}) {
  const normalizedOptions = optionsFor(options);
  const input = fs.createReadStream(filePath, { encoding: "utf8" });
  const reader = readline.createInterface({ input, crlfDelay: Infinity });
  const report = createAccumulator();
  let lineNumber = 0;

  try {
    for await (let line of reader) {
      lineNumber += 1;
      if (lineNumber === 1) line = line.replace(/^\uFEFF/, "");
      addLine(report, line, lineNumber, normalizedOptions);
    }
  } catch (error) {
    input.destroy();
    throw error;
  } finally {
    reader.close();
  }
  return { ...report, ok: report.errors.length === 0 };
}

export function formatReport(report) {
  const lines = ["JSON Lines Validation", ""];
  if (report.ok) {
    lines.push("All records are valid.");
  } else {
    for (const error of report.errors) {
      lines.push("Line " + error.line + " [" + error.code + "]: " + error.message);
    }
  }
  lines.push(
    "",
    "Summary: " + report.validLines + " valid record(s), " + report.errors.length + " error(s), " + report.blankLines + " blank line(s), " + report.totalLines + " total line(s).",
  );
  return lines.join("\n");
}
