const db = require('../db.js');
const com = require('./common.js');

isDataUpdating = false // boolean if data is updating

const REAL_FEED_TABLE = "real_feed"


//************************************************
//*                  MAIN RUNS                   *
//************************************************


//-------------------Mobillity DB---------------------------------


// ++++++++++++++++ UDPATE DB ++++++++++++++++++++++

/**
 * Update service id's when it's a new day
 * Shifts data up then adds day 3
 * @returns if error or no need idk
 */
async function updateUpcommingSIDs(){
    let client;
    let updateList = []
    let updatedTimezones = [];
    try{
        client = await db.pgPool().connect();

        // get list of IANA times
        let my = `SELECT id, name AS timezone, weekday FROM timezone`;
        let zones = await client.query(my);

        // for each check if it's a new day;
        for(let zone of zones.rows) {
            let wday = com.getRegionWeekday(zone.timezone)
            
            if(zone.weekday != wday) {
                let z = zone.id;
                updateList.push([z, com.getRegionDate(z), com.getRegionWeekday(z)])
                updatedTimezones.push(z)
            }
        }

        // update for new regions
        let udpate = `INSERT INTO timezone (id, day, weekday) VALUES ${db.pgPlaceholder(updateList.length, updateList[0].length)}
                        ON CONFLICT (id) DO UPDATE SET
                            weekday= VALUES(weekday),
                            day = VALUES(day)
            `
        // end if there is nothing to update
        if(updateList.length) { 
            await client.query(udpate, updateList.flat());
        }
    }
    catch(e)
    {
        console.error('update upcomming error\n', e, new Date())
    }
    finally {
        if(client) client.release()
    }

    for(let updatedZone of updatedTimezones){
        console.log(updatedZone)
        await updateTimezoneDates(updatedZone)
    }
}

async function addTimezone(timezone){
    console.log('added sone', timezone)
    let sql = `INSERT INTO timezone_day (timezone, day, weekday)
    VALUES ($1,$2,$3);`

    let data = [timezone, com.getRegionDate(timezone, 0), com.getRegionWeekday(timezone, 0)]

    await db.getMySql().query(sql, data)
}

/**
 * update/shift data for all agencies in this timezone
 * @param {string} zone timezone to update
 */
async function updateTimezoneDates(zone) {
    let client;
    try {
        client = await db.pgPool().connect();

        // update a zone;
        let feedsq = `SELECT DISTINCT sa.static_feed_id AS id FROM static_agency sa
                    WHERE sa.timezone_id = $1`
        // calc the day
        let pasadoManana = com.getRegionDate(zone, 2)
        let pasadoMananaDay = com.getRegionWeekday(zone, 2)
        // get data
        let feeds = (await client.query(feedsq, [zone])).rows

        // loop over to just get ids
        let udpate_ids = []
        for (const row of feeds) {
            udpate_ids.push(row.id);
        }

        // perform the shift and update
        let shiftSql = `
        UPDATE upcomming_service 
        SET days_from_today = days_from_today - 1 WHERE static_feed_id IN ${db.pgPlaceholder(udpate_ids.length, udpate_ids[0].length)};`
        let deleteSQL = `DELETE FROM upcomming_service WHERE days_from_today < -1 AND static_feed_id static_feed_id IN ${db.pgPlaceholder(udpate_ids.length, udpate_ids[0].length)};`

        await client.query(shiftSql, udpate_ids)
        await client.query(deleteSQL, udpate_ids)

        // set new data for new day
        // get the service ids
        let sendServiceIds = []
        for (const feed_id of udpate_ids) {
            let twodaySId = await getDBServiceIds(client,feed_id, pasadoManana, pasadoMananaDay);
            for (let twoRow of twodaySId) {
                sendServiceIds.push([feed_id, 2, twoRow.service_id, pasadoManana])
            }
        }

        let addSmq = `INSERT INTO upcomming_service (static_feed_id, days_from_today, service_id, day) 
        VALUES ${db.pgPlaceholder(sendServiceIds,length, sendServiceIds[0].length)}`
        if(sendServiceIds.length) {await client.query(addSmq, sendServiceIds.flat());}

        // for (let feed of feeds) {
        //     //console.log(agency)
        //     let shiftSql = `
        //     UPDATE upcomming_service 
        //     SET days_from_today = days_from_today - 1 WHERE static_feed_id = $1;`
        //     let deleteSQL = `DELETE FROM upcomming_service_ids WHERE days_from_today < 0 AND static_feed_id = $1;`

        //     await client.query(shiftSql, [feed.id])
        //     await client.query(deleteSQL, [feed.id])

        //     // calc 2 days from now
        //     let sendServiceIds = []
        //     let twodaySId = await getDBServiceIds(client,feed_id, pasadoManana, pasadoMananaDay);
        //     for (let twoRow of twodaySId) {
        //         sendServiceIds.push([feed.id, 2, twoRow.service_id, pasadoManana])
        //     }

        //     let addSmq = `INSERT INTO upcomming_service_ids (static_feed_id, days_from_today, service_id, day) VALUES ?`
        //     if(sendServiceIds.length) {await client.query(addSmq, [sendServiceIds]);}
        // }
    }
    catch(e) {
        console.log(`timezone update error ${zone} \n`, e,)
    }
    finally {
        if (client) client.release()
    }
}


