const fs = require("fs");

const { pipeline } = require('node:stream/promises');
const { Readable } = require('node:stream');

const unzipper = require('unzipper');
const axios = require('axios');

const db = require('../db.js');
const com = require('./common.js');
const dp = require('./data_parse.js');

const STATIC_FEED_TABLE = "static_feeds";
const STATIC_AGENCIES_TABLE = "static_agency";
const STATIC_ROUTES_TABLE = "routes"
const STATIC_STOPS_TABLE = "stops"
const STATIC_TRIPS_TABLE = "trips"
const STATIC_TRIP_STOPS_TABLE = "trip_stops"
const STATIC_SERVICE_IDS_TABLE = "service_ids"
const STATIC_CALENDAR_TABLE = "calendar"
const STATIC_CALENDAR_DATES_TABLE = "calendar_dates"
const STATIC_SHAPES = "shapes" 

let UPDATING_FEEDS = false;


// insert provided new gtfs feeds
/**
 * 
 * @param {integer} feeds id of feed
 * @returns status
 */
const upsertGTFSFeeds = async (download_new_data = true, clean_database = false) => {
    let q = `SELECT id, url FROM ${STATIC_FEED_TABLE};`

    let [feeds] = await db.getMySql().query(q);
    //console.log(feeds)
    UPDATING_FEEDS = true
    const seconds = Math.floor(Date.now() / 1000); // get epoch time as timestamp
    const CHUNK_SIZE = 4;

    for(let i = 0; i<feeds.length; i += CHUNK_SIZE){
        const chunk = feeds.slice(i, i+CHUNK_SIZE);

        let holder = [];
        let names = []

        for(const feed of chunk){
            names.push(feed.id)
            holder.push(upsertParseGTFSFeed(
                feed, 
                seconds,
                download_new_data,
                clean_database
            ))
        }

        console.log("Holding feeds:", names.join(','))
        await Promise.all(holder);
    }
    console.log("end_large_parse")
    UPDATING_FEEDS = false;
    
}

const upsertGTFSFeed = async (feed_id, download_new_data = true, clean_database = false) => {
    const seconds = Math.floor(Date.now() / 1000); // get epoch time as timestamp
    let query = `
        SELECT id, url FROM static_feed
        WHERE id = $1
    `

    let data = await db.pgPool().query(query, [feed_id])
    let feed = data.rows[0]
    //console.log(feed)

    try {
        console.log("updaing feed", feed_id)
        await upsertParseGTFSFeed(feed, seconds, download_new_data, clean_database)
        console.log("feed_id", feed_id, "done")
    } catch(e){
        console.error(feed_id, "Could not be updated", e, new Date());
    }

}

const getAgencyFeedAttachment = async () => {
    let query = `
        SELECT * FROM agencies a

        LEFT JOIN static_site_agency ssa
        ON a.agency_id = ssa.parent_agency_id
    `

    let [d]=await db.getMySql().query(query)

    return d
}
const getStaticFeedAttachments = async () => {
    let query =   `
        SELECT sa.static_feed_id, sa.id, sa.name, ssa.parent_agency_id FROM static_agency sa
        LEFT JOIN static_site_agency ssa
        ON ssa.static_feed_id = sa.static_feed_id
        AND ssa.static_agency_id = sa.id;
    `
    let d = (await db.pgPool().query(query)).rows
    return d
}

const getAgencyNoFeedAttachments = async () => {
    let query = `
        SELECT a.id, a.code FROM agencies a

        LEFT JOIN static_site_agency ssa
        ON a.agency_id = ssa.parent_agency_id
        ORDER BY a.agency_id ASC
    `

    let d=(await db.pgPool().query(query)).rows
    let cont = {}
    for(const r of d){
        cont[r.agency_id] = r.code
    }
    return cont
}

