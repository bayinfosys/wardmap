-- Every census cell from ingest.nomis_cells, one row per area and
-- category, typed and classified.
--
-- category: every ":" between levels written as ": ", outer spaces
--   trimmed ("A:B" and "A: B" both become "A: B")
-- value: the integer, or null when the text is not one
-- err_not_integer: 1 when the text is not an optional minus followed
--   by digits
-- err_negative: 1 when the integer is below zero
--
-- Only SQL that SQLite and DuckDB share: trim(text, characters) checks
-- for digits, since the two disagree on GLOB character classes.
WITH cells AS (
    SELECT
        file,
        census,
        table_id,
        geography,
        area_code,
        area_name,
        category,
        value,
        CASE WHEN substr(value, 1, 1) = '-' THEN substr(value, 2) ELSE value END AS digits
    FROM ingest.nomis_cells
),
checked AS (
    SELECT
        *,
        CASE WHEN digits IS NOT NULL AND digits <> '' AND trim(digits, '0123456789') = ''
             THEN 0 ELSE 1 END AS err_not_integer
    FROM cells
)
SELECT
    file,
    census,
    table_id,
    geography,
    area_code,
    area_name,
    trim(replace(replace(category, ': ', ':'), ':', ': ')) AS category,
    CASE WHEN err_not_integer = 0 THEN CAST(value AS INTEGER) END AS value,
    err_not_integer,
    CASE WHEN err_not_integer = 0 AND CAST(value AS INTEGER) < 0 THEN 1 ELSE 0 END AS err_negative
FROM checked
