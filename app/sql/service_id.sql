-- SELECT DISTINCT service.id
-- FROM (
--     -- select service ids for this day
--     SELECT 
--         c.service_id AS id
--     FROM calendar c
--     WHERE c.static_feed_id = $1
--         AND c.start_date <= $2
--         AND c.end_date >= $2
--         AND c.wednesday = true

--     UNION ALL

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

SELECT 
        cd.service_id AS id
    FROM calendar_date cd
        WHERE cd.static_feed_id = $1
        AND cd.date = $2
        AND cd.exception_type = 1

\bind 35 20261231 \g