async function upsertParseGTFSFeed( 
    data, 
    seconds, 
    download_new_data, 
    clean_database
){

    let feed_id = data.id;
    let static_link = data.url;
    let dir = `./gtfs/${feed_id}`
    
    // if needed to download data
    if(download_new_data){
        try{
            await downloadUnzipFeed(data,dir)
        } catch(e) {
            console.error("agency"  ,e);
            return;
        }
    }

    // decalre clients
    let post;

    try{
        post = await db.pgPool().connect()

        await post.query("BEGIN")
        // TODO update
        if(clean_database){
            //await clearAllTables(feed_id, mysql, post) 
        }

        let route_agency_map = {}
        let shape_route_map = {}

        // get a key map of timezones
        let timezones = await com.getTimzoneMap(post);

        let main_agency_id = await updateAgency(feed_id, post, timezones)
        await updateRoutes(feed_id, post, route_agency_map, main_agency_id)
        await updateStops(feed_id, post)
        await updateCalendar(feed_id, post, seconds)
        //await updateTrips(feed_id, post, seconds, shape_route_map, route_agency_map)
        //await updateShapes(feed_id, post, shape_route_map, route_agency_map)
        //await updateTripStops(feed_id, mysql)

        let setUpdated = `UPDATE ${STATIC_FEED_TABLE} 
        SET last_updated = ${seconds} 
        WHERE id = ${feed_id}`

        //await mysql.query(setUpdated)

        await post.query("ROLLBACK")
    } catch(e) {
        console.error(e)
        if(post) await post.query("ROLLBACK")
    }
    finally{
        if(post) post.release()
    }

}

// ------------ PARSE AND ADD To DB HELPER

/**
 * 
 * @param {int} feed_id 
 * @param {Pool} mysql 
 */
async function updateAgency(feed_id, post, timezones){
    let agency = await com.getGTFSFile(feed_id, "agency.txt")
    let posValues; 
    let main_agency_id = "1"
    let row_count = 1;
    if(!agency){
        posValues = [feed_id, main_agency_id, null]
    }
    else {
        [posValues, main_agency_id, row_count] = dp.parseAgency(feed_id, agency, timezones);
    }

    /// postgres parse

    let pquery = `
        INSERT INTO static_agency
        (static_feed_id, id, name)
        VALUES ${db.pgPlaceholder(row_count, 3)}
        ON CONFLICT (static_feed_id, id)
        DO UPDATE SET
            name = EXCLUDED.name
    `

    await post.query(pquery, posValues)
    return main_agency_id;
}

async function updateRoutes(feed_id, pg, route_agency_map, main_agency_id){
    // get the file
    let routes = await com.getGTFSFile(feed_id, "routes.txt")

    // get parsed
    let routesValues = dp.parseRoutes(feed_id, routes, route_agency_map, main_agency_id);
    let routessql = `INSERT INTO route
        (static_feed_id, id, static_agency_id, type, short_name, long_name, color, color_text)
        VALUES ${db.pgPlaceholder(routesValues.length, routesValues[0].length)}
        ON CONFLICT (static_feed_id, id)
        DO UPDATE SET
            short_name = EXCLUDED.short_name,
            long_name = EXCLUDED.long_name,
            static_agency_id = EXCLUDED.static_agency_id,
            type = EXCLUDED.type,
            color = EXCLUDED.color,
            color_text = EXCLUDED.color_text;
        `
    // mysql query
    await pg.query(routessql, routesValues.flat())
}


/**
 * Update the calendar for agency
 * @param {integer} agency_id id of agency
 * @param {Pool} pg postgres
 */
