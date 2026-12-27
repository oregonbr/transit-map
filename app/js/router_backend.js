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
        count(vehicle.*) AS vehicle_count
    FROM agency 
    LEFT JOIN vehicle ON agency.id = vehicle.agency_id
    GROUP BY agency.id
    ORDER BY agency.id`;
    try {
        let o = await db.pgPool().query(ageQuery)
        res.status(200).json(o.rows);
    } catch (e) {
        console.error(e)
        res.status(500).json({status:"error", message: e})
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