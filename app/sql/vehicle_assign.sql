begin;
WITH numbered_rows AS (
    SELECT id, ROW_NUMBER() OVER (ORDER BY id) AS rn
    FROM vehicle_position
    WHERE id BETWEEN 13741 AND (13741 + 31 - 1)
)
UPDATE vehicle_position vp
SET site_vehicle_id = 1187 + n.rn -1
FROM numbered_rows n
WHERE vp.id = n.id;