async function updateCalendar(feed_id, pg, seconds){
    // create set
    let sid_set = new Set()

    let calendar = await com.getGTFSFile(feed_id, "calendar.txt");
    let calendarDates = await com.getGTFSFile(feed_id, "calendar_dates.txt");
    let calendarValues = null;
    let calendarDatesValues = null

    if(calendar){
        calendarValues = dp.parseCalendar(feed_id, calendar, sid_set);
    }
    if(calendarDates){
        calendarDatesValues = dp.parseCalendarDates(feed_id, calendarDates, sid_set);
    }

    try{
        if(calendar || calendarDates){
            let values = dp.getAllServiceIDs(feed_id, calendar, calendarDates, seconds, sid_set)
            let mysql = `INSERT INTO service
            (static_feed_id, id, last_updated)
            VALUES ${db.pgPlaceholder(values.length, values[0].length)}
            ON CONFLICT (static_feed_id, id)
            DO UPDATE SET
                last_updated = EXCLUDED.last_updated
                `                
            await pg.query(mysql, values.flat)
        }
    } 
    catch(e){
        console.error(e)
    }

    if(calendar){
        if(!calendarValues.length) {return}
        let calendarSQL = `INSERT INTO ${STATIC_CALENDAR_TABLE} 
            (static_feed_id, service_id, monday, tuesday, wednesday, thursday, friday, saturday, sunday, start, end)
            VALUES ${db.pgPlaceholder(calendarDatesValues.length, calendarDatesValues[0].length)} 
            ON CONFLICT (static_feed_id, service_id)
            DO UPDATE SET
                monday = EXCLUDED.monday,
                tuesday = EXCLUDED.tuesday,
                wednesday = EXCLUDED.wednesday,
                thursday = EXCLUDED.thursday,
                friday = EXCLUDED.friday,
                saturday = EXCLUDED.saturday,
                sunday = EXCLUDED.sunday,
                start = EXCLUDED.start,
                end = EXCLUDED.end
                `
                
        await pg.query(calendarSQL, calendarValues.flat)
    }
    

    // try get and parse calendar
    if(calendarDates){
        let calendarDatesSQL = `INSERT INTO ${STATIC_CALENDAR_DATES_TABLE} 
            (static_feed_id, service_id, date, exception_type)
            VALUES ${db.pgPlaceholder(calendarDatesValues.length, calendarDatesValues[0].length)}
            ON CONFLICT (static_feed_id, service_id)
            DO UPDATE SET
                exception_type = EXCLUDED.exception_type,
                date = EXCLUDED.date
                `

        if(calendarDatesValues.length){await pg.query(calendarDatesSQL, calendarDatesValues.flat)}
    }
}

/**
 * update trips table
 * @param {integer} agency_id id
 * @param {mysql} clients musql pool
 * @param {int} seconds time of latest updated
 */
async function updateTrips(feed_id, clients, seconds, shape_route_map, route_agency_map) {
    // get csv
    let trips = await com.getGTFSFile(feed_id, "trips.txt")
    let tripsValues = dp.parseTrips(feed_id, trips, seconds,shape_route_map, route_agency_map);
    let tripsSQL = `INSERT INTO ${STATIC_TRIPS_TABLE} 
        (static_feed_id,trip_id, route_id, service_id, block_id, shape_id, headsign, last_updated)
        VALUES ? 
        ON CONFLICT (static_feed_id,trip_id)
        DO UPDATE SET
            block_id = EXCLUDED.block_id),
            route_id = EXCLUDED.route_id),
            headsign = EXCLUDED.headsign),
            shape_id = EXCLUDED.shape_id),
            service_id = EXCLUDED.service_id),
            last_updated = EXCLUDED.last_updated)   `
    await clients.query(tripsSQL, [tripsValues])
}

/**
 * update trip stops
 * @param {integer} agency_id i
 * @param {mysql} clients mysql pool
 */
async function updateTripStops(feed_id, clients, set) {
    let tripStops = await com.getGTFSFile(feed_id, "stop_times.txt")
    let [tripStopsValues, tripTimesData] = dp.parseTripStops(feed_id, tripStops, set);
    const tripStopsSQL = `INSERT INTO ${STATIC_TRIP_STOPS_TABLE} 
        (static_feed_id, trip_id, sequence, stop_id, arrival, departure, stop_headsign)
        VALUES ? 
        ON DUPLICATE KEY UPDATE
            stop_id = EXCLUDED.stop_id),
            arrival = EXCLUDED.arrival),
            departure = EXCLUDED.departure),
            stop_headsign = EXCLUDED.stop_headsign)`
     
    // so large, to be done in chunks for memory
    const CHUNK_SIZE = 1000;

    for (let i = 0; i < tripStopsValues.length; i += CHUNK_SIZE) {
        const chunk = tripStopsValues.slice(i, i + CHUNK_SIZE);
        await clients.query(tripStopsSQL, [chunk]);
    }

    const startendQuery = `INSERT INTO ${STATIC_TRIPS_TABLE}
        (static_feed_id, trip_id, start_time, end_time, headsign)
        VALUES ?
        ON DUPLICATE KEY UPDATE
            start_time = EXCLUDED.start_time),
            end_time = EXCLUDED.end_time),
            headsign = COALESCE(EXCLUDED.headsign), headsign);
            
            `
            
    for (let i = 0; i < tripTimesData.length; i += CHUNK_SIZE) {
        const chunk = tripTimesData.slice(i, i + CHUNK_SIZE);
        await clients.query(startendQuery, [chunk]);
    }
}


