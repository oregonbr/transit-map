const express = require('express');
const db = require('../db.js');

const router = express.Router();

router.post("/getInfo", async (req, res)=>{
    let {static_feed_id, trip_id,start_date, vehicle_id} = req.body

    const HAS_START = start_date != null && start_date != ""
    const HAS_VEHICLE = vehicle_id != null

    let trip_tag = ''
    if(HAS_START){trip_tag }
    else if(HAS_VEHICLE){trip_tag = "v-"+vehicle_id}

    let start = "s-"+start_date
    let veh = "v-"+vehicle_id

    let	selectStops = `SELECT
        ts.sequence,
        ts.stop_id,
        ts.arrival_time::integer,
        ts.departure_time::integer,
        ts.stop_headsign,
        rts.new_arrival_time,
        rts.new_departure_time,
        rts.trip_tag,
        rts.last_updated,
        COALESCE(s.timezone, timezone.name) AS timezone,
        s.name,
        ST_X(s.geom) AS lng,
        ST_Y(s.geom) AS lat
    FROM trip_stop ts
    JOIN real_feed rf
        ON rf.parent_static_id = ts.static_feed_id

    JOIN trip_update rts
        ON rts.real_feed_id = rf.id
        AND rts.trip_id = ts.trip_id
        AND rts.sequence = ts.sequence
        AND rts.trip_tag IN ($1, $2, '')

    LEFT JOIN stop s 
        ON s.static_feed_id = ts.static_feed_id
        AND s.id = ts.stop_id
    -- to get timezone
    LEFT JOIN trip ON trip.static_feed_id = ts.static_feed_id AND trip.id = ts.trip_id
    LEFT JOIN route r ON r.static_feed_id = trip.static_feed_id AND r.id = trip.route_id
    LEFT JOIN static_site_agency ssa ON ssa.static_feed_id = r.static_feed_id AND ssa.static_agency_id = r.static_agency_id
    LEFT JOIN agency ON agency.id = ssa.site_agency_id
    LEFT JOIN timezone ON timezone.id = agency.timezone_id

    WHERE ts.static_feed_id = $3
    AND ts.trip_id = $4
    `

    let selectAlerts = `
        SELECT
            ts.stop_id,
            ai.alert_id,
            a.severityLevel,
            a.effect,
            a.header AS alert_header,
            a.description AS alert_desc
            
        FROM trip_stops ts
        JOIN real_feeds rf
            ON rf.parent_static_id = ts.static_feed_id

        JOIN trips t
            ON t.static_feed_id = ts.static_feed_id
            AND t.trip_id = ts.trip_id
        JOIN alerts_informed ai
            ON ai.real_feed_id = rf.id
            AND (
                ai.route_id = t.route_id
                OR ai.route_id IS NULL
            )
            AND ai.stop_id = ts.stop_id
        JOIN alerts a 
            ON a.real_feed_id = ai.real_feed_id
            AND a.alert_id = ai.alert_id

        WHERE ts.static_feed_id = ?
        AND ts.trip_id = ?
        AND ai.alert_id IS NOT NULL
    `

    let result;
    let mysql =null
    try{
        mysql = await db.pgPool().connect();
        result = (await mysql.query(selectStops, [start, veh, static_feed_id, trip_id])).rows
         //let [alerts] = await mysql.query(selectAlerts, [static_feed_id, trip_id])
        let alerts = []
        
        if(alerts.length){
        let alertCollection = {};

            for(const alert of alerts){
                if(!alertCollection[alert.stop_id]){
                    alertCollection[alert.stop_id] = [];
                }
                alertCollection[alert.stop_id].push(alert)
                //delete alertCollection[alert.stop_id].stop_id
            }
            //console.log(alertCollection)
            for(let stop of result) {
                //console.log(alertCollection[stop.stop_id], stop.stop_id)
                if(alertCollection[stop.stop_id]) stop.alerts = alertCollection[stop.stop_id]
            }
            
        }
    }
    catch(e){
        console.error(e)
    }
    finally{
        if (mysql) mysql.release()
    }
    //console.log(result)
    res.json(result)

})

module.exports = router;