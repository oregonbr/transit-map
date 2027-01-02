const db = require('../db.js');
const com = require('./common.js');
const dp = require('./data_parse.js');
const {Worker} = require("worker_threads")

const trips_worker = new Worker("./worker.js")


const REAL_FEED_TABLE = "real_feed"

let rt_vehicle_parse_time;
let rt_trips_parse_time;
let rt_alerts_parse_time;

let rt_vehicle_parse_date;
let rt_trips_parse_date;
let rt_alerts_parse_date;

let tripCleanCount = 0

async function upsertTrips(){
    // get agencies to parse
    let sqlquery = `
        SELECT 
            rf.id ::integer,
            rf.format AS type, 
			rf.trips AS link,
            rf.vehicle_id_setup AS vehicle_id, 
			rfa.token, 
			rfa.auth_link, 
			rfa.valid_auth_link,
			rfa.expires 
        FROM real_feed rf
        LEFT JOIN real_feed_auth rfa 
            ON rfa.real_feed_id = rf.id
        WHERE trips IS NOT NULL
        AND update = true
    `
    const seconds = Math.floor(Date.now() / 1000); // get epoch time as timestamp for trips
    const date = new Date();
    const startTime = performance.now();
    let final_time = 0;

    //console.time("tripsParse-"+date);
    let mysql;
    try{
        mysql = await db.pgPool().connect();
        let feeds = await mysql.query(sqlquery)

        let d = [];
        for(let feed of feeds.rows){
            let o;
            try {o = upsertTrip(feed, seconds, mysql)}
            catch(e){
                console.error("Real Feed ID:",feed.id, "\n",e, new Date())
            }
            
            d.push(o)
        }
        await Promise.all(d)
        //console.timeEnd("tripsParse-"+date);
        final_time = performance.now() - startTime;
        com.sendToWS("rt_parse","ok", "newTripsParseTime", {time_ms: final_time, date: date})

    }
    catch(e){
        console.error(e)
        com.sendToWS("rt_parse","nok", "newTripsParseTime", {
            message: "something went wrong",
            error: e
        })
    }
    finally{
        if (mysql) mysql.release();
    }
    // clean data
    

    tripCleanCount++;

    if(tripCleanCount > 4 * 5){
        await cleanRtTrips()
        tripCleanCount = 0;
    }
    return [final_time, date]
}

async function upsertTrip(feed, seconds, mysql) {
    let feed_id = feed.id
    let link = feed.link;
    let update_type = feed.type;

    let tripsData = null;
    try {
        switch(update_type){
            case "default": tripsData = await com.getProto(link); break;
            case "trimet": tripsData = await com.getExtJSON(link); break;
            case "swiftly": tripsData = await com.getSwiftProto(link); break;
        }
    }
    catch (e) {
        console.error(`feed: ${feed_id} trips fetch error \n`, e)
        return;
    }

    // if not data
    if (!tripsData) {return; }
    // parse
    let upsertData;
    //if(update_type == "default") {upsertData = await parseTripsWorker(feed, tripsData, seconds);}
     upsertData = dp.tripsParse(feed, tripsData, seconds);


    if(!upsertData.length){return;}

    await postTrips(upsertData, feed_id, mysql)
    
    
}

async function postTrips(data, feed_id, mysql){        
   
    //perform in chuncks
    const CHUNK_SIZE = 1000
    for (let i = 0; i < data.length; i += CHUNK_SIZE) {
        const chunk = data.slice(i, i + CHUNK_SIZE);

        let upsertQuery = `
            INSERT INTO trip_update
            (real_feed_id, trip_id, trip_tag, sequence, stop_id, new_arrival_time, new_departure_time, last_updated)
            VALUES ${db.pgPlaceholder(chunk.length, chunk[0].length)}
            ON CONFLICT (real_feed_id, trip_id, trip_tag, sequence, stop_id)
            DO UPDATE SET
                new_arrival_time=EXCLUDED.new_arrival_time,
                new_departure_time=EXCLUDED.new_departure_time,
                last_updated=EXCLUDED.last_updated;
        `
        try {
            await mysql.query(upsertQuery, chunk.flat());
        }
        catch(e){
            // ignoreing duplicate for 40
            if(feed_id != 40) console.error("trips usert error, real feed:", feed_id, `batch ${i}`, chunk, e, new Date())
        }
    }
    
}
trips_worker.on("message", ({jobId, success, result, error}) => {
    // third here
    const job = jobs.get(jobId)
    if(!job){ /*console.error("unknown job id", jobId);*/ return;}

    // delete job
    jobs.delete(jobId)

    if (success) {
        job.res(result);
    }
    else {
        job.rej( new Error(error));
    }

});