/**
 * Update stops from csv
 * @param {integer} agency_id agency id
 * @param {postgres} clientp pool
 */
async function updateStops(feed_id, clientp) {
    let stops = await com.getGTFSFile(feed_id, "stops.txt");
    let stopData = dp.parseStops(feed_id, stops);
    try{
        const CHUNK_SIZE = 500;
        const CONSTMULT = 8;

        //upload postgres
        for (let i = 0; i < stopData.length; i += (CHUNK_SIZE * CONSTMULT)) {
            const chunk = stopData.slice((i), i + (CHUNK_SIZE * CONSTMULT));
            if(!chunk.length) continue;
            let arr = []

            let p = 1;
            for(let j = 0; j < (chunk.length)/ CONSTMULT; j++){
                arr.push(`($${p++}, $${p++},ST_SetSRID(ST_MakePoint($${p++}, $${p++}), 4326), $${p++},$${p++},$${p++},$${p++})`)
            }

            const sql = `
                INSERT INTO stop (static_feed_id, id, geom, name, code, parent, timezone)
                VALUES ${arr.join(",")}
                ON CONFLICT (static_feed_id, id)
                DO UPDATE SET
                    geom = EXCLUDED.geom,
                    timezone = EXCLUDED.timezone,
                    name = EXCLUDED.name,
                    code = EXCLUDED.code,
                    parent = EXCLUDED.parent
                `;
            await clientp.query(sql, chunk);
        }
    }
    catch(e){
        console.error(e)
    }
}

/**
 * Update shapes from csv
 * @param {integer} agency_id id
 * @param {postgres} clientp postgres client
 */
async function updateShapes(feed_id, clientp, shape_route_map, route_agency_map){
    let shapes = await com.getGTFSFile(feed_id, "shapes.txt");

    let [shapesData, shapesValues] = dp.parseShapes(feed_id, shapes, shape_route_map, route_agency_map);

    if(!shapesData.length) {return}
    const shapessql = `
        INSERT INTO ${STATIC_SHAPES} (static_feed_id, shape_id, geom, static_agency_id)
        VALUES ${shapesValues.join(',')}
        ON CONFLICT (static_feed_id, shape_id)
        DO UPDATE SET
            geom = EXCLUDED.geom
        `;
    try{
        await clientp.query(shapessql, shapesData)
    }catch(e){
        throw("Shapes error with feed", feed_id, e)
    }
}


/**
 * wipe all tables for agency
 * @param {integer} agency_id id
 * @param {sql} clients mysql pool
 * @param {post} clientp postgres pool
 */
async function clearAllTables(feed_id, clients, clientp){
    // mysql
    await clients.query(`DELETE FROM ${STATIC_TRIP_STOPS_TABLE} WHERE static_feed_id = ?`, [feed_id]);
    await clients.query(`DELETE FROM ${STATIC_TRIPS_TABLE} WHERE static_feed_id = ?`, [feed_id]);
    await clients.query(`DELETE FROM ${STATIC_CALENDAR_DATES_TABLE} WHERE static_feed_id = ?`, [feed_id]);
    await clients.query(`DELETE FROM ${STATIC_CALENDAR_TABLE} WHERE static_feed_id = ?`, [feed_id]);
    await clients.query(`DELETE FROM ${STATIC_SERVICE_IDS_TABLE} WHERE static_feed_id = ?`, [feed_id]);
    await clients.query(`DELETE FROM ${STATIC_ROUTES_TABLE} WHERE static_feed_id = ?`, [feed_id]);
    await clients.query(`DELETE FROM ${STATIC_STOPS_TABLE} WHERE static_feed_id = ?`, [feed_id]);

    // postgres
    await clientp.query(`DELETE FROM ${STATIC_STOPS_TABLE} WHERE static_feed_id = $1;`, [feed_id]);
    await clientp.query(`DELETE FROM ${STATIC_SHAPES} WHERE static_feed_id = $1;`, [feed_id]);
}

