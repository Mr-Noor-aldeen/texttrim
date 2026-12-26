# Clean the characters you cannot see

> Part of a set of small tools for spreadsheet files: https://mr-noor-aldeen.github.io/csv-tools/

Two cells that look identical and do not match. A `VLOOKUP` that returns nothing. A join on city names that drops a third of the rows. The cause is usually a character you cannot see: a non-breaking space copied from a web page, a zero-width space from a PDF, a tab where a space belongs, a curly apostrophe in a name.

https://mr-noor-aldeen.github.io/texttrim/

## What it cleans, always

- Stray spaces and tabs at the ends of a cell, and around line breaks inside a cell.
- Zero-width characters (U+200B to U+200D, U+2060, the byte order mark U+FEFF).
- Non-breaking spaces (U+00A0, U+2007, U+202F), turned into ordinary spaces.

Those four are safe on any file: they remove or replace something invisible, and never change a value a person typed on purpose.

## What it cleans when you ask

- Double spaces collapsed into one.
- Control characters removed.
- Curly quotes and dashes straightened: `' ' " " – — …` become `' ' " " - - ...`.

These change characters you can see, so they are opt-in. Straightening a quote is right for a database key and wrong for prose.

## What it shows you

Every change, with the row, the column, the before and the after, and the invisible characters drawn as `␣` (non-breaking space), `␡` (zero width) and `→` (tab) so you can see what was actually there. A count of changed cells and changed rows sits above the list, and the download has all of them.

The header row is never rewritten, and the file you loaded is never modified in place.

## Runs offline

One page, two scripts, no dependencies, no network calls. Open `index.html` from disk and it works.

## Checks

```
node test.js
```

Thirty-one checks: trimming, the untouched case, zero-width removal, a byte order mark inside a cell, non-breaking spaces, collapsing on and off, control characters on and off, quotes on and off, multi-line cells, empty and null cells, the problem finder, cleaning one column versus every column, the header left alone, the before-and-after record with reasons, the changed-row count, the input left untouched, the visible-character preview, CSV quoting, semicolon files, and the invisible direction marks (U+200E, U+200F and the bidi embedding and isolate controls) that Arabic text carries out of Word and out of PDFs.