let jobs = new Map();
let jobId = 0;
function parseTripsWorker(feed,data,timestamp) {
    // start herer
    return new Promise((res, rej) => {
        const i = jobId++;

        jobs.set(i, {res, rej})
        trips_worker.postMessage({jobId:i, feed,data, timestamp});
        
    });
}


async function cleanRtTrips() {
    let cleanQuery = `DELETE FROM trip_update WHERE last_updated < EXTRACT(EPOCH FROM NOW()) - 3600;`
    await db.pgPool().query(cleanQuery)
}

async function upsertAlerts() {
    let query = `                
                SELECT 
                    rf.id::integer,
                    rf.format AS type, 
                    rf.alerts AS link, 
                    rfa.token, 
                    rfa.auth_link, 
                    rfa.valid_auth_link,
                    rfa.expires::bigint
                FROM real_feed rf
                LEFT JOIN real_feed_auth rfa 
                    ON rfa.real_feed_id = rf.id
                WHERE alerts IS NOT NULL
                AND update = true
                `;
    const start_time = performance.now()
    const date = new Date();
    let final_time = 0;
    try 
    {
        const seconds = Date.now(); // get epoch time as timestamp for alerts

        let feeds = await db.pgPool().query(query);

        for (const feed of feeds.rows){
            await upsertAlert(feed, seconds);
        }

        final_time = performance.now() - start_time;
        com.sendToWS("rt_parse","ok", "newAlertsParseTime", {time_ms: final_time, date: date})

    } 
    catch(e) 
    {
        console.error("alerts error lol",e)   
    }
    return [final_time, date]
}

async function upsertAlert(feed, seconds) {
    let feed_id = feed.id;
    let link = feed.link;
    let real_type = feed.type
    let data = null;
    try {
        switch(real_type){
            case "default": data = await com.getProto(link); break;
            case "trimet": data = await com.getExtJSON(link); break;
            case "swiftly": data = await com.getProto(link, true); break;
            default : data = null; break;
        }
    }
    catch (e) {
        console.error(`feed_id : ${feed_id} alert fetch error \n`, e)
        return;
    }
    // if no data
    if(data == null){return;}

    let main_alerts = null
    let informed_alerts = null
    try {
        [main_alerts, informed_alerts] = dp.alertsParse(feed, data, seconds)
        
    } catch(e) {
        console.error(`feed_id ${feed_id} alerts parse error`, e);
        return;
    }

    if(!main_alerts) return;
    if(!main_alerts.length) return;

    let pg = null;
    
    try {
        pg = await db.pgPool().connect();
        await pg.query('BEGIN');

        let celer = `DELETE FROM alert WHERE timestamp != $1`
        let delete_informed = `DELETE FROM alert_informed WHERE timestamp != $1`
        await pg.query(celer, [seconds])
        await pg.query(delete_informed, [seconds])

        const CHUNK_SIZE = 1000
        // add alerts
        for (let i = 0; i < main_alerts.length; i += CHUNK_SIZE) {
            const chunk = main_alerts.slice(i, i + CHUNK_SIZE);

            let query = `
                INSERT INTO alert (
                    real_feed_id, 
                    id, 
                    header, 
                    description, 
                    url, 
                    cause, 
                    effect, 
                    active_start, 
                    active_end,
                    severity_level,
                    timestamp
                )
                VALUES ${db.pgPlaceholder(chunk.length, chunk[0].length)}
                ON CONFLICT (real_feed_id, id) DO UPDATE SET
                    header = EXCLUDED.header,
                    description = EXCLUDED.description,
                    url = EXCLUDED.url,
                    cause = EXCLUDED.cause,
                    effect = EXCLUDED.effect,
                    active_start = EXCLUDED.active_start,
                    active_end = EXCLUDED.active_end,
                    severity_level = EXCLUDED.severity_level,
                    timestamp = EXCLUDED.timestamp`
            
            await pg.query(query, chunk.flat());    
        }

        // add alerts informer
        for (let i = 0; i < informed_alerts.length; i += CHUNK_SIZE) {
            const chunk = informed_alerts.slice(i, i + CHUNK_SIZE);

            let query = `INSERT INTO alert_informed (real_feed_id, alert_id, route_id, stop_id, timestamp) VALUES ${db.pgPlaceholder(chunk.length, chunk[0].length)}`
            await pg.query(query, chunk.flat());
        }
    } catch (e) {
        console.error(`issue with alerts id: ${feed_id}`, main_alerts, e)
    } finally {
        if(pg) {
            await pg.query("commit");
            await pg.release();
        }
        
    }
}

