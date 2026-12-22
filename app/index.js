const express = require('express');
const session = require("express-session");
const app = express();
const cors = require("cors"); //this is a library to config easily cors
const path = require('node:path');
const cron = require('node-cron');

process.loadEnvFile();

const db = require("./db.js");
const com = require("./js/common.js");
const static = require('./js/static_gtfs_main.js');
const real = require('./js/real_gtfs_main.js');
const ma = require('./js/main.js');

app.use(express.json());
app.use(cors({ origin: true })); // enable origin cors

// ===============Site admin================
app.use(express.urlencoded({ extended: true }))
app.use(
	session({
		name: process.env.SESSION_NAME,
		secret: process.env.SESSION_SECRET,
		resave: false,
		saveUninitialized: false,
	})
);

const isAuthen = (req, res, next) => {
	if(!req.session.isAdmin){
		return res.redirect('/lol')
	} else {
		return next();
	}
}
app.use(express.static('public'));
app.use('/admin', isAuthen, express.static(__dirname + '/private/admin'))

app.get("/lol", (req, res) => {
	res.sendFile(__dirname + '/public/index.html')
});


app.get("/hi", (req, res) => {
	res.sendFile(__dirname + '/public/read.html')
});

app.get("/admin", isAuthen, (req, res) => {
	res.sendFile(__dirname + '/private/admin/index.html')
});

app.get("/admin/:page", isAuthen, (req, res) => {
	res.sendFile(path.join(__dirname, "private/admin", `${req.params.page}.html`))
});
app.get("/admin/static_feed/:page", isAuthen, (req, res) => {
	res.sendFile(path.join(__dirname, "private/admin/static", `${req.params.page}.html`))
});
app.get("/admin/real_feed/:page", isAuthen, (req, res) => {
	res.sendFile(path.join(__dirname, "private/admin/real", `${req.params.page}.html`))
});
app.get("/admin/agencies/:page", isAuthen, (req, res) => {
	res.sendFile(path.join(__dirname, "private/admin/agencies", `${req.params.page}.html`))
});
app.use("/private/css/admin", isAuthen, express.static(path.join(__dirname, "private/css/admin")));
app.use("/private/js/admin", isAuthen, express.static(path.join(__dirname, "private/js/admin")));

const ADMIN_USER = process.env.ADMIN_USER;
const ADMIN_PASS = process.env.ADMIN_PASS;

app.post('/ad-login', async (req, res) => {
  	const { username, password } = req.body;
  	if (username === ADMIN_USER && password === ADMIN_PASS) {
  	  	req.session.isAdmin = true; 
  		return res.redirect('/admin');
  	}
  	res.status(401).send('Invalid login');
});

const stopsRouter = require("./js/router_stops.js");
app.use("/stops", stopsRouter)
const beRouter = require("./js/router_backend.js")
app.use("/be", beRouter)

app.get("/test", async (req, res)=>{
	await static.upsertGTFSFeed(2)
	res.json({"sd": "ds"})
})

