const express = require('express');
const db = require('../db.js');
const router = express.Router();

router.get("/code/:code", async(req, res)=>{
    let code = req.params.code;

    if (!/^[A-Za-z]{1,15}$/.test(code)) {
        return res.status(400).json({ status: "error", message: "Invalid code" });
    }

    const ageQuery = "SELECT lng, lat, zoom FROM map_location WHERE code = $1";
    try {
        let o = (await db.pgPool().query(ageQuery, [code])).rows
        res.status(200).json(o);
    } catch (e) {
        console.error(e);
        res.status(500).json({status: "error", message: e})
    }
})
router.get("/tag/:tag", async(req, res)=>{
    let tag = req.params.tag;
    let ageQuery = "SELECT * FROM map_location WHERE tag = $1";

    let [o] = (await db.pgPool().query(ageQuery, [tag])).rows

    res.json(o)
})

module.exports = router;