const express = require('express');

const db = require('../db.js');
const s = require('./static_gtfs_main.js');
const real = require('./real_gtfs_main.js');
const com = require("./common.js");

const router = express.Router();

// update elements
const beudRouter = require("./router_be_update.js")
router.use("/ud", beudRouter)

router.get("/agencies", async (req, res )=> {
    let ageQuery = "SELECT * FROM agency ORDER BY id";
    try {
        let o = await db.pgPool().query(ageQuery)
        res.status(200).json(o.rows);
    } catch (e) {
        console.error(e)
        res.status(500).json({status:"error", message: e})
    }
})

router.post('/agency', async (req, res) => {
    let agency = req.body.id

    let query = `
        SELECT * FROM agency a

        LEFT JOIN static_site_agency ssa
        ON a.site_agency_id = ssa.parent_agency_id
        WHERE a.site_agency_id = $1
    `

    try {
        let o = await db.pgPool().query(query, [agency])
        res.status(200).json(o.rows)
    } catch (e) {
        res.status(500).json({status:"error", message: e})
    }
})

router.get('/static_feeds', async (req, res) => {
    let ageQuery = `SELECT * FROM static_feed ORDER BY id`;
    try {
        let o = await db.pgPool().query(ageQuery)
        res.status(200).json(o.rows)
    } catch (e) {
        res.status(500).json({status:"error", message: e})
    }
})

router.get("/static_feeds/attachments", async (req,res) => {
    let static_feeds=await s.getStaticFeedAttachments();
    let available_site_agencies = await s.getAgencyNoFeedAttachments();
    res.json({static_feeds,available_site_agencies})
})

router.get("/real_feeds", async(req, res)=>{
	let ageQuery = `SELECT * FROM real_feed ORDER BY id ASC`;

	try {
        let o = await db.pgPool().query(ageQuery)
        res.status(200).json(o.rows)
    } catch (e) {
        res.status(500).json({status:"error", message: e})
    }
})

router.post("/real_feed", async(req, res)=>{
    const {id} = req.body

    let feed = `SELECT * FROM real_feeds WHERE id = $1`;
    try {
        let o = await db.pgPool().query(feed, [id])
        res.status(200).json(o.rows)
    } catch (e) {
        res.status(500).json({status:"error", message: e})
    }
})

router.get("/avaiable_feeds/:feed", async (req, res) => {
    let feed = req.params.feed;
    if(feed == "agencies") {
        let query = `
            SELECT a.agency_id, a.code FROM agency a

            LEFT JOIN static_site_agency ssa
            ON a.id = ssa.static_agency_id
            WHERE ssa.static_agency_id IS NULL
            ORDER BY a.id ASC
        `

        let d=await db.pgPool().query(query)
        const cont = {};
        for(const r of d.rows){
            cont[r.agency_id] = r.code
        }
        res.json(cont)
    }
    else if(feed=="real"){
        let query = `
            SELECT rf.id, rf.type FROM real_feed rf

            WHERE rf.parent_static_id IS NULL
            ORDER BY rf.id ASC
        `

        let d=await db.pgPool().query(query)
        const cont = {};
        for(const r of d.rows){
            cont[r.id] = r.type
        }
        res.json(cont)
    }
    else if(feed == "static"){
        let query = `
            SELECT sf.id, sf.mdb FROM static_feed sf
            LEFT JOIN real_feed rf
                ON rf.parent_static_id = sf.id
            WHERE rf.parent_static_id IS NULL
            ORDER BY sf.id ASC
        `

        let d=await db.pgPool().query(query)
        const cont = {};
        for(const r of d.rows){
            cont[r.id] = r.mdb
        }
        res.json(cont)
    }
    else if(feed == "static_agencies"){
        let query = `
            SELECT ssa.static_feed_id, ssa.static_agency_id FROM static_site_agency ssa
            LEFT JOIN real_feed rf
                ON rf.parent_static_id = ssa.static_feed_id
                AND rf.parent_static_agency_id = ssa.static_agency_id
            WHERE rf.parent_static_id IS NULL
            ORDER BY ssa.static_feed_id ASC
        `

        let d = await db.pgPool().query(query)
        const cont = [];
        for(const r of d.rows){
            cont.push(`${r.static_feed_id}*${r.static_agency_id}`)
        }
        res.json(cont)
    }
    else{
        res.json({status:"err"})
    }
})

router.get("/agencies/attachments", async (req, res)=>{
    let query = `
        SELECT * FROM agencies a

        LEFT JOIN static_site_agency ssa
        ON a.agency_id = ssa.parent_agency_id
    `

    let [d]=await db.getMySql().query(query)

    res.json(d)
})