app.post('/be_ud/agency_data', async (req, res)=>{
	let params = req.body.updates
	let agency_id = req.body.agency_id

	let mysql;

	try {
		mysql = await db.getClient("s")

		let query = ``
		for(const [table, row_val] of Object.entries(params)){
			
			let edits = [];
			let values = []
			for(const [column, col_val] of Object.entries(row_val)){
				edits.push(`${column} = ?`)
				values.push(col_val)
			}
			edits = edits.join(",")

			query = `UPDATE ${table} SET ${edits} WHERE agency_id = ${agency_id}`

			await mysql.query(query, values)

			console.log(query, values)
		}

	} catch(e) {
		console.log(e)
	}
	finally {
		if(mysql) mysql.release()
	}

	res.json([])
})
app.post("/be_ud/insertAgency", async (req, res) => {
	let params = req.body
	//console.log(params)

	const IS_COMPLETE = (params.agencies.has_realtime)
	console.log("comp", IS_COMPLETE)

	let mysql;

	try {
		updateHekperLOL()

	} catch(e) {
		console.log(e)
	}
	finally {
		if(mysql) mysql.release()
	}
	res.json([])

	
	async function updateHekperLOL(){
		mysql = await db.getClient("s")
		// verify timezone exists
		let timezone = params.agencies.timezone;
		let zone_exists = `SELECT EXISTS(SELECT 1 FROM timezone_day WHERE timezone = ?) AS row_exists`
		let [[value]] = await mysql.query(zone_exists, [timezone])
		let existing_zone = value.row_exists

		if(!existing_zone){
			await ma.addTimezone(timezone)
		}

		//addInital agency
		let agencies = params.agencies
		let ag_sum = []
		let ag_v = []
		let ag_vals = []
		for(const [k,v] of Object.entries(agencies)){
			ag_sum.push(`${k}`)
			ag_v.push(`?`)
			ag_vals.push(v)
		}
		let agencies_query = `INSERT INTO agencies (${ag_sum.join(",")}) VALUES (${ag_v.join(",")})`
		//console.log(agencies_query)
		//console.log(ag_vals)
		await mysql.query(agencies_query, ag_vals)

		// add static
		let asf = params.agency_static_feeds
		let asf_sum = []
		let asf_v = []
		let asf_vals = []
		for(const [k,v] of Object.entries(asf)){
			asf_sum.push(`${k}`)
			asf_v.push("?")
			asf_vals.push(v)
		}
		let asf_query = `INSERT INTO agency_static_feeds (${asf_sum.join(",")}) VALUES (${asf_v.join(",")})`
		//console.log(asf_query)

		await mysql.query(asf_query, asf_vals)

		// add static before else
		isUpdating = true;
		await ma.updateGTFSDBOfAgency(agencies.agency_id, true, true);
		isUpdating = false;

		if(IS_COMPLETE){ 
			// add realtype
			let arf = params.agency_real_feed
			let arf_sum = []
			let arf_v = []
			let arf_vals = []
			for(const [k,v] of Object.entries(arf)){
				arf_sum.push(`${k}`)
				arf_v.push("?")
				arf_vals.push(v)
			}
			let arf_query = `INSERT INTO agency_real_feed (${arf_sum.join(",")}) VALUES (${arf_v.join(",")})`
			//console.log(arf_query)
			await mysql.query(arf_query, arf_vals)

			// add realtype
			let as = params.agency_spec
			let as_sum = []
			let as_v =[]
			let as_vals = []
			for(const [k,v] of Object.entries(as)){
				as_sum.push(`${k}`)
				as_v.push("?")
				as_vals.push(v)
			}
			let as_query = `INSERT INTO agency_spec (${as_sum.join(",")}) VALUES (${as_v.join(",")})`
			//console.log(as_query)
			await mysql.query(as_query, as_vals)
		}
		
	}
})
app.post("/be_ud/addLocationMarker", async (req, res) => {
	let parmas = req.body;
	let lng	= parmas.lng;
	let lat = parmas.lat;
	let zoom = parmas.zoom;
	let code = parmas.code;
	let tag = parmas.tag;
	let name = parmas.name;

	let query = "INSERT INTO map_locations (code, lng, lat, zoom, name, tag) VALUES (?,?,?,?,?,?)"
	await db.getMySql().query(query, [code, lng, lat, zoom, name,tag]);

	res.json([])
})
app.post("/be_ud/deleteLocationMarker", async (req, res) => {
	let code = req.body.code;

	let query = "DELETE FROM map_locations WHERE code = ?"
	await db.getMySql().query(query, [code]);

	res.json([])
})
app.post("/be_ud/updateLocationMarker", async (req, res) => {
	console.log(req.body)
	let code = req.body.code;
	let tag = req.body.tag;
	let name = req.body.name;

	let query = "UPDATE map_locations SET tag = ?, name = ? WHERE code = ?"
	try {
		await db.getMySql().query(query, [tag, name, code]);
		res.json({status: "ok"})
	}
	catch(e){
		console.error(e)
		res.json({status:"oof"})
	}
})
app.post("/be_ud/setAgencyPolygon", async (req, res )=>{
	const geometry = req.body.geometry;
	const agency_id = Number(req.body.agency_id);

	const query = `
            INSERT INTO agency_polygon (
                agency_id,
                geom
            )
            VALUES (
                $1,
                ST_SetSRID(
					ST_GeomFromGeoJSON($2),
					4326
				)
            )
			ON CONFLICT (agency_id)
			DO UPDATE SET
				geom = EXCLUDED.geom;

        `;

	await db.getPost().query(query, [
		agency_id,
		JSON.stringify(geometry)
	]);

	res.json({status:"ok"})
})

// update data
app.post('/be/ud/agency', async (req, res)=>{
	let updates = req.body.updates
	let agency_id = req.body.id

	let mysql;

	try {
		mysql = await db.getClient("s")
		await mysql.beginTransaction()


		let edits = [];
		let values = []
		for(const [column, col_val] of Object.entries(updates)){
			edits.push(`${column} = ?`)
			values.push(col_val)
		}
		edits = edits.join(",")

		let query = `UPDATE agencies SET ${edits} WHERE agency_id = ${agency_id}`

		await mysql.query(query, values)

		await mysql.commit()
		res.json({status:"ok"})

	} catch(e) {
		console.log(e)
		await mysql.rollback()
		res.json({status:"nok"})
	}
	finally {
		if(mysql) mysql.release()
	}
})

app.post("/be/ud/agency/add", async (req, res) => {
	let {code, title, title_short, mdb, tl,country, region,zone} = req.body

	let y = `
		INSERT INTO agencies (code, title, title_short, mdb, tl,country, region,timezone)
		VALUES (?,?,?,?,?,?,?,?)

	`
	await db.getMySql().query(y, [code, title, title_short, mdb, tl,country, region,zone])
})

app.post('/be/ud/static_feed/attachments', async (req, res)=>{
	let {updates} = req.body
	try {

		let query = `INSERT INTO static_site_agency 
		(static_feed_id, static_agency_id, parent_agency_id)
		VALUES ?
		ON DUPLICATE KEY UPDATE
			parent_agency_id = VALUES(parent_agency_id)
		 `

		await db.getMySql().query(query, [updates])

		res.json({status:"ok"})

	} catch(e) {
		console.error(e)
		res.json({status:"nok"})
	}
})

app.post('/be/ud/real/feed_attachments', async (req, res)=>{
	let updates = req.body.updates
	try {

		let query = `INSERT INTO ${REAL_FEED_TABLE} 
		(id, parent_static_id)
		VALUES ?
		ON DUPLICATE KEY UPDATE
			parent_static_id =VALUES(parent_static_id)
		 `

		await db.getMySql().query(query, [updates])

		res.json({status:"ok"})

	} catch(e) {
		console.error(e)
		res.json({status:"nok"})
	}
})

/****************************************************************
 * 							INFO GETTERS						*
 ****************************************************************/
app.get("/agencyData", async(req, res)=>{
	let ageQuery = "SELECT agency_id, code, title, title_stort, color, timezone FROM agencies";

	let [o] = await db.getMySql().query(ageQuery)

	res.json(o)

})

app.get("/getMapLocation/:code", async(req, res)=>{
	let code = req.params.code;
	let ageQuery = "SELECT lng, lat, zoom FROM map_locations WHERE code = ?";

	let [o] = await db.getMySql().query(ageQuery, [code])

	res.json(o)
})
app.get("/getMapLocations/:tag", async(req, res)=>{
	let tag = req.params.tag;
	let ageQuery = "SELECT * FROM map_locations USE INDEX (loc_tag_idx) WHERE tag = ?";

	let [o] = await db.getMySql().query(ageQuery, [tag])

	res.json(o)
})

