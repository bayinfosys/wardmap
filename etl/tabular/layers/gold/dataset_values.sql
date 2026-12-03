-- Every ward of each dataset's vintage, for every measure of the
-- dataset, with its value from silver.measure_values. Written from the
-- expected side, so a ward with no value is a row: value null and
-- err_missing 1.
WITH measures AS (
    SELECT DISTINCT dataset, measure
    FROM reference.census_measures
    WHERE role <> 'exclude'
),
expected AS (
    SELECT
        d.dataset,
        d.vintage,
        r.code,
        m.measure
    FROM reference.datasets AS d
    JOIN ingest.ward_register AS r
      ON r.vintage = d.vintage
    JOIN measures AS m
      ON m.dataset = d.dataset
)
SELECT
    e.dataset,
    e.vintage,
    e.code,
    e.measure,
    v.value,
    CASE WHEN v.value IS NULL THEN 1 ELSE 0 END AS err_missing
FROM expected AS e
LEFT JOIN silver.measure_values AS v
  ON v.dataset = e.dataset
 AND v.area_code = e.code
 AND v.measure = e.measure