router.post("/routes", async(req, res)=>{
    const ide = req.body.agency_id;
    console.log("ide")
    let ageQuery = `SELECT * FROM routes WHERE agency_id = ${ide}`;

    let o = await db.getMySql().query(ageQuery)
    res.json(o)
})

router.post("/vehicles", async(req, res)=>{
    const ide = req.body.agency_id;
    
    let ageQuery = `SELECT * FROM vehicle_positions WHERE agency_id = ${ide}`;

    let o = await db.getPost().query(ageQuery)
    res.json(o)
})
router.post("/agencyComplete", async(req, res)=>{
    const agency_id = req.body.agency_id;
    
    let agencyMain = `SELECT * FROM agencies WHERE agency_id = ${agency_id};`
    let agencyReal = `SELECT * FROM agency_real_feed WHERE agency_id = ${agency_id};`
    let agencyStatic = `SELECT * FROM agency_static_feeds WHERE agency_id = ${agency_id};`
    let agencySpec = `SELECT * FROM agency_spec WHERE agency_id = ${agency_id};`

    let ageQuery = `SELECT * FROM agencies main 
                    INNER JOIN agency_spec ags ON ags.agency_id = main.agency_id
                    RIGHT JOIN agency_real_feed arf ON arf.agency_id = main.agency_id
                    WHERE main.agency_id = ?`;

    let mysql;

    let main;
    let real;
    let stati;
    let spec;

    let final;
    try{
        // open connection
        mysql = await db.getClient("s");

        // get data
        [[main]] = await mysql.query(agencyMain);
        [[real]] = await mysql.query(agencyReal);
        [[stati]] = await mysql.query(agencyStatic);
        [[spec]] = await mysql.query(agencySpec);

        //clean and pack data
        delete real.agency_id;
        delete stati.agency_id;
        delete spec.agency_id;

        final = {
            main,
            real,
            static: stati,
            spec
        }
    }
    catch(e){
        console.error(e)
    }
    finally{
        if (mysql) mysql.release()
    }
    //let o = await db.getMySql().query(ageQuery, [ide])
    res.json(final)
})
router.post("/vehicle_positions", async (req, res)=>{
    const agency_id = req.body.agency_id;

    const query = `
        SELECT
            agency_id,
            feed_index,
            trip_id,
            vehicle_id,
            bearing,
            start_date,
            ST_X(geom) AS lon,
            ST_Y(geom) AS lat
        FROM vehicle_positions
        WHERE agency_id = $1
    `;
    let result
    try{
        result = await db.getPost().query(query, [agency_id]);
        
    }
    catch(e){
        console.error(e);
        return res.status(500).send('Tile error');
    }

    // FINAL JSON	
    let returnJson = {
        vehicles: result.rows,
        trips : null
    }

    // if data was recieved
    if (!result) {return res.json(returnJson)};

    // get trip_ids
    let trips_set = new Set()
    for(const row of result.rows){
        if(row.trip_id != null){
            let o = row.agency_id+ "*" +row.trip_id
            trips_set.add(o);
        }
    }

    // get trip data
    if(trips_set.size){
        let pairs = []
        for(const key of trips_set){
            const [agency_id, trip_id] = key.split("*");
            pairs.push([Number(agency_id), trip_id]);
        }

        const placeholders = pairs.map(() => "(?, ?)").join(",");
        const values = pairs.flat();

        let mysql;
        try{
            const [tripRows] = await db.getMySql().query(`
            SELECT 
                t.agency_id, 
                t.trip_id, 
                t.route_id, 
                t.block_id,
                t.shape_id,
                t.headsign,
                t.start_time,
                t.end_time,
                r.short_name, 
                r.long_name,
                r.type,
                r.color,
                r.color_text
            FROM trips t
            JOIN routes r
            ON t.agency_id = r.agency_id
            AND t.route_id = r.route_id
            WHERE (t.agency_id, t.trip_id) IN (${placeholders})
            ORDER BY t.trip_id;
            `, values);
            returnJson.trips = tripRows
        }
        catch(e){
            console.log("Vehicle Posisiton Error\n",e)
        }
    }
    res.json(returnJson);
})
router.get("/nextAgencyID", async (req, res)=>{

    const query = `SELECT MAX(agency_id) FROM agencies; `;
    let result;
    try{
        [[result]] = await db.getMySql().query(query);
        result = (Number(result["MAX(agency_id)"]) + 1);
    }
    catch(e){
        console.error(e);
        return res.status(500).send('Tile error');
    }
    res.json(result);
})
router.get("/codeexists/:code", async(req, res) => {
    const agency_code = req.params.code;
    const query = `SELECT EXISTS(SELECT 1 FROM agencies WHERE code = '${agency_code}') AS row_exists;`

    let [[result]] = await db.getMySql().query(query);

    res.json(result.row_exists)
})
router.post("/getGTFSRTData", async (req, res)=>{

    let data = await com.getFetchData(req.body);
    if(!data){
        res.status(500).json([])
        return;
    }
    res.json(data)
})
router.get("/getGTFSRTData/:feed_id/:type", async (req, res)=>{
    const {feed_id, type} = req.params;

    let q = `
        SELECT 
            rf.type, 
            rf.${type} AS link, 
            rfa.token, 
            rfa.auth_link, 
            rfa.valid_auth_link,
            rfa.expires 
        FROM real_feeds rf
        LEFT JOIN real_feeds_auth rfa 
            ON rfa.real_feed_id = rf.id
        WHERE rf.id = ?;
    `

    let [[feed]] = await db.getMySql().query(q, [feed_id])

    let y = await com.getFetchData(feed)

    res.json(y)
})
router.get("/getMapLocations", async (req, res)=>{
    let query = "SELECT * FROM map_locations;"
    let [d] = await db.getMySql().query(query)
    res.json(d)
})