app.get('/vehicles/:z/:x/:y.pbf', async (req, res)=>{
	const z = Number(req.params.z);
	const x = Number(req.params.x);
	const y = Number(req.params.y);

	const sql = `
		SELECT ST_AsMVT(tile, 'vehicle_positions', 4096, 'geom') AS mvt
		FROM (
		SELECT
			real_feed_id,
			vehicle_id,
			trip_id,
			ST_AsMVTGeom(
				ST_Transform(geom, 3857),
				ST_TileEnvelope($1, $2, $3),
				4096,
				512,
				true
			) AS geom
		FROM new_vehicle_positions
		WHERE geom && ST_Transform(ST_TileEnvelope($1,$2,$3), 4326)
		 AND timestamp > NOW() - INTERVAL '90 seconds'
		) AS tile ;
	`;
	res.set('Content-Type', 'application/x-protobuf');
	res.set('Cache-Control', 'public, max-age=10');
	res.set("Expires", "15")

	try {
		const { rows } = await db.getPost().query(sql, [z, x, y]);
		const tile = rows[0].mvt;
		
		res.status(200).send(tile || Buffer.alloc(0));
	} catch (err) {
		console.error(err);
		return res.status(500).send('Tile error');
	}
})
// get the shapes in an area
// used for testing
app.get('/shapes/:z/:x/:y.pbf', async (req, res) => {
	const { z, x, y } = req.params;

	let client;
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
		) AS mvtgeom;
		`;

		const { rows } = await db.getMySql().query(query, [z, x, y]);

		res.setHeader('Content-Type', 'application/x-protobuf');
		res.send(rows[0].tile);

	} catch (err) {
		console.error(err);
		res.status(500).send('Tile generation failed');
	}
	finally {
		if(client) client.release()

	}
});

// get shape
app.post("/shape", async (req, res) => {
	const {static_feed_id, shape_id} = req.body;
	console.log(static_feed_id,shape_id, req.body)
	let result;
	try{
		let shapesQuery = `
				SELECT ST_AsGeoJSON(geom) AS geojson
				FROM shapes
				WHERE static_feed_id = $1
				AND shape_id = $2`

		result = await db.getPost().query(shapesQuery, [static_feed_id, shape_id]);
	}
	catch(e){
		console.error("shape Error \n", e)
	}
	//console.log(result)
	res.json(JSON.parse(result.rows[0].geojson))
})

// get vehicles in bounding box
// will not return geojson!
app.get('/vehicles', async (req, res)=>{
	
	const [minLng, minLat, maxLng, maxLat ] = req.query.bbox.split(",");
	const {onScreen, selected, stale_time} = req.query;
	//console.log(req.query)

	let or = '';
	let conditions = []
	let values = []
	// bbox
	values.push(minLng, minLat, maxLng, maxLat);
	conditions.push(`(geom && ST_MakeEnvelope($1, $2, $3, $4, 4326))`);

	// optional
	if(onScreen){conditions.push(`rf.display_type IN (${onScreen})`)} 
	if(stale_time){values.push(Number(stale_time)*60);
		conditions.push(`vp.timestamp >= NOW() - ($${values.length} * INTERVAL '1 second')`);}

	if(selected){
		let d = selected.split('-');
		let real_feed_id = Number(d[0]);
		let vehicle_id = d[1];
		values.push(real_feed_id, vehicle_id)
		or = `OR (real_feed_id = $${values.length -1}::integer AND vehicle_id = $${values.length}::text)`

	}

    const query = `
		SELECT
			real_feed_id,
			vehicle_id,
			trip_id,
			route_id,
			bearing,
			timestamp,
			start_date,
			ST_X(geom) AS lon,
			ST_Y(geom) AS lat
		FROM new_vehicle_positions vp
		LEFT JOIN real_feeds rf
			ON rf.id = vp.real_feed_id
		WHERE (${conditions.join(" AND ")})
		${or}
    `;
	//console.log(query)
	let postgre;
	let result
	try{
		result = await db.getPost().query(query, values);
		
	}
	catch(e){
		console.error(e, query);
		return res.status(500).send('Tile error');
	}
	finally{
		if(postgre) postgre.release();
	}

	// FINAL JSON	
	let returnJson = {
		vehicles: result.rows
	}

	// if data was recieved
	if (!result) {return res.json(returnJson)};

	// get trip_ids
	let trips_set = new Set()
	for(const row of result.rows){
		if(row.trip_id != null){
			let o = row.real_feed_id+ "*" +row.trip_id
			trips_set.add(o);
		}
	}
	// get trip data
	if(trips_set.size){
		let pairs = []
		for(const key of trips_set){
			const [real_feed_id, trip_id] = key.split("*");
  			pairs.push([Number(real_feed_id), trip_id]);
		}

		const placeholders = pairs.map(() => "(?, ?)").join(",");
		const values = pairs.flat();
		let mysql;
		try{
			const [tripRows] = await db.getMySql().query(`
			SELECT 
				t.static_feed_id,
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
				r.color_text,
				EXISTS (
					SELECT 1
					FROM alerts_informed ai
					WHERE rf.parent_static_id = t.static_feed_id
					AND ai.route_id = t.route_id
				) AS has_alert

			FROM trips t
			JOIN routes r
				ON t.static_feed_id = r.static_feed_id
				AND t.route_id = r.route_id
			JOIN real_feeds rf
				ON rf.parent_static_id = t.static_feed_id

			WHERE (rf.id, t.trip_id) IN (${placeholders})
			ORDER BY t.trip_id;
			`, values);
			returnJson.trips = tripRows
		}
		catch(e){
			console.error("Mysql vehicle trips fetch \n" ,e)
		}
	}
    res.json(returnJson);
})

app.get('/vehicles2', async (req, res)=>{
	
	const [minLng, minLat, maxLng, maxLat ] = req.query.bbox.split(",");
	const {onScreen, selected, stale_time} = req.query;
	//console.log(req.query)

	let or = '';
	let conditions = []
	let values = []
	// bbox
	values.push(minLng, minLat, maxLng, maxLat);
	conditions.push(`(geom && ST_MakeEnvelope($1, $2, $3, $4, 4326))`);

	// optional
	if(onScreen){conditions.push(`rf.display_type IN (${onScreen})`)} 
	if(stale_time){values.push(Number(stale_time)*60);
		conditions.push(`vp.timestamp >= NOW() - ($${values.length} * INTERVAL '1 second')`);}

	if(selected){
		let d = selected.split('-');
		let real_feed_id = Number(d[0]);
		let vehicle_id = d[1];
		values.push(real_feed_id, vehicle_id)
		or = `OR (real_feed_id = $${values.length -1}::integer AND vehicle_id = $${values.length}::text)`

	}

    const query = `
		SELECT
			real_feed_id,
			parent_static_id::integer AS s_id,
			vehicle_id,
			trip_id,
			route_id,
			bearing,
			timestamp,
			start_date,
			ST_X(geom) AS lon,
			ST_Y(geom) AS lat
		FROM new_vehicle_positions vp
		LEFT JOIN real_feeds rf
			ON rf.id = vp.real_feed_id
		WHERE (${conditions.join(" AND ")})
		${or}
    `;
	let vehicles
	try{
		vehicles = await db.getPost().query(query, values);
		vehicles = vehicles.rows
		if (!vehicles) {return res.status().json([]); return;};
	}
	catch(e){
		console.error(e, query);
		return res.status(500).send('Tile error');
	}

	// get trip_ids
	const trips_map = new Map()
	const routes_map = new Map()
	for(const row of vehicles){
		if(row.trip_id){
			const key = row.s_id+ "*" +row.trip_id;
			//console.log(row.s_id, typeof row.s_id);
			trips_map.set(key, [Number(row.s_id), row.trip_id])
		}
		else if(row.route_id){
			const key = row.s_id+"*"+row.route_id;
			routes_map.set(key, [row.s_id, row.route_id])
		}
	}

	let trips_values =[...trips_map.values()]
	let routes_values = [...routes_map.values()]

	const tripPH = trips_values.map(() => "(?,?)").join(",");
	const routePH = routes_values.map(() => "(?,?)").join(",");

	let mysql;
	let trips_data= [];
	let route_data= [];
	let tripQuery= ''
	let routeQuery  =''
	try{
		let hold =[]
		mysql = await db.getClient("s")
		
		if(trips_values.length){
			tripQuery = `SELECT 
				t.static_feed_id AS s_id,
				t.trip_id AS t_id, 
				t.route_id AS r_id, 
				t.block_id,
				t.shape_id,
				t.headsign,
				r.short_name, 
				r.long_name,
				r.type,
				r.color,
				r.color_text,
				EXISTS (
					SELECT 1
					FROM alerts_informed ai
					LEFT JOIN real_feeds rf
						ON rf.id = ai.real_feed_id
					WHERE rf.parent_static_id = t.static_feed_id
						AND ai.route_id = t.route_id
				) AS has_alert

			FROM trips t
			JOIN routes r
				ON r.static_feed_id = t.static_feed_id
				AND r.route_id = t.route_id
			WHERE (t.static_feed_id, t.trip_id) IN (${tripPH})
			ORDER BY t.trip_id;`
			let p = mysql.query(
				tripQuery, 
				trips_values.flat()
			);
			hold.push(p)

		}
		if(routes_values.length){
			routeQuery = `
				SELECT 
					r.static_feed_id AS s_id,
					r.route_id AS id,
					r.short_name, 
					r.long_name,
					r.type,
					r.color,
					r.color_text,
					EXISTS (
						SELECT 1
						FROM alerts_informed ai
						LEFT JOIN real_feeds rf
							ON rf.id = ai.real_feed_id
						WHERE rf.parent_static_id = r.static_feed_id
							AND ai.route_id = r.route_id
					) AS has_alert
				FROM routes r
				JOIN real_feeds rf
					ON rf.parent_static_id = r.static_feed_id
				WHERE (r.static_feed_id, r.route_id) IN (${routePH})
				ORDER BY r.route_id;`
			
			let t = mysql.query(
				routeQuery, 
				routes_values.flat()
			)
			hold.push(t)
		}
		const results = await Promise.all(hold)
		let index = 0
		if(trips_values.length){trips_data = results[index++][0];}
		if(routes_values.length){route_data = results[index][0]}

	}
	catch(e){
		console.error("vehicles error, 3434", e)
		res.status(500).json([])
	}
	finally{
		if(mysql) mysql.release()
	}

	let full_trips_map = new Map()
	for(const t of trips_data){
		const key = t.s_id + "*"+t.t_id;
		full_trips_map.set(key, t)
	}

	let full_routes_map = new Map()
	for(const r of route_data){
		const key = r.s_id + "*"+r.id
		full_routes_map.set(key, r)
	}

	const vehiclesOut = vehicles.map(v => {;
		if(v.trip_id){
			let o = full_trips_map.get(v.s_id +"*"+v.trip_id)
			if(!o) return v;
			let {s_id,t_id,r_id,block_id,shape_id,headsign,short_name,long_name,type,color,color_text, has_alert} = o
			let route = {s_id,id:r_id, short_name,long_name,type,color,color_text, has_alert}
			 
			let trip = {s_id,id:t_id,block_id, shape_id,headsign}
			v = {...v, trip, route}
		}
		else if(v.route_id) {
			let route = full_routes_map.get(v.s_id +"*"+v.route_id)
			if(!route) return v;
			v = {...v, route}
		}
		return v;
	});

    res.status(200).json(vehiclesOut);
})

// get arrival at a stop
app.post("/getStopArrivals", async(req, res)=>{
	const agency_id = req.body.agency_id;
	const feed_index = req.body.feed_index;
	const stop_id = req.body.stop_id;

	// query the data
	// we use trip stops, trips, service id info and upcomming service id

	let sqlquery = `
		SELECT 
			st.trip_id,
			t.route_id,
			up.days_from_today,
			t.service_id,
			st.arrival,
			st.departure
		FROM trip_stops st
		JOIN trips t
		ON st.agency_id = t.agency_id
		AND st.trip_id = t.trip_id
		JOIN service_ids si
		ON si.agency_id = t.agency_id
		AND si.service_id = t.service_id
		JOIN upcomming_service_ids up
		ON up.agency_id = t.agency_id
		AND up.service_id = t.service_id
		WHERE st.agency_id = ?
		AND st.feed_index = ?
		AND st.stop_id = ?
		AND si.last_updated >= ?
		AND (
			(up.days_from_today = 0 AND st.departure >= 0)
			OR
			(up.days_from_today = 1)
		)
		ORDER BY up.days_from_today, st.departure
	`
	let [data] = await db.getMySql().query(sqlquery, [agency_id, feed_index, stop_id, dataTimestamp])

	res.json(data)
})

app.get("/agencies/main", async(req, res)=>{
	let q = `
		SELECT rf.id AS real_feed_id, ssa.parent_agency_id
		FROM real_feeds rf

		JOIN static_site_agency ssa
		ON (
			rf.parent_static_id = ssa.static_feed_id
			AND
			rf.parent_static_agency_id IS NULL
			)
		OR (
			rf.parent_static_id = ssa.static_feed_id
			AND rf.parent_static_agency_id = ssa.static_agency_id
		)
	`
	let mysql = await db.getClient('s')
	let [o] = await mysql.query(q)

	let agency_real_site_map = {}
	for(const r of o){
		agency_real_site_map[r.real_feed_id] = r.parent_agency_id
	}

	const agency_query = `
		SELECT a.agency_id, a.code, a.title, a.title_short, a.color, a.timezone, ssa.static_feed_id FROM agencies a
		LEFT JOIN static_site_agency ssa
			ON ssa.parent_agency_id = a.agency_id

		`;
	const [a] = await mysql.query(agency_query)
	mysql.release()

	let agencies = {}
	for(const agency of a){
		agencies[agency.agency_id] = agency
		delete agencies[agency.agency_id].agency_id
	}
	res.json({agencies, agency_real_site_map})

})

app.post("/agencies/in-view", async(req, res)=> {
	const {west,south,east,north} = req.body;

    try {
        const query = `
            SELECT DISTINCT
                agency_id
            FROM agency_polygon
            WHERE ST_Intersects(
                geom,
                ST_MakeEnvelope(
                    $1, $2, $3, $4,
                    4326
                )
            );
        `;

        const { rows } = await db.getPost().query(query, [
            west,
            south,
            east,
            north
        ]);

        res.json(rows);

    } catch (err) {
        console.error(err);

        res.status(500).json({
            error: 'Failed to find agencies'
        });
    }
})
app.post("/agencies/in-view-center", async(req, res)=> {
	const {lng, lat} = req.body;

    try {
        const query = `
            WITH center AS (
				SELECT ST_SetSRID(
					ST_MakePoint($1, $2),
					4326
				)::geography AS geom
			)
			SELECT DISTINCT sh.static_feed_id, sh.static_agency_id
			FROM shapes sh, center c
			WHERE ST_DWithin(
				sh.geom::geography,
				c.geom,
				16093.4
			);
        `;

        const { rows } = await db.getPost().query(query, [lng,lat]);
		let cont = []
		for(const row of rows){
			cont.push([row.static_feed_id, row.static_agency_id])
		}
		if(!cont.length) {
			res.status(200).json({success:true, data: {agencies:[], has_alerts:[]}}); return;
		}
		const placeholders = cont.map(()=> '(?,?)').join(',')
		const value = cont.flat();

		const q = `
			SELECT DISTINCT 
				ssa.parent_agency_id, 
				EXISTS (
					SELECT 1

					FROM alerts a
					JOIN alerts_informed ai
						ON ai.real_feed_id = a.real_feed_id
						AND ai.alert_id = a.alert_id
					LEFT JOIN real_feeds rf
						ON rf.id = a.real_feed_id
					LEFT JOIN routes r
						ON r.static_feed_id = rf.parent_static_id
						AND r.route_id = ai.route_id
					WHERE rf.parent_static_id = ssa.static_feed_id
					AND (
						(ai.route_id IS NOT NULL AND ssa.static_agency_id = r.static_agency_id)
						OR
						(ai.route_id IS NULL AND ai.stop_id IS NULL)
					)
				) AS has_alert
			FROM static_site_agency ssa
			WHERE (ssa.static_feed_id, ssa.static_agency_id) IN (${placeholders})
		`
		let [result] = await db.getMySql().query(q, value)
		let o = {agencies:[], has_alerts:[]}
		for(const y of result){
			o.agencies.push(y.parent_agency_id);
			if(y.has_alert)(o.has_alerts.push(y.parent_agency_id))
		}
		res.status(200).json({success:true, data:o})

    } catch (err) {
        console.error(err);

        res.status(500).json({success:false,error: 'Failed to find agencies. Code 5324'});
    }
})
app.post("/agencies/alerts", async (req, res) => {
	let agencies_list = req.body.agency_ids
	let query = `
		SELECT DISTINCT

			a.description,
			a.header,
			a.url,
			a.active_start,
			a.active_end,
			ai.route_id
		FROM alerts a

		JOIN real_feeds rf
			ON rf.real_feed_id = a.real_feed_id

		JOIN routes r
			ON r.static_feed_id = rf.parent_static_id
			AND r.route_id = ai.route_id

		JOIN site_static_agency ssa
			ON ssa.static_feed_id = r.static_feed_id
			AND ssa.static_agency_id = r.static_agency_id

		JOIN alerts_informed ai
			ON ai.real_feed_id = a.real_feed_id
			AND ai.alert_id = a.alert_id

		WHERE (
			ssa.parent_agency_id IN (?)
			AND (
				ai.route_id IS NOT NULL
				OR
				(ai.route_id IS NULL AND ai.stop_id IS NULL)
			)
		) 
		
	`

	let routes = `
		SELECT DISTINCT 
			a.agency_id,
			ai.route_id,
			r.color,
			r.color_text,
			r.short_name,
			r.long_name
		FROM alerts a
		JOIN alerts_informed ai
		ON ai.real_feed_id = a.real_feed_id
		AND ai.alert_id = a.alert_id

		JOIN routes r
		ON ai.agency_id = r.agency_id
		AND ai.route_id = r.route_id

		WHERE a.real_feed_id IN (?)
		AND (
			ai.route_id IS NOT NULL
			OR
			(ai.route_id IS NULL AND ai.stop_id IS NULL)
		)
		AND r.route_id IS NOT NULL
	`
	let mysql = null
	let result = null
	let r = null
	try{
		mysql = await db.getClient("s")
		result = await mysql.query(query, [agencies_list])
		//r = await mysql.query(routes, [agencies_list])

		result = result[0]
		//r=r[0];

	}
	catch (e){
		console.error("oof", e)
	}
	finally {
		if (mysql) mysql.release()
	}
	res.json([result, null])
})

app.post("/agencies/alerts/contains", async (req, res) => {
	let agencies_list = req.body.agencies
	let qusery = `
		SELECT DISTINCT
			a.agency_id
		FROM alerts a
		JOIN alerts_informed ai
		ON ai.agency_id = a.agency_id
		AND ai.alert_id = a.alert_id

		WHERE a.agency_id IN (?)
		AND (
			ai.route_id IS NOT NULL
			OR
			(ai.route_id IS NULL AND ai.stop_id IS NULL)
		)
	`
	const query = `
		SELECT DISTINCT
			ssa.parent_agency_id AS agency_id
			
		FROM alerts a

		JOIN alerts_informed ai
			ON ai.real_feed_id = a.real_feed_id
			AND ai.alert_id = a.alert_id

		LEFT JOIN real_feeds rf
			ON rf.id = a.real_feed_id

		LEFT JOIN routes r
			ON r.static_feed_id = rf.parent_static_id
			AND r.route_id = ai.route_id

		LEFT JOIN static_site_agency ssa
		ON (
			ssa.static_feed_id = r.static_feed_id
			AND ssa.static_agency_id = r.static_agency_id
		)
		OR (
			ssa.static_feed_id = rf.parent_static_id
			AND ai.route_id IS NULL
		)

		WHERE

		#a.real_feed_id IN (3,4,12,13)

		ssa.parent_agency_id IN (?)
		 AND (
			ai.route_id IS NOT NULL
			OR
			(ai.route_id IS NULL AND ai.stop_id IS NULL)
		)
		
		
	`
	
	const [agencies] = await db.getMySql().query(query, [agencies_list])

	let result = []
	for(const agency of agencies){
		result.push(agency.agency_id)
	}
	//console.log(result)
	res.json(result)
})

app.post("/agency/alerts", async (req, res) => {
	let {agency_id} = req.body
	const query = `
		SELECT DISTINCT
			ssa.parent_agency_id,
			a.description,
			a.header,
			a.url,
			a.active_start,
			a.active_end,
			ai.route_id
		FROM alerts a

		JOIN alerts_informed ai
			ON ai.real_feed_id = a.real_feed_id
			AND ai.alert_id = a.alert_id

		LEFT JOIN real_feeds rf
			ON rf.id = a.real_feed_id

		LEFT JOIN routes r
			ON r.static_feed_id = rf.parent_static_id
			AND r.route_id = ai.route_id

		LEFT JOIN static_site_agency ssa
		ON (
			ssa.static_feed_id = r.static_feed_id
			AND ssa.static_agency_id = r.static_agency_id
		)
		OR (
			ssa.static_feed_id = rf.parent_static_id
			AND ai.route_id IS NULL
		)

		WHERE
		ssa.parent_agency_id = (?)
		AND (
			ai.route_id IS NOT NULL
			OR
			(ai.route_id IS NULL AND ai.stop_id IS NULL)
		)
		
	`

	let routes = `
		SELECT DISTINCT 
			ai.route_id,
			r.color,
			r.color_text,
			r.short_name,
			r.long_name
		FROM alerts a
		JOIN alerts_informed ai
			ON ai.real_feed_id = a.real_feed_id
			AND ai.alert_id = a.alert_id

		LEFT JOIN real_feeds rf
			ON rf.id = a.real_feed_id

		LEFT JOIN routes r
			ON r.static_feed_id = rf.parent_static_id
			AND r.route_id = ai.route_id

		LEFT JOIN static_site_agency ssa
		ON (
			ssa.static_feed_id = r.static_feed_id
			AND ssa.static_agency_id = r.static_agency_id
		)
		OR (
			ssa.static_feed_id = rf.parent_static_id
		)

		WHERE
		ssa.parent_agency_id = (?)
		AND (
			ai.route_id IS NOT NULL
			OR
			(ai.route_id IS NULL AND ai.stop_id IS NULL)
		)
		AND r.route_id IS NOT NULL
	`
	let mysql = null
	let result = null
	let r = null
	try{
		mysql = await db.getClient("s")
		result = await mysql.query(query, [agency_id])
		r = await mysql.query(routes, [agency_id])

		result = result[0]
		r=r[0];

	}
	catch (e){
		console.error("oof", e)
	}
	finally {
		if (mysql) mysql.release()
	}
	res.json([result, r])
})

// get trip info of a vehicle
app.post("/getVehicleTripInfo", async (req, res)=>{
	let {real_feed_id, trip_id, start_date, vehicle_id } = req.body

	//console.log( req.body)

	const HAS_START = start_date != null && start_date != ""
	const HAS_VEHICLE = vehicle_id != null

	let trip_tag = ''
	if(HAS_START){trip_tag }
	else if(HAS_VEHICLE){trip_tag = "v-"+vehicle_id}

	let start = "s-"+start_date
	let veh = "v-"+vehicle_id

	let	selectQuery = `SELECT 
		ts.sequence,
		ts.stop_id,
		ts.arrival,
		ts.departure,
		ts.stop_headsign,
		rts.arrival_time AS new_arrival,
		rts.departure_time AS new_departure,
		rts.trip_tag,
		rts.last_updated
	FROM trip_stops ts

	JOIN real_feeds rf
		ON rf.parent_static_id = ts.static_feed_id
		
	LEFT JOIN rt_trip_stops rts
		ON rf.id = rts.real_feed_id
		AND rts.trip_id = ts.trip_id
		AND rts.stop_sequence = ts.sequence
		AND rts.trip_tag IN (?, ?, '')

	WHERE rf.id = ?
	AND ts.trip_id = ?
	`
	//console.log(start, veh)

	let result;
	try{
		let [data] = await db.getMySql().query(selectQuery, [start, veh, real_feed_id, trip_id])

		let stopsCollector = new Set()
		for(seq of data){
			let stop_id = seq.stop_id;
			stopsCollector.add(stop_id)
		}

		let stops = null
		if(stopsCollector.size){
			let stopsQuery = `
				SELECT name, stop_id, timezone, ST_X(geom) AS lon, ST_Y(geom) AS lat FROM stops
				WHERE stop_id = ANY($1::text[]) AND agency_id = $2 AND feed_index = $3
				ORDER BY stop_id ASC;
			`

			let stopsQueryAlerts = `
				SELECT s.name, s.stop_id, a.alert_id AS lat
				FROM stops s

				LEFT JOIN alerts_informed ai
					ON ai.agency_id = s.agency_id
					AND ai.stop_id = s.stop_id
				LEFT JOIN alerts a 
					ON a.agency_id = a.agency_id
					AND ai.alert_id = ai.alert_id

				WHERE stop_id = ANY($1::text[]) AND agency_id = $2 AND feed_index = $3
				ORDER BY stop_id ASC;
			`
			
			//let stopData = await db.getPost().query(stopsQuery, [[...stopsCollector], agency_id, feed_index]);
			//stops = stopData.rows
		}
		
		result = {list: data}
	}
	catch(e){
		console.error(e)
	}
	res.json(result)

})

// new
app.post("/trips/getInfo", async (req, res)=>{
	let {static_feed_id, trip_id,start_date, vehicle_id} = req.body

	const HAS_START = start_date != null && start_date != ""
	const HAS_VEHICLE = vehicle_id != null

	let trip_tag = ''
	if(HAS_START){trip_tag }
	else if(HAS_VEHICLE){trip_tag = "v-"+vehicle_id}

	let start = "s-"+start_date
	let veh = "v-"+vehicle_id

	let	selectStops = `SELECT DISTINCT
		ts.sequence,
		ts.stop_id,
		ts.arrival,
		ts.departure,
		ts.stop_headsign,
		rts.arrival_time AS new_arrival,
		rts.departure_time AS new_departure,
		rts.trip_tag,
		rts.last_updated,
		s.timezone,
		s.name,
		s.lng,
		s.lat
	FROM trip_stops ts
	JOIN real_feeds rf
		ON rf.parent_static_id = ts.static_feed_id

	JOIN rt_trip_stops rts
		ON rts.real_feed_id = rf.id
		AND rts.trip_id = ts.trip_id
		AND rts.stop_sequence = ts.sequence
		AND rts.trip_tag IN (?, ?, '')

	LEFT JOIN stops s 
		ON s.static_feed_id = ts.static_feed_id
		AND s.stop_id = ts.stop_id

	WHERE ts.static_feed_id = ?
	AND ts.trip_id = ?
	`

	let selectAlerts = `
		SELECT
			ts.stop_id,
			ai.alert_id,
			a.severityLevel,
			a.effect,
			a.header AS alert_header,
			a.description AS alert_desc
			
		FROM trip_stops ts
		JOIN real_feeds rf
			ON rf.parent_static_id = ts.static_feed_id

		JOIN trips t
			ON t.static_feed_id = ts.static_feed_id
			AND t.trip_id = ts.trip_id
		JOIN alerts_informed ai
			ON ai.real_feed_id = rf.id
			AND (
				ai.route_id = t.route_id
				OR ai.route_id IS NULL
			)
			AND ai.stop_id = ts.stop_id
		JOIN alerts a 
			ON a.real_feed_id = ai.real_feed_id
			AND a.alert_id = ai.alert_id

		WHERE ts.static_feed_id = ?
		AND ts.trip_id = ?
		AND ai.alert_id IS NOT NULL
	`
	//console.log(start, veh)

	let result;
	let mysql =null
	try{
		mysql = await db.getClient("s");
		[result] = await mysql.query(selectStops, [start, veh, static_feed_id, trip_id])
		//.log(result)
		 let [alerts] = await mysql.query(selectAlerts, [static_feed_id, trip_id])
		// //console.log(alerts)
		
		if(alerts.length){
		let alertCollection = {};

			for(const alert of alerts){
				if(!alertCollection[alert.stop_id]){
					alertCollection[alert.stop_id] = [];
				}
				alertCollection[alert.stop_id].push(alert)
				//delete alertCollection[alert.stop_id].stop_id
			}
			//console.log(alertCollection)
			for(let stop of result) {
				//console.log(alertCollection[stop.stop_id], stop.stop_id)
				if(alertCollection[stop.stop_id]) stop.alerts = alertCollection[stop.stop_id]
			}
			
		}
	}
	catch(e){
		console.error(e)
	}
	finally{
		if (mysql) mysql.release()
	}
	//console.log(result)
	res.json(result)

})

app.post("/route/alerts", async (req, res) => {
	let params = req.body
	let agency_id = params.agency_id
	let feed_index = params.feed_index
	let route_id = params.route_id

	let query = `SELECT DISTINCT a.alert_id, a.header, a.description FROM alerts_informed ai
		JOIN alerts a
		ON a.agency_id = ai.agency_id
		AND a.alert_id = ai.alert_id

		WHERE ai.agency_id = ?
		AND ai.feed_index = ?
		AND ai.route_id = ?
	`
	let [result] = await db.getMySql().query(query, [agency_id, route_id])

	res.json(result)
})
app.post("/getBlockInfo", async(req, res) => {
	const {static_feed_id, block_id, start_date} = req.body
	console.log(req.body)
	let mysql;
	let data;
	let query;
	let d;
	let trip_id_list = []
	
	let tripTimesQuery = `
			SELECT * FROM trip_stops ts
			JOIN stops s
				ON s.static_feed_id = ts.static_feed_id
				AND s.stop_id = ts.stop_id
			LEFT JOIN trips t
				ON t.static_feed_id = ts.static_feed_id 
				AND t.trip_id = ts.trip_id
			WHERE ts.static_feed_id = ?
				AND ts.trip_id IN (?)
			
			ORDER BY ts.arrival, ts.sequence `		

	// if we have a start_date
	if(start_date != null){
		console.log("s")
		// get the say at this start date
		const weekday = com.getYMDtoDayName(start_date);
		query = `
		SELECT 
			t.trip_id,
			r.short_name,
			COALESCE(t.headsign, r.long_name) AS headsign,
			r.color,
			r.color_text,
			t.start_time,
			t.end_time,
			COUNT(ts.sequence) AS stop_count

		FROM trips t
		JOIN routes r
			ON r.static_feed_id = t.static_feed_id
			AND r.route_id = t.route_id
		LEFT JOIN trip_stops ts
			ON ts.static_feed_id = ${static_feed_id}
			AND ts.trip_id = t.trip_id
		JOIN (
			SELECT DISTINCT s.service_id
			FROM (
				SELECT c.service_id
				FROM calendar c
				WHERE c.static_feed_id = ${static_feed_id}
				AND c.start <= ${start_date}
				AND c.end >= ${start_date}
				AND c.${weekday} = 1

				UNION

				SELECT cd.service_id
				FROM calendar_dates cd
				WHERE cd.static_feed_id = ${static_feed_id}
				AND cd.date = ${start_date}
				AND cd.exception_type = 1
			) s
			LEFT JOIN calendar_dates cd2
				ON cd2.service_id = s.service_id
				AND cd2.static_feed_id = ${static_feed_id}
				AND cd2.date = ${start_date}
				AND cd2.exception_type = 2
			WHERE cd2.service_id IS NULL
		) valid_si
		ON t.service_id = valid_si.service_id

		WHERE t.static_feed_id = ${static_feed_id}
			AND t.block_id = ?
		#	AND t.last_updated = asf.last_updated
		GROUP BY t.trip_id
		ORDER BY t.start_time
		`
	}
	else{
		query = `SELECT 
				t.trip_id,
				r.short_name,
				COALESCE(t.headsign, r.long_name) AS headsign,
				r.color,
				r.color_text,
				t.start_time,
				t.end_time,
				COUNT(ts.sequence) AS stop_count
		
			FROM trips t 
			
			JOIN routes r
				ON r.static_feed_id = t.static_feed_id
				AND r.route_id = t.route_id
			LEFT JOIN trip_stops ts
				ON ts.static_feed_id = ${static_feed_id}
				AND ts.trip_id = t.trip_id	

			JOIN upcomming_service_ids up
				ON up.static_feed_id = t.static_feed_id
				AND up.service_id = t.service_id

			JOIN static_feeds asf
				ON asf.id = t.static_feed_id

			WHERE t.static_feed_id = ${static_feed_id} 
				AND t.block_id = ?
				# AND t.last_updated = asf.last_updated
				AND up.days_from_today = 0
			GROUP BY t.trip_id
			ORDER BY up.days_from_today, t.start_time
			`
	}	
	
	try{
		mysql = await db.getClient("s");

		[data] = await mysql.query(query, [block_id])
		console.log(data)
		//get the trip_ids
		for(let row of data){
			trip_id_list.push(row.trip_id);
			console.log(row.trip_id)
		}

		// get trips times
		[d] = await mysql.query(tripTimesQuery, [static_feed_id, trip_id_list])
	}
	catch(e){
		console.error("Block getting error\n", e)
	}
	finally{
		if(mysql) mysql.release()
	}
	res.json([data, d]);
})


app.listen(3000, () => console.log("listening on port 3000"))