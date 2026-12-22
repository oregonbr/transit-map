/** 
 * this is router for stop information 
 */

const express = require('express');

const db = require('../db.js');


const router = express.Router();

router.get("/:id", (req, res) => {
    const id = req.params.id;

    res.json({
        id
    });
});

router.get("/:z/:x/:y.pbf", async (req, res)=>{
    const z = Number(req.params.z);
    const x = Number(req.params.x);
    const y = Number(req.params.y);

    const sql = `
            SELECT ST_AsMVT(tile, 'stops', 4096, 'geom') AS mvt
            FROM (
                SELECT
                    static_feed_id,
                    id,
                    ST_AsMVTGeom(
                        ST_Transform(geom, 3857),
                        ST_TileEnvelope($1, $2, $3),
                        4096,
                        512,
                        true
                    ) AS geom
                FROM stop
                WHERE geom && ST_Transform(
                    ST_TileEnvelope($1, $2, $3),
                    4326
                )
            ) AS tile;
        `;
        let result; /// final result
        try {
            // open client
            //const seconds = Date.now();
            //console.time("stops-query" + seconds);
            const { rows } = await db.pgPool().query(sql, [z, x, y]);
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
module.exports = router;