// ------------------- get agines from the text ------------------------
async function getStaticAgenciesFromFeed(link){
    let dir = `./gtfs/temp`
    try{
        await downloadUnzipFeed("temp",dir,link)
        //console.log("file")
    } catch(e) {
        console.error("agency"  ,e);
    }

    let agency = await com.getGTFSFile("temp", "agency.txt")
   
    if(!agency){
        
        return [];
    }
    let d = dp.getStaticAgencies(agency);
    return d
}

//---------------- FEED stuff ----------------------
/**
 * download and parse
 * @param {integer} feed_id 
 * @param {string} dir 
 * @param {string} static_link 
 * @returns booloean if error
 */
async function downloadUnzipFeed(feed, dir){
    let feed_id = feed.id
    // if something exists
    if(fs.existsSync(dir)){
        fs.rmSync(dir, {recursive : true, force: true}, (err) => {console.error(e)})
    }

    // make dir in not existing
    fs.mkdirSync(dir);
    const file = fs.createWriteStream(dir+"/gtfs.zip");

    // try to download file
    try{
        if(feed_id == 64 || feed_id == 65){
            await downloadFeedNJT(feed, file)
        } else {
            await downloadFeed(feed, file);
        }
    }
    // return null if error
    catch(e){
        throw new Error("File could not be downloaded for: "+ feed_id + "\n" + e)
        //console.error(static_link, "could not be downloaded!\n", e); return null;
    }

    // upzip file 
    // extract contents
    try{
        await unzip(dir, "/gtfs.zip");
    }catch(e){
        // return null if error
        throw new Error("File could not be unzipped for: " + feed_id + "\n" + e)
        //console.error(agency_id, "could not unzip\n", e); return 
    }
        
}
async function downloadFeed(feed, file_end){
    try{
        const response = await axios({
            method: "GET",
            url: feed.url,
            responseType: 'stream',
            headers: {
                'User-Agent': 'Mozilla/5.0'
            }
            //'User-Agent': 'Levi-TransitData/1.0 (contact: leviinterianuc@gmail.com)'
        })

        response.data.pipe(file_end);
        return new Promise((res, rej) => {
            file_end.on('finish', res);
            file_end.on('error', rej);
        });
    }catch(e){
        console.log(e.response?.status);
        console.log(e.response?.statusText);
        throw e;
    }
}

async function downloadFeedNJT(feed, file_end){
    try{

        let q = `
            SELECT 
                rf.id,
                rfa.token, 
                rfa.auth_link, 
                rfa.valid_auth_link,
                rfa.expires 
            FROM real_feeds rf
            JOIN real_feeds_auth rfa 
                ON rfa.real_feed_id = rf.id
            WHERE rf.parent_static_id = ?
        `
        let [[result]] = await db.getMySql().query(q, [feed.id]);

        const body = new FormData();
	    body.append("token", result.token);

        const response = await fetch(feed.url, {
            method: "POST",
            body, // multipart/form-data
        });

        if (!response.ok) {
		// if intetnal error or timeout or busy
           let stat = response.status;
           let y = await response.json()
            console.log(y)
            throw new Error(`${response.url}: ${response.status} ${response.statusText}\n`);
        }

        const nodeStream = Readable.fromWeb(response.body);

        // Pipe the download stream directly to the file system
        await pipeline(nodeStream, file_end);

    }catch(e){
        console.log(e.response?.status);
        console.log(e.response?.statusText);
        throw e;
    }
}

async function unzip(dir, name) {
    const directory = await unzipper.Open.file(dir + name);
    await directory.extract({path: dir})
}

module.exports = {
    upsertGTFSFeeds,
    upsertGTFSFeed,
    getAgencyFeedAttachment,
    getStaticFeedAttachments,
    getAgencyNoFeedAttachments,
    getStaticAgenciesFromFeed
}