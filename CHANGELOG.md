# Changelog

## 1.1.1

- Prevent JSON parser diagnostics from echoing malformed record contents.
- Add regression coverage proving sensitive text is absent from JSON and human-readable reports.
- Document the diagnostic privacy guarantee.

## 1.1.0

- Add streaming file validation to avoid loading complete files into memory.
- Export validateJsonlFile for programmatic use.
- Expand stream tests for empty files, CRLF, BOM, malformed records, and file errors.

## 1.0.0

- Initial JSON Lines validator.
