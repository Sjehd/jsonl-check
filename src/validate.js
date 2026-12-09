export function validateJsonl(input, options = {}) {
  if (typeof input !== "string") throw new TypeError("Input must be a string.");

  const allowBlankLines = options.allowBlankLines ?? false;
  const requireObject = options.requireObject ?? false;
  const maxLineLength = options.maxLineLength ?? 1024 * 1024;

  if (!Number.isInteger(maxLineLength) || maxLineLength < 1) {
    throw new RangeError("maxLineLength must be a positive integer.");
  }

  const normalized = input.replace(/^\uFEFF/, "");
  const lines = normalized === "" ? [] : normalized.split(/\r?\n/);
  if (lines.length > 1 && lines[lines.length - 1] === "") lines.pop();

  const errors = [];
  let validLines = 0;
  let blankLines = 0;

  for (let index = 0; index < lines.length; index += 1) {
    const lineNumber = index + 1;
    const line = lines[index];

    if (line.trim() === "") {
      blankLines += 1;
      if (!allowBlankLines) {
        errors.push({ line: lineNumber, code: "BLANK_LINE", message: "Blank lines are not valid JSON Lines records." });
      }
      continue;
    }

    if (line.length > maxLineLength) {
      errors.push({ line: lineNumber, code: "LINE_TOO_LONG", message: "Line exceeds the configured maximum length of " + maxLineLength + " characters." });
      continue;
    }

    let value;
    try {
      value = JSON.parse(line);
    } catch (error) {
      errors.push({ line: lineNumber, code: "INVALID_JSON", message: error.message });
      continue;
    }

    if (requireObject && (value === null || typeof value !== "object" || Array.isArray(value))) {
      errors.push({ line: lineNumber, code: "JSON_OBJECT_REQUIRED", message: "This record is valid JSON but is not a JSON object." });
      continue;
    }

    validLines += 1;
  }

  return {
    totalLines: lines.length,
    validLines,
    blankLines,
    errors,
    ok: errors.length === 0,
  };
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
