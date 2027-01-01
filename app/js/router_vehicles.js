/**
 * this is router for vehicle info
 */

const express = require('express');

const db = require('../db.js');

const router = express.Router();

router.get('/:z/:x/:y.pbf', async (req, res)=>{
    const z = Number(req.params.z);
    const x = Number(req.params.x);
    const y = Number(req.params.y);

    const sql = `
        SELECT ST_AsMVT(tile, 'vehicle_positions', 4096, 'geom') AS mvt
        FROM (
        SELECT
            real_feed_id,
            vehicle_id,
            trip_id,
            ST_AsMVTGeom(
                ST_Transform(geom, 3857),
                ST_TileEnvelope($1, $2, $3),
                4096,
                512,
                true
            ) AS geom
        FROM vehicle_position
        WHERE geom && ST_Transform(ST_TileEnvelope($1,$2,$3), 4326)
         AND last_updated > NOW() - INTERVAL '90 seconds'
        ) AS tile ;
    `;
    res.set('Content-Type', 'application/x-protobuf');
    res.set('Cache-Control', 'public, max-age=10');
    res.set("Expires", "15")

    try {
        const { rows } = await db.pgPool().query(sql, [z, x, y]);
        const tile = rows[0].mvt;
        
        res.status(200).send(tile || Buffer.alloc(0));
    } catch (err) {
        console.error(err);
        return res.status(500).send('Tile error');
    }
})

router.get('/screen', async (req, res) => {
    const [minLng, minLat, maxLng, maxLat ] = req.query.bbox.split(",");
	const {onScreen, selected, stale_time} = req.query;

    let or = '';
    let conditions = []
    let values = []
    // bbox
    values.push(minLng, minLat, maxLng, maxLat);
    conditions.push(`(vp.geom && ST_MakeEnvelope($1, $2, $3, $4, 4326))`);

    // optional
    if(onScreen){conditions.push(`rf.display_type IN (${onScreen})`)} 
    if(stale_time){values.push(Number(stale_time)*60);
        conditions.push(`vp.last_updated >= NOW() - ($${values.length} * INTERVAL '1 second')`);}

    if(selected){
        let d = selected.split('-');
        let real_feed_id = Number(d[0]);
        let vehicle_id = d[1];
        values.push(real_feed_id, vehicle_id)
        or = `OR (real_feed_id = $${values.length -1}::integer AND vehicle_id = $${values.length}::text)`

    }

    const query = `
        SELECT
            real_feed_id::integer,
            sf.id::integer AS static_feed_id,
            vp.vehicle_id,
            vp.site_vehicle_id,
            CASE
                WHEN vp.bearing = -1 AND trip.id IS NOT NULL THEN shape_bearing.bearing
                ELSE vp.bearing
            END AS bearing,
            vp.last_updated,
            start_date::text,
            ST_X(vp.geom) AS lon,
            ST_Y(vp.geom) AS lat,
            CASE -- build a trip element
                WHEN vp.trip_id IS NOT NULL THEN
                    jsonb_build_object (
                        'id', vp.trip_id,
                        'block_id', trip.block_id,
                        'headsign', trip.headsign,
                        'shape_id', trip.shape_id
                    )
                ELSE NULL
            END AS trip,
            CASE -- build route element
                WHEN COALESCE(vp.route_id, trip.route_id) IS NOT NULL THEN
                    jsonb_build_object (
                        'id', COALESCE(vp.route_id, trip.route_id),
                        'short_name', COALESCE(route_mod.short_name, route.short_name),
                        'long_name', COALESCE(route_mod.long_name, route.long_name),
                        'color', COALESCE(route_mod.color, route.color),
                        'color_text', COALESCE(route_mod.color_text, route.color_text),
                        'type', COALESCE(route_mod.type, route.type)
                )
                ELSE NULL
            END AS route,
            agency.color,
            agency.color_text,
            agency.title AS agency_title,
            CASE -- build vehicle_info
                WHEN vehicle.id IS NOT NULL THEN
                    jsonb_build_object (
                        'l', vehicle.id,
                        'id', vehicle.label,
                        'manufacturer', vehicle.manufacturer,
                        'model', vehicle.model,
                        'year', vehicle.year
                    )
                ELSE NULL
            END AS vehicle_detail
        FROM vehicle_position vp
        LEFT JOIN vehicle ON vehicle.id = vp.site_vehicle_id
        LEFT JOIN real_feed rf ON rf.id = vp.real_feed_id
        LEFT JOIN static_feed sf ON sf.id = rf.parent_static_id
        LEFT JOIN trip ON trip.static_feed_id = sf.id AND trip.id = vp.trip_id
        LEFT JOIN route
            ON route.static_feed_id = sf.id
            AND route.id = COALESCE(vp.route_id, trip.route_id)
        LEFT JOIN route_mod
            ON route_mod.static_feed_id = sf.id
            AND route_mod.route_id = route.id 
        LEFT JOIN static_site_agency ssa
            ON (
                route.id IS NOT NULL
                AND ssa.static_feed_id = route.static_feed_id
                AND ssa.static_agency_id = route.static_agency_id
            )
            OR (
                route.id IS NULL
                AND ssa.static_feed_id = rf.parent_static_id
                AND ssa.static_agency_id = rf.parent_static_agency_id
            )
        LEFT JOIN agency ON (
            vehicle.id IS NULL AND
            ssa.site_agency_id = agency.id
        ) OR (
            vehicle.agency_id = agency.id
        )
        LEFT JOIN shape
            ON shape.static_feed_id = trip.static_feed_id
            AND shape.id = trip.shape_id
        LEFT JOIN LATERAL (
            SELECT
                DEGREES(
                    ST_Azimuth(
                        ST_LineInterpolatePoint(
                            shape.geom,
                            GREATEST(0, loc.fraction - loc.offset_fraction)
                        )::geography,
                        ST_LineInterpolatePoint(
                            shape.geom,
                            LEAST(1, loc.fraction + loc.offset_fraction)
                        )::geography
                    )
                ) AS bearing
            FROM (
                SELECT
                    ST_LineLocatePoint(
                        shape.geom,
                        vp.geom
                    ) AS fraction,
                    15.0 / NULLIF(
                        ST_Length(shape.geom::geography),
                        0
                    ) AS offset_fraction
            ) loc
            WHERE shape.geom IS NOT NULL
                AND vp.bearing = -1
                AND trip.id IS NOT NULL
        ) shape_bearing ON TRUE
        WHERE (${conditions.join(" AND ")})
        ${or}
    `;
    let vehicles
    try{
        vehicles = await db.pgPool().query(query, values);
        vehicles = vehicles.rows
        res.status(200).json(vehicles);
    }
    catch(e){
        console.error(e, query);
        res.status(500).send('Tile error');
    }
})

module.exports = router;