/**
 * Update all agencies with new data
 */
async function updateAllUpcommingSIDs(){

    let my = `SELECT timezone, weekday FROM timezone_day`;
    let [zones] = await db.getMySql().query(my);
    console.log(zones)
    for(let zone of zones){
        await setTimezoneDates(zone.timezone)
    }
}
/**
 * Update upcomming zervice at a timezone
 * Used to reset upcomming data
 * @param {string} timezone 
 */
async function setTimezoneDates(zone) {
    let client;
    try {
        client = await db.getClient("s");

            // bc it breakes Intl
        let zonei = `${zone}`
        // update a zone;
        let sqlagencies = `
                SELECT DISTINCT sa.static_feed_id AS id FROM static_agency sa
                    
                WHERE sa.timezone = '${zonei}'

                `
        let [feeds] = await client.query(sqlagencies);

        // calculate upcomming dates
        let today = com.getRegionDate(zone, 0)
        let tomorrow = com.getRegionDate(zone, 1)
        let pasadoManana = com.getRegionDate(zone, 2)
        let todayday = com.getRegionWeekday(zone, 0)
        let tomorrowDay = com.getRegionWeekday(zone, 1)
        let pasadoMananaDay = com.getRegionWeekday(zone, 2)

        // iter each agency
        for(let o = 0; o < feeds.length; o++){
            let feed = feeds[o];
            
            let sendServiceIds = []
            let todaySId = await getDBServiceIds(client,feed, today, todayday);
            for(let todayRow of todaySId){
                sendServiceIds.push([feed.id, 0, todayRow.service_id, today])
            }

            let tomorrowSId = await getDBServiceIds(client,feed, tomorrow, tomorrowDay);
            for(let tomRow of tomorrowSId){
                sendServiceIds.push([feed.id, 1, tomRow.service_id, tomorrow])
            }
            let twodaySId = await getDBServiceIds(client,feed, pasadoManana, pasadoMananaDay);
            //console.log(twodaySId)
            for(let twoRow of twodaySId){
                sendServiceIds.push([feed.id, 2, twoRow.service_id, pasadoManana])
            }

            let deleteSQL = `DELETE FROM upcomming_service_ids WHERE static_feed_id = ${feed.id}`; 
            let mysqlToday = `INSERT INTO upcomming_service_ids (static_feed_id, days_from_today, service_id, day) VALUES ?`

            if(sendServiceIds.length){
                await client.query(deleteSQL);
                await client.query(mysqlToday, [sendServiceIds])
            }
            else{
                //console.error(feed.id, "has no data!", new Date())
            }

            //console.log(service_ids, aID)
        }
    }
    catch(e) {
        console.error(e)
    }   
    finally {
        if(client) client.release()
    }

}


async function setTimezoneDays(){
    let client = await db.getClient("s");
    let sql = `SELECT DISTINCT timezone FROM agencies;`

    let [timezones] = await client.query(sql);

    let times = []
    for(const zone of timezones){
        const timezone = zone.timezone;
        // get the day in int

        times.push([timezone, com.getRegionDate(timezone, 0), com.getRegionWeekday(timezone, 0)]);
    }

    let mysqls = `
        INSERT INTO timezone_day (timezone, day, weekday) VALUES ?
            ON DUPLICATE KEY UPDATE
                day = VALUES(day),
                weekday = VALUES(weekday);
    `
    await client.query(mysqls, [times])
    client.release();
}

