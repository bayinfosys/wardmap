-- One value per dataset, ward and measure: the sum of the census cells
-- mapped to the measure, leaving out categories whose role is exclude.
-- A measure is summed only when none of its cells has an err_ set in
-- silver.census_cells, so a bad cell never gives a part-sum; such a
-- measure has no row here, and gold marks it missing. Cells of an
-- unknown category have no measure, and count towards none.
SELECT
    dataset,
    area_code,
    measure,
    SUM(value) AS value
FROM silver.census_cells
WHERE measure IS NOT NULL
  AND role <> 'exclude'
GROUP BY dataset, area_code, measure
HAVING MAX(err_duplicate + err_not_in_register + err_value) = 0
