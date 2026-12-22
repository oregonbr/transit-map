const express = require('express');
const db = require('../db.js');
const s = require('./static_gtfs_main.js');
const real = require('./real_gtfs_main.js');
const com = require("./common.js");

const router = express.Router();

router.post('/static_feed/parse', async (req, res) =>{
	let id = req.body.static_feed_id
	static.upsertGTFSFeed(id)
	res.json({status:"ok"})
})

module.exports = router;