// get services ids of agency
async function getDBServiceIds(client, aID, day, weekday){
    let datesSQL = 
    `SELECT DISTINCT s.service_id
    FROM (
        SELECT c.service_id
        FROM calendar c
        WHERE c.static_feed_id = ${aID}
        AND c.start <= ${day}
        AND c.end >= ${day}
        AND c.${weekday} = 1

        UNION

        SELECT cd.service_id
        FROM calendar_dates cd
        WHERE cd.static_feed_id = ${aID}
        AND cd.date = ${day}
        AND cd.exception_type = 1
    ) s
    LEFT JOIN calendar_dates cd2
        ON cd2.service_id = s.service_id
        AND cd2.static_feed_id = ${aID}
        AND cd2.date = ${day}
        AND cd2.exception_type = 2
    WHERE cd2.service_id IS NULL;
    `

    let [service_ids] = await client.query(datesSQL);

    return service_ids
}

/**
 * Update the database info with current epoch time in seconds
 * @param {Pool} client 
 */
async function updateDBlast(client, seconds){
    // update db
    let mysql = `UPDATE database_info SET last_updated = ${seconds}
                ORDER BY db_timezone ASC
                LIMIT 1;            
    `
    await client.query(mysql)
}

async function getTimezones(){
    let query = `
        SELECT DISTINCT timezone FROM timezone_day;
    `
    let [o] = await db.getMySql().query(query)
    return o;
}

const getCodeExists = async (code) => {
    const query = `SELECT EXISTS(SELECT 1 FROM agencies WHERE code = '${code}') AS row_exists;`

    let [[result]] = await db.getMySql().query(query);

    return {result: result.row_exists, code: code}
}

const insertAgencies = async (data) => {
    let container = []
    for(const row of data){
        container.push([
            row.code,
            row.title, 
            row.title_short, 
            row.country,
            row.region,
            row.timezone,
            row.color,
            row.color_text,
            row.mdb,
            row.tl,
            row.comments]
        )
    }

    let query = `
        INSERT INTO agencies (code, 
            title, 
            title_short, 
            country, 
            region,
            timezone,
            color,
            color_text,
            mdb,
            tl,
            comments
        )
        VALUES ?
    `
    let mysql = await db.getClient('s')
    await mysql.query(query, [container])
    mysql.release()
}

const updateMySQLToPost = async () =>{
    let mysqlQuery = `
        SELECT id, parent_static_id, parent_static_agency_id, type, display_feed, display_type FROM real_feeds;
    `

    let [feed_infos] = await db.getMySql().query(mysqlQuery)
    //console.log(feed_infos)
    let container =[];
    let txt = []
    let i = 1;
    for(const row  of feed_infos){
        let {id, parent_static_id, parent_static_agency_id, type, display_feed, display_type} = row;

        container.push(id, parent_static_id, parent_static_agency_id, type, display_feed, display_type)
        txt.push(`($${i++},$${i++},$${i++},$${i++},$${i++},$${i++})`)
    }

    const WIDTH = 4;
    let postquery = 
    `
        INSERT INTO ${REAL_FEED_TABLE} (id, parent_static_id, parent_static_agency_id, type, display_feed, display_type)
        VALUES ${txt.join(',')}
        ON CONFLICT (id)
        DO UPDATE SET
            parent_static_id = EXCLUDED.parent_static_id,
            parent_static_agency_id = EXCLUDED.parent_static_agency_id,
            display_feed = EXCLUDED.display_feed,
            display_type = EXCLUDED.display_type,
            type = EXCLUDED.type
    `
    await db.getPost().query(postquery, container)
}

module.exports = {
    updateMySQLToPost,
    setTimezoneDays,
    updateUpcommingSIDs,
    setTimezoneDates,
    updateAllUpcommingSIDs,
    updateTimezoneDates,
    addTimezone,
    getTimezones,
    getCodeExists,
    insertAgencies
}