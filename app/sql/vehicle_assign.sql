begin;
WITH numbered_rows AS (
    SELECT id, ROW_NUMBER() OVER (ORDER BY id) AS rn
    FROM vehicle_position
    WHERE id BETWEEN 13161 AND (13161 + 70)
)
UPDATE vehicle_position vp
SET site_vehicle_id = 603 + n.rn
FROM numbered_rows n
WHERE vp.id = n.id;

