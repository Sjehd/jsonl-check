#!/usr/bin/env node
import { validateJsonlFile, formatReport } from "./validate.js";

function usage() {
  console.log("JSON Lines Validation\n\nUsage:\n  jsonl-check <file> [--json] [--allow-blank-lines] [--require-object]\n\nOptions:\n  --json                 Print machine-readable JSON.\n  --allow-blank-lines    Ignore blank lines instead of reporting them.\n  --require-object       Require each JSON value to be an object.\n  --max-line-length=<n>  Set maximum line length (default 1048576).\n  --help                 Show this help message.\n\nFiles are processed as a stream, so the full file is not loaded into memory.\n");
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes("--help") || args.includes("-h")) return usage();

  const file = args.find((arg) => !arg.startsWith("--"));
  if (!file) {
    usage();
    process.exitCode = 2;
    return;
  }

  const maxArg = args.find((arg) => arg.startsWith("--max-line-length="));
  const maxLineLength = maxArg ? Number(maxArg.slice("--max-line-length=".length)) : 1024 * 1024;

  try {
    const report = await validateJsonlFile(file, {
      allowBlankLines: args.includes("--allow-blank-lines"),
      requireObject: args.includes("--require-object"),
      maxLineLength,
    });
    console.log(args.includes("--json") ? JSON.stringify(report, null, 2) : formatReport(report));
    if (!report.ok) process.exitCode = 1;
  } catch (error) {
    console.error("Validation failed: " + error.message);
    process.exitCode = 2;
  }
}

main();
