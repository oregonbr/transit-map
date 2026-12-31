-- By Levi Interian
-- this is to select block trips
-- this breaks if null is used so -1 is chosen as null

WITH valid_service AS (
    -- we select service ids when we don't have a date
    SELECT us.service_id AS ID
        FROM upcomming_service us
        WHERE $2::integer = -1 AND us.days_from_today = 0

    -- union when we do
    UNION ALL

    SELECT DISTINCT service.id
    FROM (
        SELECT 
            c.service_id AS id
        FROM calendar c
        WHERE $2::integer != -1
            AND c.static_feed_id = $1
            AND c.start_date <= $2
            AND c.end_date >= $2
            AND c.thursday = true
        UNION
        SELECT 
            cd.service_id AS id
        FROM calendar_date cd
        WHERE $2::integer != -1
            AND cd.static_feed_id = $1
            AND cd.date = $2
            AND cd.exception_type = 1
    ) service
    -- filter out the ids that we don't need for this day
    LEFT JOIN calendar_date cd2
        ON cd2.static_feed_id = $1
        AND cd2.service_id = service.id
        AND cd2.date = $2
        AND cd2.exception_type = 2 -- when not included
    WHERE cd2.service_id IS NULL
)
SELECT 
    t.id,
    r.short_name,
    COALESCE(t.headsign, r.long_name) AS headsign,
    r.color,
    r.color_text,
    t.start_time,
    t.end_time,
    COUNT(ts.sequence) AS stop_count
FROM trip t
JOIN route r
    ON r.static_feed_id = t.static_feed_id
    AND r.id = t.route_id
LEFT JOIN trip_stop ts
    ON ts.static_feed_id = $1
    AND ts.trip_id = t.id
JOIN valid_service
    ON t.service_id = valid_service.id
WHERE t.static_feed_id = $1
    AND t.block_id = $3
GROUP BY
    t.id,
    r.short_name,
    t.headsign,
    r.long_name,
    r.color,
    r.color_text,
    t.start_time,
    t.end_time
ORDER BY t.start_time


-- -- we select service ids when we don't have a date
-- SELECT us.service_id AS ID
--     FROM upcomming_service us
--     WHERE $2::integer = -1 AND us.days_from_today = 0

--     -- union when we do
--     UNION ALL
-- SELECT DISTINCT service.service_id
-- FROM (
--     -- select service ids for this day
--     SELECT 
--         c.service_id AS id
--     FROM calendar c
--     WHERE c.static_feed_id = $1
--         AND c.start_date <= $2
--         AND c.end_date >= $2
--         AND c.tuesday = true

--     UNION

--     -- add the added ids from dates
--     SELECT 
--         cd.service_id AS id
--     FROM calendar_date cd
--         WHERE cd.static_feed_id = $1
--         AND cd.date = $2
--         AND cd.exception_type = 1
-- ) service
-- -- filter out the ids that we don't need for this day
-- LEFT JOIN calendar_date cd2
--     ON cd2.static_feed_id = $1
--     AND cd2.service_id = service.id
--     AND cd2.date = $2
--     AND cd2.exception_type = 2 -- when not included
-- WHERE cd2.service_id IS NULL

-- SELECT 
--     t.id,
--     r.short_name,
--     COALESCE(t.headsign, r.long_name) AS headsign,
--     r.color,
--     r.color_text,
--     t.start_time,
--     t.end_time,
--     COUNT(ts.sequence) AS stop_count

-- FROM trip t
-- JOIN route r
--     ON r.static_feed_id = t.static_feed_id
--     AND r.id = t.route_id
-- LEFT JOIN trip_stop ts
--     ON ts.static_feed_id = $1
--     AND ts.trip_id = t.id
-- JOIN (
--     SELECT DISTINCT s.service_id
--     FROM (
--         SELECT c.service_id
--         FROM calendar c
--         WHERE c.static_feed_id = $1
--         AND c.start_date <= $2
--         AND c.end_date >= $2
--         AND c.wednesday = true

--         UNION

--         SELECT cd.service_id
--         FROM calendar_date cd
--         WHERE cd.static_feed_id = $1
--         AND cd.date = $2
--         AND cd.exception_type = 1
--     ) s
--     LEFT JOIN calendar_date cd2
--         ON cd2.service_id = s.service_id
--         AND cd2.static_feed_id = $1
--         AND cd2.date = $2
--         AND cd2.exception_type = 2
--     WHERE cd2.service_id IS NULL
-- ) valid_si
-- ON t.service_id = valid_si.service_id

-- WHERE t.static_feed_id = $1
--     AND t.block_id = $3
-- GROUP BY
--     t.id,
--     r.short_name,
--     t.headsign,
--     r.long_name,
--     r.color,
--     r.color_text,
--     t.start_time,
--     t.end_time
-- ORDER BY t.start_time

\bind 1 20261231 '1437' \g