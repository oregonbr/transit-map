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
    let ageQuery = `
    SELECT 
        agency.id,
        agency.code,
        agency.title,
        agency.title_short,
        agency.color,
        agency.color_text,
        agency.timezone_id::integer,
        timezone.name AS timezone,
        count(vehicle.*) AS vehicle_count
    FROM agency 
    LEFT JOIN vehicle ON agency.id = vehicle.agency_id
    LEFT JOIN timezone ON timezone.id = agency.timezone_id
    GROUP BY agency.id, timezone.name
    ORDER BY agency.id`;
    try {
        let o = await db.pgPool().query(ageQuery)
        res.status(200).json(o.rows);
    } catch (e) {
        console.error(e)
        res.status(500).json({status:"error", message: e})
    }
})

router.get('/agencies/:type', async (req, res) => {
    let {type} = req.params;

    switch(type) {
        case "code":
            query =  `SELECT id, code, title, title_short FROM agency ORDER BY id ASC;`
            break;
    }

    if (!query) {
        res.status(501).json({status: "notfound", message: `${type.toUpperCase()} is not valid`})
    }

    try {
        let d = await db.pgPool().query(query);
        res.status(200).json(d.rows);
    } catch (e) {
        console.error(e);
        res.status(500).json({status:"error", message: e});
    }
})

router.get("/agency/:id", async (req, res) => {
    let id = Number(req.params.id);
    let query = `SELECT 
        *
    FROM agency 
    WHERE id = $1`

    try {
        let d = await db.pgPool().query(query, [id]);
        res.status(200).json(d.rows[0]);
    } catch (e) {
        console.error(e);
        res.status(500).json({status: "error", message: e});
    }
})

router.get("/agency/:id/vehicles", async (req, res) => {
    let id = Number(req.params.id);
    let query = `
        SELECT vehicle.*, COALESCE(agency.title_short, agency.title) AS agency_title, agency.id AS agency_id FROM vehicle 
        JOIN agency ON agency.id = vehicle.agency_id
        WHERE agency_id = $1 
        ORDER BY CASE WHEN vehicle.label < 'A' THEN lpad(vehicle.label, 32, '0') ELSE vehicle.label END
        `

    try {
        let d = await db.pgPool().query(query, [id]);
        res.status(200).json(d.rows);
    } catch (e) {
        console.error(e);
        res.status(500).json({status: "error", message: e});
    }
})

router.get('/static_feeds', async (req, res) => {
    let query = `
    SELECT 
        sf.*,
        count(route.*) AS route_count,
        count(static_agency.*) AS agency_count
    FROM static_feed sf
    LEFT JOIN route ON route.static_feed_id = sf.id
    LEFT JOIN static_agency ON static_agency.static_feed_id = sf.id
    GROUP BY sf.id
    ORDER BY sf.id ASC
    `

    try {
        let d = await db.pgPool().query(query);
        res.status(200).json(d.rows);
    } catch (e) {
        console.error(e);
        res.status(500).json({status:"error", message, e});
    }
})

router.get("/static_feeds/:type", async (req, res) => {
    let {type} = req.params;

    let query;

    switch (type) {
        case "attachments":
            query = `SELECT 
                    agency.id::integer AS site_agency_id,
                    agency.code AS site_agency_code,
                    agency.color AS site_agency_color,
                    agency.color_text AS site_agency_color_text,
                    COALESCE(title_short, title) AS site_agency_title,
                    sa.static_feed_id::integer, 
                    sa.id AS static_agency_id,
                    sa.name AS static_agency_name
                FROM static_agency sa
                LEFT JOIN static_site_agency ssa ON ssa.static_feed_id = sa.static_feed_id
                    AND ssa.static_agency_id = sa.id
                LEFT JOIN agency ON agency.id = ssa.site_agency_id
                ORDER BY (sa.static_feed_id, sa.id)`
            break;
    }

    if (!query) {
        res.status(501).json({status: "notfound", message: `${type.toUpperCase()} is not valid`})
    }

    try {
        let d = await db.pgPool().query(query);
        res.status(200).json(d.rows);
    } catch (e) {
        console.error(e);
        res.status(500).json({status:"error", message: e});
    }
})

router.get('/real_feeds', async (req, res) => {
    let query = ` SELECT * FROM real_feed ORDER BY id ASC;`;

    try {
        let d = await db.pgPool().query(query);
        res.status(200).json(d.rows);
    } catch (e) {
        console.error(e);
        res.status(500).json({status:"error", message, e});
    }
})

router.get("/real/attachments", async (req, res) => {
    let query = `SELECT 
                    rf.id::integer AS real_feed_id,
                    rf.parent_static_id::integer,
                    rf.parent_static_agency_id
                FROM real_feed rf
                LEFT JOIN static_site_agency ssa ON ssa.static_feed_id = rf.parent_static_id
                    AND ssa.static_agency_id = rf.parent_static_agency_id
                LEFT JOIN static_agency sa ON sa.static_feed_id = ssa.static_feed_id
                    AND sa.id = ssa.static_agency_id
                LEFT JOIN agency ON agency.id = ssa.site_agency_id
                ORDER BY (rf.id)`;
    try {
        let d = await db.pgPool().query(query);
        res.status(200).json(d.rows);
    } catch (e) {
        console.error(e);
        res.status(500).json({status:"error", message: e});
    }
})
router.post("/real/preview/", async (req, res) => {
    // ok I gotta abide to the function *roll eyes*
    const {url, format} = req.body;
    const feed = {type: format, link: url, id:0};
    let data = await com.getFetchData(feed);
    res.status(200).json({status:"ok", data});
})

router.get('/real/:id/vehicles', async (req, res) => {
    const {id} = req.params;

    // sort is from https://stackoverflow.com/questions/4080787/how-do-i-sort-a-varchar-column-in-postgresql-that-contains-words-and-numbers
    let query = `SELECT vp.*, agency.title AS agency_name, vehicle.label AS vehicle_label, vehicle.id AS internal_vehicle_id FROM vehicle_position vp LEFT JOIN vehicle ON vehicle.id = vp.site_vehicle_id LEFT JOIN agency ON agency.id = vehicle.agency_id WHERE real_feed_id = $1 ORDER BY CASE WHEN vp.vehicle_id < 'A' THEN lpad(vp.vehicle_id, 64, '0') ELSE vp.vehicle_id END`

    try {
        let d = (await db.pgPool().query(query, [Number(id)])).rows;
        res.status(200).json(d);
    } catch (e) {
        console.log(e)
        res.status(500).json({status:"error", message: e})
    }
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

// temporatty solution 
router.get('/wss/key', async(req, res) => {
	let o = {key: process.env.WS_KEY}
	res.status(200).json(o);
})

module.exports = router;