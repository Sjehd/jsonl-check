# JSON Lines Check

A zero-dependency Node.js CLI for validating JSON Lines (JSONL / NDJSON) files. It reports invalid records with line numbers and supports machine-readable output for CI.

## Requirements

- Node.js 20 or newer
- No runtime dependencies

## Usage

    node src/cli.js data.jsonl
    node src/cli.js data.jsonl --json
    node src/cli.js data.jsonl --require-object
    node src/cli.js data.jsonl --allow-blank-lines

## Options

- --json: print a JSON report.
- --allow-blank-lines: ignore blank lines.
- --require-object: require each record to be a JSON object rather than any JSON value.
- --max-line-length=N: set the maximum record length (default 1 MiB).

A final newline is accepted and does not create an extra blank record. UTF-8 BOM and CRLF line endings are supported.

## Exit codes

- 0: every record passed the selected checks.
- 1: one or more invalid records were found.
- 2: file, input, or option error.

## Limitations

The CLI currently reads the input file into memory, so it is best suited to ordinary data files rather than extremely large streams. It validates JSON syntax and selected record-shape rules; it does not validate records against a JSON Schema.

## Development

    npm test
    npm run check

## License

MIT. See LICENSE.
