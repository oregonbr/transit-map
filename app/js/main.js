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
        let my = `SELECT id::integer, name, weekday FROM timezone`;
        let zones = await client.query(my);

        // for each check if it's a new day;
        for(let zone of zones.rows) {
            let zone_name = zone.name
            let wday = com.getRegionWeekday(zone_name)
            
            if(zone.weekday != wday) {
                updateList.push([zone_name, Number(com.getRegionDate(zone_name)), com.getRegionWeekday(zone_name)])
                updatedTimezones.push(zone)
            }
        }
        // end if there is nothing to update
        if(updateList.length) { 
            // update for new regions
            let udpate = `INSERT INTO timezone (name, day, weekday) VALUES ${db.pgPlaceholder(updateList.length, updateList[0].length)}
                            ON CONFLICT (name) DO UPDATE SET
                                weekday= EXCLUDED.weekday,
                                day = EXCLUDED.day
            `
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
        let pasadoManana = com.getRegionDate(zone.name, 2)
        let pasadoMananaDay = com.getRegionWeekday(zone.name, 2)
        // get data
        let feeds = (await client.query(feedsq, [zone.id])).rows
        console.log(feeds)

        // if not data return
        if (!feeds.length) return;

        // loop over to just get ids
        let udpate_ids = []
        for (const row of feeds) {
            udpate_ids.push(row.id);
        }

        // perform the shift and update
        let placeholder = db.pgPlaceholder(1, udpate_ids.length);
        let shiftSql = `
        UPDATE upcomming_service 
        SET days_from_today = days_from_today - 1 WHERE static_feed_id IN ${placeholder};`
        let deleteSQL = `DELETE FROM upcomming_service WHERE days_from_today < -1 AND static_feed_id IN ${placeholder};`

        await client.query(shiftSql, udpate_ids)
        await client.query(deleteSQL, udpate_ids)

        // set new data for new day
        // get the service ids
        let sendServiceIds = []
        for (const feed_id of udpate_ids) {
            let twodaySId = await com.getDBServiceIds(client,feed_id, pasadoManana, pasadoMananaDay);
            for (let twoRow of twodaySId) {
                sendServiceIds.push([feed_id, 2, twoRow.id, pasadoManana])
            }
        }

        let addSmq = `INSERT INTO upcomming_service (static_feed_id, days_from_today, service_id, day) 
        VALUES ${db.pgPlaceholder(sendServiceIds.length, sendServiceIds[0].length)}`
        if(sendServiceIds.length) {await client.query(addSmq, sendServiceIds.flat());}


    }
    catch(e) {
        console.error(`timezone update error ${zone} \n`, e,)
    }
    finally {
        if (client) client.release()
    }
}


/**
 * Update all agencies with new data
 */
async function updateAllUpcommingSIDs(){

    let my = `SELECT id, name FROM timezone`;
    let zones = await db.pgPool().query(my);
    for(let zone of zones.rows){
        await setTimezoneDates(zone)
    }
}
/**
 * Update upcomming zervice at a timezone
 * Used to reset upcomming data
 * @param {string} timezone 
 */
async function setTimezoneDates(zone) {
    let zone_id = zone.id;
    let zone_name = zone.name
    let client;
    try {
        client = await db.pgPool().connect();

            // bc it breakes Intl
        // update a zone;
        let sqlagencies = `
                SELECT DISTINCT sa.static_feed_id::integer AS id FROM static_agency sa
                    
                WHERE sa.timezone_id = $1

                `
        // get
        let feeds = (await client.query(sqlagencies, [zone_id])).rows;

        // of there is no data, return
        if (!feeds.length) {return};

        // array the agencies
        let agencies_list = [];
        for (const row of feeds) {
            agencies_list.push(row.id)
        }

        // calculate upcomming dates
        let today = com.getRegionDate(zone_name, 0)
        let tomorrow = com.getRegionDate(zone_name, 1)
        let pasadoManana = com.getRegionDate(zone_name, 2)
        let todayday = com.getRegionWeekday(zone_name, 0)
        let tomorrowDay = com.getRegionWeekday(zone_name, 1)
        let pasadoMananaDay = com.getRegionWeekday(zone_name, 2)

        // iter each agency
        let sendServiceIds = []
        for(const feed_id of agencies_list){
            
            let todaySId = await com.getDBServiceIds(client,feed_id, today, todayday);
            for(let todayRow of todaySId){
                sendServiceIds.push([feed_id, 0, todayRow.id, today])
            }

            let tomorrowSId = await com.getDBServiceIds(client,feed_id, tomorrow, tomorrowDay);
            for(let tomRow of tomorrowSId){
                sendServiceIds.push([feed_id, 1, tomRow.id, tomorrow])
            }
            let twodaySId = await com.getDBServiceIds(client,feed_id, pasadoManana, pasadoMananaDay);
            //console.log(twodaySId)
            for(let twoRow of twodaySId){
                sendServiceIds.push([feed_id, 2, twoRow.id, pasadoManana])
            }
        }

        let deleteSQL = `DELETE FROM upcomming_service WHERE static_feed_id in ${db.pgPlaceholder(1, agencies_list.length)}`; 
        let mysqlToday = `INSERT INTO upcomming_service (static_feed_id, days_from_today, service_id, day) VALUES ${db.pgPlaceholder(sendServiceIds.length, sendServiceIds[0].length)}`

        if(sendServiceIds.length){
            await client.query(deleteSQL, agencies_list);
            await client.query(mysqlToday, sendServiceIds.flat())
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