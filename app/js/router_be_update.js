const express = require('express');
const db = require('../db.js');
const s = require('./static_gtfs_main.js');
const real = require('./real_gtfs_main.js');
const com = require("./common.js");

const router = express.Router();

router.post('/agency/add', async (req, res) => {
    let values = req.body.values;
    let query = `INSERT INTO agency (code, title, title_short, country, region, timezone_id, color, color_text, mdb, tl) VALUES ${db.pgPlaceholder(1, values.length)}`;
    try {
        let y = (await db.pgPool().query(query, values)).rows;
        console.log(y)
        res.status(200).json({status: "ok", message: `Agency added was updated`});
    } catch (e) {
        console.error(e);
        res.status(500).json({status: "error", message: e});
    }  
});

router.post('/agency', async (req, res) => {
    const columns = ["timezone_id"];
    let updateIndex = req.body.updateTable;
    let updateValue = req.body.updateValue;
    let updateId = req.body.updateId;
    let query = `UPDATE agency SET ${columns[updateIndex]} = $1 WHERE id = $2`;
    try {
        await db.pgPool().query(query, [updateValue, updateId]);
        res.status(200).json({status: "ok", message: `Real id: ${updateId} ${columns[updateIndex]} was updated`});
    } catch (e) {
        console.error(e);
        res.status(500).json({status: "error", message: e});
    }   
})

router.post('/agency/vehicles', async (req, res) => {
    const {data} = req.body;

    let query = `INSERT INTO vehicle (agency_id, label, manufacturer, model, length, year, series, color_scheme,fuel, service_type, year_retired, service_status, notes) 
    VALUES ${db.pgPlaceholder(data.length, data[0].length)}
    ON CONFLICT (agency_id, label) DO UPDATE SET
        year_retired = EXCLUDED.year_retired,
        series = EXCLUDED.series,
        color_scheme = EXCLUDED.color_scheme,
        service_status = EXCLUDED.service_status,
        notes = EXCLUDED.notes
        
    `;
    try {
        await db.pgPool().query(query, data.flat());
        res.status(200).json({status: "ok", message: `updating vehicles was updated`});
    } catch (e) {
        console.error(e);
        res.status(500).json({status: "error", message: e});
    }   
})

router.post('/static_feed/parse', async (req, res) =>{
	let id = req.body.static_feed_id
	s.upsertGTFSFeed(id)
	res.json({status:"ok"})
})

router.post('/static_feeds/all', async (req, res) => {
    let {download_new_data, clean_database} = req.body
    s.upsertGTFSFeeds(download_new_data, clean_database)
    res.json({status:"ok"})
})


router.post('/static_feed/attachment', async (req, res)=>{
    let {static_feed_id, static_agency_id, new_site_agency_id} = req.body

    let query = `INSERT INTO static_site_agency 
        (static_feed_id, static_agency_id, site_agency_id)
        VALUES ($1, $2, $3)
        ON CONFLICT (static_feed_id, static_agency_id)
        DO UPDATE SET
            site_agency_id = EXCLUDED.site_agency_id
         `

    try {
        await db.pgPool().query(query, [ static_feed_id, static_agency_id, new_site_agency_id ])
        res.status(200).json({status:"ok"})
    } catch(e) {
        console.error(e)
        res.status(500).json({status:"error", message:e})
    }
})


router.post('/real/attachment', async (req, res) => {
    let {parent_static_id, parent_static_agency_id, update_id} = req.body
    console.log(parent_static_id, parent_static_agency_id, update_id);
    try {

        let query = `UPDATE real_feed SET parent_static_id = $1, parent_static_agency_id = $2
        WHERE id = $3
         `
        await db.pgPool().query(query, [parent_static_id, parent_static_agency_id, update_id]);

        res.status(200).json({status:"ok"})

    } catch(e) {
        console.error(e)
        res.status(500).json({status:"error", message: e})
    }
})

router.post('/real', async (req, res) => {
    const columns = ["vehicles", "trips", "alerts", "other", "update", "display", "format", "display_type", "vehicle_id_setup", "comments"];
    let updateIndex = req.body.updateTable;
    let updateValue = req.body.updateValue;
    let updateId = req.body.updateId;

    let query = `UPDATE real_feed SET ${columns[updateIndex]} = $1 WHERE id = $2`;
    try {
        await db.pgPool().query(query, [updateValue, updateId]);
        res.status(200).json({status: "ok", message: `Real id: ${updateId} ${columns[updateIndex]} was updated`});
    } catch (e) {
        console.error(e);
        res.status(500).json({status: "error", message: e});
    }   
})

router.post('/real/add', async (req, res) => {
    let query = `INSERT INTO real_feed (vehicles, trips, alerts, format, display_type, vehicle_id_setup, comments) VALUES ($1, $2, $3, $4, $5, $6, $7);`
    let {new_data} = req.body;
    try {        
        await db.pgPool().query(query, new_data);
        res.status(200).json({status: "ok", message: "Data was added"});
    } catch (e) {
        console.error(e);
         res.status(500).json({status: "error", message: e});
    }
    
})

router.post('/real/vehicle/site_vehicle', async (req, res) => {
    let {data} = req.body;

    let query = `UPDATE vehicle_position AS vp
        SET 
            site_vehicle_id = v.site_vehicle_id::bigint
        FROM (
            VALUES ${db.pgPlaceholder(data.length, data[0].length)}
        ) AS v (real_vehicle_id, site_vehicle_id)
        WHERE vp.id = v.real_vehicle_id::bigint
    `
    try {       
        await db.pgPool().query(query, data.flat());
        res.status(200).json({status: "ok", message: "Data was changed"});
    } catch (e) {
        console.error(e);
         res.status(500).json({status: "error", message: e});
    }
})

router.post('/static', async (req, res) => {
    const columns = ["url", "mdb", "tl", "comments"];
    let updateIndex = req.body.updateTable;
    let updateValue = req.body.updateValue;
    let updateId = req.body.updateId;

    let query = `UPDATE static_feed SET ${columns[updateIndex]} = $1 WHERE id = $2`;
    try {
        await db.pgPool().query(query, [updateValue, updateId]);
        res.status(200).json({status: "ok", message: `Static id: ${updateId} ${columns[updateIndex]} was updated`});
    } catch (e) {
        console.error(e);
        res.status(500).json({status: "error", message: e});
    }   
})

router.post('/static/add', async (req, res) => {
    let query = `INSERT INTO static_feed (mdb, tl, url, comments, update) VALUES ($1, $2, $3, $4, $5);`
    let {new_data} = req.body;
    try {        
        await db.pgPool().query(query, new_data);
        res.status(200).json({status: "ok", message: "Data was added"});
    } catch (e) {
        console.error(e);
         res.status(500).json({status: "error", message: e});
    }
    
})

module.exports = router;