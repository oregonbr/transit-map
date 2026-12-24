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