async function upsertVehicles() {
    const seconds = new Date(); // get epoch time as timestamp for vehicles
    //console.time("vehicleParse-"+seconds);
    let startTime = performance.now();
    const date = new Date();
    let final_time = 0;

    try{
        let sqlquery = `
        SELECT 
            rf.id::integer,
            rf.format AS type, 
			rf.vehicles AS link, 
            rf.vehicle_id_setup AS vehicle_id,
			rfa.token, 
			rfa.auth_link, 
			rfa.valid_auth_link,
			rfa.expires::bigint
        FROM real_feed rf
        LEFT JOIN real_feed_auth rfa 
            ON rfa.real_feed_id = rf.id
        WHERE vehicles IS NOT NULL
        AND update = true
       `
          
        let feeds = await db.pgPool().query(sqlquery);

        // if the clients exist
        let o = [];
        for (let feed of feeds.rows){
            o.push(upsertVehicle(feed));
        }
        //return d;
        await Promise.all(o);
        //console.timeEnd("vehicleParse-"+seconds);

        final_time = performance.now() - startTime;
        com.sendToWS("rt_parse", "ok", "newVehicleParseTime", {time_ms: final_time, date: date})
    }
    catch(e){
        console.error(e, new Date())
        com.sendToWS("rt_parse", "nok", "newVehicleParseTime", {
            message: "something went wrong",
            error: e
        })
    }
    return [final_time, date]
}

async function upsertFeedVehicles(real_feed_id) {
    const seconds = new Date(); // get epoch time as timestamp for vehicles
    //console.time("vehicleParse-"+seconds);
    let startTime = performance.now();
    const date = new Date();
    let final_time = 0;

    try{
        let sqlquery = `
        SELECT 
            rf.id::integer,
            rf.format AS type, 
			rf.vehicles AS link, 
            rf.vehicle_id_setup AS vehicle_id,
			rfa.token, 
			rfa.auth_link, 
			rfa.valid_auth_link,
			rfa.expires::bigint
        FROM real_feed rf
        LEFT JOIN real_feed_auth rfa 
            ON rfa.real_feed_id = rf.id
        WHERE id = $1
       `
          
        let feed = (await db.pgPool().query(sqlquery, [real_feed_id])).rows[0];
        if(feed) await upsertVehicle(feed);
        //console.timeEnd("vehicleParse-"+seconds);

        final_time = performance.now() - startTime;
    }
    catch(e){
        console.error(e, new Date())
    }
    return [final_time, date]
}

