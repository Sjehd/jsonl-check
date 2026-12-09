import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { formatReport, validateJsonl, validateJsonlFile } from "../src/validate.js";

test("accepts multiple JSON values and a final newline", () => {
  const report = validateJsonl('{"a":1}\n[1,2]\n"hello"\n');
  assert.equal(report.ok, true);
  assert.equal(report.totalLines, 3);
  assert.equal(report.validLines, 3);
  assert.equal(report.errors.length, 0);
});

test("treats an empty file as zero records", () => {
  const report = validateJsonl("");
  assert.equal(report.totalLines, 0);
  assert.equal(report.blankLines, 0);
  assert.equal(report.ok, true);
});

test("reports malformed JSON with its line number without echoing input", () => {
  const secret = "token-super-secret-123";
  const report = validateJsonl('{"ok":true}\n{"token":"' + secret + '" broken}\n42');
  assert.equal(report.ok, false);
  assert.equal(report.errors[0].line, 2);
  assert.equal(report.errors[0].code, "INVALID_JSON");
  assert.equal(report.errors[0].message, "Record is not valid JSON.");
  assert.doesNotMatch(JSON.stringify(report), /token-super-secret-123/);
  assert.doesNotMatch(formatReport(report), /token-super-secret-123/);
});

test("rejects blank lines by default and can allow them", () => {
  const input = '{"a":1}\n\n{"b":2}\n';
  const strict = validateJsonl(input);
  const relaxed = validateJsonl(input, { allowBlankLines: true });
  assert.equal(strict.errors[0].code, "BLANK_LINE");
  assert.equal(relaxed.ok, true);
  assert.equal(relaxed.blankLines, 1);
});

test("supports CRLF and a UTF-8 BOM", () => {
  const report = validateJsonl('\uFEFF{"a":1}\r\n{"b":2}\r\n');
  assert.equal(report.ok, true);
  assert.equal(report.totalLines, 2);
});

test("can require every record to be a JSON object", () => {
  const report = validateJsonl('{"a":1}\n[1,2]\nnull\n', { requireObject: true });
  assert.equal(report.validLines, 1);
  assert.equal(report.errors.length, 2);
  assert.ok(report.errors.every((item) => item.code === "JSON_OBJECT_REQUIRED"));
});

test("enforces the configured maximum line length", () => {
  const report = validateJsonl('{"long":"value"}', { maxLineLength: 5 });
  assert.equal(report.errors[0].code, "LINE_TOO_LONG");
});

test("rejects invalid options and non-string input", () => {
  assert.throws(() => validateJsonl(null), /Input must be a string/);
  assert.throws(() => validateJsonl("{}", { maxLineLength: 0 }), /positive integer/);
});

test("formats line-numbered errors", () => {
  const output = formatReport(validateJsonl('{"ok":1}\nnope'));
  assert.match(output, /Line 2 \[INVALID_JSON\]/);
  assert.match(output, /Summary:/);
});

test("validates a file incrementally and preserves line numbers", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "jsonl-check-"));
  const file = path.join(dir, "sample.jsonl");
  try {
    await fs.writeFile(file, '\uFEFF{"ok":true}\r\nnot-json\r\n{"done":true}\r\n');
    const report = await validateJsonlFile(file);
    assert.equal(report.totalLines, 3);
    assert.equal(report.validLines, 2);
    assert.equal(report.errors[0].line, 2);
    assert.equal(report.errors[0].message, "Record is not valid JSON.");
    assert.equal(report.ok, false);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test("streaming validator treats empty files as zero records", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "jsonl-check-empty-"));
  const file = path.join(dir, "empty.jsonl");
  try {
    await fs.writeFile(file, "");
    const report = await validateJsonlFile(file);
    assert.equal(report.totalLines, 0);
    assert.equal(report.ok, true);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test("streaming validator rejects missing files", async () => {
  await assert.rejects(() => validateJsonlFile(path.join(os.tmpdir(), "missing-jsonl-check-file")), /ENOENT/);
});
