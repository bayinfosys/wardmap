// A small CSV reader for the hand-written tables in etl/definitions/:
// comma-separated, a header row naming the columns, fields optionally in
// double quotes (a quote inside a quoted field is written twice), one
// record per line. No npm packages.
import fs from 'node:fs';

// Splits one line into fields; throws on an unclosed quote.
export function parseLine(line) {
  const fields = [];
  let i = 0;
  while (true) {
    let field = '';
    if (line[i] === '"') {
      i++;
      while (true) {
        if (i >= line.length) throw new Error('unclosed quote in: ' + line);
        if (line[i] === '"') {
          if (line[i + 1] === '"') { field += '"'; i += 2; continue; }
          i++;
          break;
        }
        field += line[i++];
      }
    } else {
      while (i < line.length && line[i] !== ',') field += line[i++];
    }
    fields.push(field);
    if (i >= line.length) return fields;
    if (line[i] !== ',') throw new Error('text after a closing quote in: ' + line);
    i++;
  }
}

// The records of a CSV file as objects keyed by the header's names.
// Blank lines are skipped; a record with the wrong number of fields throws,
// naming the file and line.
export function readCsv(file) {
  const lines = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/);
  const header = parseLine(lines[0]);
  const records = [];
  lines.slice(1).forEach(function (line, i) {
    if (!line.trim()) return;
    const fields = parseLine(line);
    if (fields.length !== header.length) {
      throw new Error(file + ' line ' + (i + 2) + ': ' + fields.length + ' fields, header has ' + header.length);
    }
    const record = {};
    header.forEach((name, j) => { record[name] = fields[j]; });
    records.push(record);
  });
  return { columns: header, records: records };
}