async function upsertVehicle(feed){
    let feed_id = feed.id

    let data = await com.getFetchData(feed);
    if(!data ){return;}

    let parsed = dp.vehicleParse(feed, data);

    if(!parsed){return}
    if(!parsed.length) return;

    try{
        await postVehicles(parsed, feed_id)
    }
    catch(e){
        console.error(`real_id ${feed_id} issue vehicles`, e)
    }
   
}

async function postVehicles(parsed, feed_id){
     // add to db 
    const CHUNK_SIZE = 400;
    const WIDTH_MULT =10; // number of width
    for (let i = 0; i < parsed.length; i += (CHUNK_SIZE * WIDTH_MULT)){
        const chunk = parsed.slice((i), i + (CHUNK_SIZE * WIDTH_MULT));
        if(!chunk.length) continue;

        let arr = []

        let c = 1;
        for(let j = 0; j<(chunk.length)/WIDTH_MULT; j++){
            arr.push(`($${c++},$${c++},$${c++},$${c++},$${c++},$${c++},TO_TIMESTAMP($${c++}),ST_SetSRID(ST_MakePoint($${c++}, $${c++}), 4326), $${c++})`)
        }

        let upsert = `INSERT INTO vehicle_position (real_feed_id, vehicle_id,trip_id,route_id,bearing,speed,last_updated,geom, start_date)
        VALUES ${arr.join(',')}
        ON CONFLICT (real_feed_id, vehicle_id)
        DO UPDATE SET
            trip_id = EXCLUDED.trip_id,
            route_id = EXCLUDED.route_id,
            bearing = EXCLUDED.bearing,
            speed = EXCLUDED.speed,
            last_updated = EXCLUDED.last_updated,
            geom = EXCLUDED.geom,
            start_date = EXCLUDED.start_date;`

        try{
            await db.pgPool().query(upsert, chunk)
        }catch(e){
            console.error(feed_id, "\n",e, upsert, new Date())
        }
    }

}

async function upsertAmtrak() {
     let sqlquery = `
        SELECT 
            id,
            other AS link,
            vehicle_id_position AS vehicle_id,
            type
        FROM ${REAL_FEED_TABLE}
        WHERE other IS NOT NULL
        AND enable_update = 1`
    const seconds = Math.floor(Date.now() / 1000); // get epoch time as timestamp for trips

    let [[data]] = await db.getMySql().query(sqlquery)

    let rtData = await com.getProto(data.link)
    let trips = {header: rtData.header , entity: []}
    let vehicles = {header: rtData.header , entity: []}

    for(const d of rtData.entity){
        if(d.tripUpdate != null){
            trips.entity.push(d)
        }
        else if(d.vehicle != null){
            vehicles.entity.push(d)
        }
    }
    let [parsed] = dp.vehicleParse(data, vehicles);
    let upsertData = dp.tripsParse(data, trips, seconds)

    // add to db 
    //console.time(agencyId+"-upsert");
    let mysql = null;
    let feed_id = data.id
        
    try{
        mysql = await db.getClient('s')
        let cont = []
        cont.push(await postVehicles(parsed, feed_id))
        cont.push(await postTrips(upsertData, feed_id, mysql))
        await Promise.all(cont);

        // delete old vehicles
        let cleanQuery = `DELETE FROM vehicle_positions 
            WHERE real_feed_id = $1
            AND timestamp < (now() - interval '1 hour');`
        await db.getPost().query(cleanQuery,[feed_id])

    }
    catch(e){
        console.error(`real_id ${feed_id} issue vehicles`, e)
    }
    finally{
        if(mysql) mysql.release()
    }
}


function getRTParseTimes(){
    return {
        trips: {time_ms: rt_trips_parse_time, date: rt_trips_parse_date},
        vehicles: {time_ms: rt_vehicle_parse_time, date: rt_vehicle_parse_date},
        alerts: {time_ms: rt_alerts_parse_time, date: rt_alerts_parse_date}
    }
}

module.exports= {
    upsertTrips,
    upsertAlerts,
    upsertVehicles,
    upsertFeedVehicles,
    getRTParseTimes,
    upsertAmtrak
}
