-- The census cells of every dataset in reference.datasets: its table
-- (table_id and census), at 2022 wards, Welsh codes only, each matched
-- to the measure it counts towards.
--
-- err_unknown_category: no row in reference.census_measures for the
--   dataset and category, so nothing says what it counts towards
-- err_duplicate: the same dataset, ward and category more than once,
--   as when one table was downloaded twice
-- err_not_in_register: a ward not in ingest.ward_register for the
--   dataset's vintage
-- err_value: bronze found the value not an integer, or negative
--
-- Rows are kept with their errors; silver.measure_values leaves out
-- every row with one set.
WITH cells AS (
    SELECT
        d.dataset,
        d.vintage,
        c.file,
        c.area_code,
        c.category,
        c.value,
        c.err_not_integer,
        c.err_negative
    FROM bronze.census_cells AS c
    JOIN reference.datasets AS d
      ON d.table_id = c.table_id
     AND d.census = c.census
    WHERE c.geography = '2022 ward'
      AND c.area_code LIKE 'W05%'
),
counted AS (
    SELECT
        cells.*,
        COUNT(*) OVER (PARTITION BY dataset, area_code, category) AS copies
    FROM cells
)
SELECT
    k.dataset,
    k.file,
    k.area_code,
    k.category,
    m.measure,
    m.role,
    k.value,
    CASE WHEN m.measure IS NULL THEN 1 ELSE 0 END AS err_unknown_category,
    CASE WHEN k.copies > 1 THEN 1 ELSE 0 END AS err_duplicate,
    CASE WHEN r.code IS NULL THEN 1 ELSE 0 END AS err_not_in_register,
    CASE WHEN k.err_not_integer = 1 OR k.err_negative = 1 THEN 1 ELSE 0 END AS err_value
FROM counted AS k
LEFT JOIN reference.census_measures AS m
  ON m.dataset = k.dataset
 AND m.category = k.category
LEFT JOIN ingest.ward_register AS r
  ON r.vintage = k.vintage
 AND r.code = k.area_code