router.get("/stops/:agency_id/:z/:x/:y.pbf", async (req, res)=>{
    const z = Number(req.params.z);
    const x = Number(req.params.x);
    const y = Number(req.params.y);
    const agency_id = req.params.agency_id;

    const sql = `
        SELECT ST_AsMVT(tile, 'stops', 4096, 'geom') AS mvt
        FROM (
            SELECT
                stop_id,
                agency_id,
                name,
                ST_AsMVTGeom(
                    ST_Transform(geom, 3857),
                    ST_TileEnvelope($1, $2, $3),
                    4096,
                    512,
                    true
                ) AS geom
            FROM stops
            WHERE geom && ST_Transform(
                ST_TileEnvelope($1, $2, $3),
                4326
            )
            AND agency_id = ${agency_id}
        ) AS tile;
    `;
    let result; /// final result
    try {
        // open client
        const seconds = Date.now();
        //console.time("stops-query" + seconds);
        const { rows } = await db.getPost().query(sql, [z, x, y]);
        //console.timeEnd("stops-query" + seconds);
        result = rows[0].mvt;

    } catch (err) {
        console.error(err);
        res.status(500).send('Tile error');
    }

    // return no data
    if (!result) {
        return res.status(204).end();
    }

    // return
    res.set('Content-Type', 'application/x-protobuf');
    res.set('Cache-Control', 'public, max-age=3600');
    res.status(200).send(result || Buffer.alloc(0));
})
router.get("/shapes/:agency_id/:z/:x/:y.pbf", async (req, res) => {
    const { agency_id, z, x, y } = req.params;

    let client = null;
    try {
        const query = `
        WITH tile AS (
            SELECT ST_TileEnvelope($1, $2, $3) AS geom
        )
        SELECT ST_AsMVT(mvtgeom, 'shapes', 4096, 'geom') AS tile
        FROM (
            SELECT
            agency_id,
            shape_id,
            ST_AsMVTGeom(
                ST_Transform(s.geom, 3857),
                tile.geom,
                4096,
                64,
                true
            ) AS geom
            FROM shapes s, tile
            WHERE ST_Intersects(
            s.geom,
            ST_Transform(tile.geom, 4326)
            )
            AND agency_id = ${agency_id}
        ) AS mvtgeom;
        `;

        const { rows } = await db.getPost().query(query, [z, x, y]);

        res.setHeader('Content-Type', 'application/x-protobuf');
        res.send(rows[0].tile);

    } catch (err) {
        console.error(err);
        res.status(500).send('Tile generation failed');
    }
    finally {
        if(client) client.release()

    }
})
router.get("/polygon/:agency_id", async (req, res) => {
    const agency_id = req.params.agency_id;

    const query = `
            SELECT
                agency_id,
                ST_AsGeoJSON(geom)::json AS geometry
            FROM agency_polygon
            WHERE agency_id = $1
        `;
    let o = await db.getPost().query(query, [agency_id])

    if(!o.rows.length){res.json(null); return}
    let resilt = o.rows[0];
    res.json(resilt)
})
router.get("/rtTimes", (req, res) => {
    let o = real.getRTParseTimes();
    console.log(o)
    res.json(o)
})

router.get("/timezones", async (req, res)=>{
    let query = `SELECT id, name FROM timezone`

    try {
        let d = (await db.pgPool().query(query)).rows;
        res.status(200).json(d);
    } catch (e) {
        res.status(500).json({status:"error", message: e})
    }
})

module.exports = router;