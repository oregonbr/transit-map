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
	res.sendFile(__dirname + '/pages/public/index.html')
});

app.get("/admin", isAuthen, (req, res) => {
	res.sendFile(__dirname + '/pages/admin/index.html')
});

app.get("/admin/:page", isAuthen, (req, res) => {
	res.sendFile(path.join(__dirname, "pages/admin", `${req.params.page}.html`))
});
app.get("/admin/common/header", isAuthen, (req, res) => {
	res.sendFile(path.join(__dirname, "pages/admin/common/header.html"))
});
app.use("/admin/css", isAuthen, express.static(path.join(__dirname, "pages/admin/css")));
app.use("/admin/js", isAuthen, express.static(path.join(__dirname, "pages/admin/js")));

app.use("/css", express.static(path.join(__dirname, "pages/public/css")));
app.use("/js", express.static(path.join(__dirname, "pages/public/js")));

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

app.use("/stops", require("./js/router_stops.js"));
app.use("/map", require("./js/router_map.js"));
app.use("/vehicles", require("./js/router_vehicles.js"));
app.use("/trips", require("./js/router_trips.js"));
app.use("/be", isAuthen, require("./js/router_backend.js"));

app.get("/test", async (req, res)=>{
	await real.upsertAlerts();
	//await ma.updateAllUpcommingSIDs()
	res.json({"sd": "ds"})
})

/****************************************************************
 * 							INFO GETTERS						*
 ****************************************************************/
app.get("/agencyData", async(req, res)=>{
	let ageQuery = "SELECT agency_id, code, title, title_stort, color, timezone FROM agencies";

	let [o] = await db.getMySql().query(ageQuery)

	res.json(o)

})

// get shape
app.post("/shape", async (req, res) => {
	const {static_feed_id, shape_id} = req.body;
	let result;
	try{
		let shapesQuery = `
				SELECT ST_AsGeoJSON(geom) AS geojson
				FROM shape
				WHERE static_feed_id = $1
				AND id = $2`

		result = await db.pgPool().query(shapesQuery, [static_feed_id, shape_id]);
	}
	catch(e){
		console.error("shape Error \n", e)
	}
	//console.log(result)
	res.json(JSON.parse(result.rows[0].geojson))
})

// get vehicles in bounding box
// will not return geojson!
// app.get('/vehicles', async (req, res)=>{
	
// 	const [minLng, minLat, maxLng, maxLat ] = req.query.bbox.split(",");
// 	const {onScreen, selected, stale_time} = req.query;
// 	//console.log(req.query)

// 	let or = '';
// 	let conditions = []
// 	let values = []
// 	// bbox
// 	values.push(minLng, minLat, maxLng, maxLat);
// 	conditions.push(`(geom && ST_MakeEnvelope($1, $2, $3, $4, 4326))`);

// 	// optional
// 	if(onScreen){conditions.push(`rf.display_type IN (${onScreen})`)} 
// 	if(stale_time){values.push(Number(stale_time)*60);
// 		conditions.push(`vp.timestamp >= NOW() - ($${values.length} * INTERVAL '1 second')`);}

// 	if(selected){
// 		let d = selected.split('-');
// 		let real_feed_id = Number(d[0]);
// 		let vehicle_id = d[1];
// 		values.push(real_feed_id, vehicle_id)
// 		or = `OR (real_feed_id = $${values.length -1}::integer AND vehicle_id = $${values.length}::text)`

// 	}

//     const query = `
// 		SELECT
// 			real_feed_id,
// 			vehicle_id,
// 			trip_id,
// 			route_id,
// 			bearing,
// 			timestamp,
// 			start_date,
// 			ST_X(geom) AS lon,
// 			ST_Y(geom) AS lat
// 		FROM vehicle_position vp
// 		LEFT JOIN real_feed rf
// 			ON rf.id = vp.real_feed_id
// 		WHERE (${conditions.join(" AND ")})
// 		${or}
//     `;
// 	//console.log(query)
// 	let postgre;
// 	let result
// 	try{
// 		result = await db.pgPool().query(query, values);
		
// 	}
// 	catch(e){
// 		console.error(e, query);
// 		return res.status(500).send('Tile error');
// 	}
// 	finally{
// 		if(postgre) postgre.release();
// 	}

// 	// FINAL JSON	
// 	let returnJson = {
// 		vehicles: result.rows
// 	}

// 	// if data was recieved
// 	if (!result) {return res.json(returnJson)};

// 	// get trip_ids
// 	let trips_set = new Set()
// 	for(const row of result.rows){
// 		if(row.trip_id != null){
// 			let o = row.real_feed_id+ "*" +row.trip_id
// 			trips_set.add(o);
// 		}
// 	}
// 	// get trip data
// 	if(trips_set.size){
// 		let pairs = []
// 		for(const key of trips_set){
// 			const [real_feed_id, trip_id] = key.split("*");
//   			pairs.push([Number(real_feed_id), trip_id]);
// 		}

// 		const placeholders = pairs.map(() => "(?, ?)").join(",");
// 		const values = pairs.flat();
// 		let mysql;
// 		try{
// 			// const [tripRows] = await db.getMySql().query(`
// 			// SELECT 
// 			// 	t.static_feed_id,
// 			// 	t.trip_id, 
// 			// 	t.route_id, 
// 			// 	t.block_id,
// 			// 	t.shape_id,
// 			// 	t.headsign,
// 			// 	t.start_time,
// 			// 	t.end_time,
// 			// 	r.short_name, 
// 			// 	r.long_name,
// 			// 	r.type,
// 			// 	r.color,
// 			// 	r.color_text,
// 			// 	EXISTS (
// 			// 		SELECT 1
// 			// 		FROM alerts_informed ai
// 			// 		WHERE rf.parent_static_id = t.static_feed_id
// 			// 		AND ai.route_id = t.route_id
// 			// 	) AS has_alert

// 			// FROM trips t
// 			// JOIN routes r
// 			// 	ON t.static_feed_id = r.static_feed_id
// 			// 	AND t.route_id = r.route_id
// 			// JOIN real_feeds rf
// 			// 	ON rf.parent_static_id = t.static_feed_id

// 			// WHERE (rf.id, t.trip_id) IN (${placeholders})
// 			// ORDER BY t.trip_id;
// 			// `, values);
// 			// returnJson.trips = tripRows
// 		}
// 		catch(e){
// 			console.error("Mysql vehicle trips fetch \n" ,e)
// 		}
// 	}
//     res.json(returnJson);
// })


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
		FROM trip_stop st
		JOIN trip t
		ON st.agency_id = t.agency_id
		AND st.trip_id = t.trip_id
		JOIN service_ids si
		ON si.agency_id = t.agency_id
		AND si.service_id = t.service_id
		JOIN upcomming_service_ids up
		ON up.agency_id = t.agency_id
		AND up.service_id = t.service_id
		WHERE st.agency_id = $1
		AND st.feed_index = $2
		AND st.stop_id = $3
		AND si.last_updated >= $4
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
		SELECT rf.id AS real_feed_id, ssa.site_agency_id
		FROM real_feed rf

		JOIN static_site_agency ssa
		ON  (
			rf.parent_static_id = ssa.static_feed_id
			AND rf.parent_static_agency_id = ssa.static_agency_id
		)
	`
	let mysql = await db.pgPool().connect();
	let o = await mysql.query(q)

	let agency_real_site_map = {}
	for(const r of o.rows){
		agency_real_site_map[r.real_feed_id] = r.site_agency_id
	}

	const agency_query = `
		SELECT a.id, a.code, a.title, a.title_short, a.color, t.name, ssa.static_feed_id FROM agency a
		LEFT JOIN static_site_agency ssa
			ON ssa.site_agency_id = a.id
		LEFT JOIN timezone t
			ON t.id = a.timezone_id`;
	const a = await mysql.query(agency_query)
	mysql.release()

	let agencies = {}
	for(const agency of a.rows){
		agencies[agency.id] = agency
		delete agencies[agency.id].id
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

// before I foreget what this does, it is to id if an agency has an alert
app.post("/agencies/in-view-center", async(req, res)=> {
	const {lng, lat} = req.body;
	// sooo, get local static feed,
	// What static agency is that associated woth?
	// does that have a real id with an alert?
	// What is the site agency
	// Ok ai optimized it, idea is similar
    try {
        const query = `
			WITH center AS (
				SELECT ST_SetSRID(
					ST_MakePoint($1, $2),
					4326
				)::geography AS geom
			)

			SELECT
				ssa.site_agency_id::integer AS id,

				EXISTS (
					SELECT 1
					FROM real_feed rf
					JOIN alert_informed ai
						ON ai.real_feed_id = rf.id
					LEFT JOIN route r
						ON r.static_feed_id = rf.parent_static_id
						AND r.id = ai.route_id

					WHERE rf.parent_static_id = ssa.static_feed_id
					AND (
						(
							ai.route_id IS NOT NULL
							AND r.static_agency_id = ssa.static_agency_id
						)
						OR
						(
							ai.route_id IS NULL
							AND ai.stop_id IS NULL
						)
					)
					AND rf.alerts IS NOT NULL
				) AS has_alert

			FROM static_site_agency ssa
			CROSS JOIN center c

			WHERE EXISTS (
				SELECT 1
				FROM shape sh
				WHERE sh.static_feed_id = ssa.static_feed_id
				AND ST_DWithin(
					sh.geom::geography,
					c.geom,
					16093.4
				)
			)
		`;
        const { rows } = await db.pgPool().query(query, [lng,lat]);

		let agencies = []
		let has_alerts = []
		for (const row of rows) {
			agencies.push(row.id)
			if(row.has_alert) has_alerts.push(row.id);
		}
		
		res.status(200).json({success:"ok", data:{agencies, has_alerts}})

    } catch (err) {
        console.error(err);
        res.status(500).json({success:"error", error: 'Failed to find agencies. Code 5324', message: err});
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
			ssa.site_agency_id::integer AS parent_agency_id,
			a.description,
			a.header,
			a.url,
			a.active_start::bigint,
			a.active_end::bigint,
			ai.route_id
		FROM alert a

		JOIN alert_informed ai
			ON ai.real_feed_id = a.real_feed_id
			AND ai.alert_id = a.id

		LEFT JOIN real_feed rf
			ON rf.id = a.real_feed_id

		LEFT JOIN route r
			ON r.static_feed_id = rf.parent_static_id
			AND r.id = ai.route_id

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
		ssa.site_agency_id = $1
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
		FROM alert a
		JOIN alert_informed ai
			ON ai.real_feed_id = a.real_feed_id
			AND ai.alert_id = a.id

		LEFT JOIN real_feed rf
			ON rf.id = a.real_feed_id

		LEFT JOIN route r
			ON r.static_feed_id = rf.parent_static_id
			AND r.id = ai.route_id

		LEFT JOIN static_site_agency ssa
		ON (
			ssa.static_feed_id = r.static_feed_id
			AND ssa.static_agency_id = r.static_agency_id
		)
		OR (
			ssa.static_feed_id = rf.parent_static_id
		)

		WHERE
		ssa.site_agency_id = $1
		AND (
			ai.route_id IS NOT NULL
			OR
			(ai.route_id IS NULL AND ai.stop_id IS NULL)
		)
		AND r.id IS NOT NULL
	`
	let mysql = null
	let result = null
	let r = null
	try{
		mysql = await db.pgPool().connect();
		result = (await mysql.query(query, [agency_id])).rows
		r = (await mysql.query(routes, [agency_id])).rows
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
		
	try{
		mysql = await db.pgPool().connect();

			// if we have a start_date
		if(start_date != null){
			// get the say at this start date
			const weekday = com.getYMDtoDayName(start_date);
			query = `
			SELECT 
				t.id,
				r.short_name,
				COALESCE(t.headsign, r.long_name) AS headsign,
				r.color,
				r.color_text,
				t.start_time,
				t.end_time,
				COUNT(ts.sequence) AS stop_count

			FROM trip t
			JOIN route r
				ON r.static_feed_id = t.static_feed_id
				AND r.id = t.route_id
			LEFT JOIN trip_stop ts
				ON ts.static_feed_id = $2
				AND ts.trip_id = t.id
			JOIN (
				SELECT DISTINCT s.service_id
				FROM (
					SELECT c.service_id
					FROM calendar c
					WHERE c.static_feed_id = $2
					AND c.start_date <= $3
					AND c.end_date >= $3
					AND c.${weekday} = true

					UNION

					SELECT cd.service_id
					FROM calendar_date cd
					WHERE cd.static_feed_id = $2
					AND cd.date = $3
					AND cd.exception_type = 1
				) s
				LEFT JOIN calendar_date cd2
					ON cd2.service_id = s.service_id
					AND cd2.static_feed_id = $2
					AND cd2.date = $3
					AND cd2.exception_type = 2
				WHERE cd2.service_id IS NULL
			) valid_si
			ON t.service_id = valid_si.service_id

			WHERE t.static_feed_id = $2
				AND t.block_id = $1
			GROUP BY
				t.id,
				r.short_name,
				t.headsign,
				r.long_name,
				r.color,
				r.color_text,
				t.start_time,
				t.end_time
			ORDER BY t.start_time
			`
		//console.log(query.substring(1000, 1090));
			data = (await mysql.query(query, [block_id, static_feed_id, start_date])).rows;
		}
		else{
			query = `SELECT 
					t.id,
					r.short_name,
					COALESCE(t.headsign, r.long_name) AS headsign,
					r.color,
					r.color_text,
					t.start_time,
					t.end_time,
					COUNT(ts.sequence) AS stop_count
			
				FROM trip t 
				
				JOIN route r
					ON r.static_feed_id = t.static_feed_id
					AND r.id = t.route_id
				LEFT JOIN trip_stop ts
					ON ts.static_feed_id = ${static_feed_id}
					AND ts.trip_id = t.id	

				JOIN upcomming_service up
					ON up.static_feed_id = t.static_feed_id
					AND up.service_id = t.service_id

				JOIN static_feed asf
					ON asf.id = t.static_feed_id

				WHERE t.static_feed_id = ${static_feed_id} 
					AND t.block_id = $1
					AND up.days_from_today = 0
				GROUP BY t.id,
				up.days_from_today,
				r.short_name,
				t.headsign,
				r.long_name,
				r.color,
				r.color_text,
				t.start_time,
				t.end_time
				ORDER BY up.days_from_today, t.start_time
				`
				data = (await mysql.query(query, [block_id])).rows;
				console.log(data)
		}	
		
		//get the trip_ids
		for(let row of data){
			trip_id_list.push(row.id);
		}

		let tripTimesQuery = `
			SELECT * FROM trip_stop ts
			JOIN stop s
				ON s.static_feed_id = ts.static_feed_id
				AND s.id = ts.stop_id
			LEFT JOIN trip t
				ON t.static_feed_id = ts.static_feed_id 
				AND t.id = ts.trip_id
			WHERE ts.static_feed_id = $1
				AND ts.trip_id IN ${db.pgPlaceholder(1, trip_id_list.length, 2)}
			
			ORDER BY ts.arrival_time, ts.sequence `	

		// get trips times
		console.log(tripTimesQuery)
		d = (await mysql.query(tripTimesQuery, [static_feed_id, trip_id_list].flat())).rows;
	}
	catch(e){
		console.error("Block getting error\n", e)
	}
	finally{
		if(mysql) mysql.release()
	}
	res.json([data, d]);
})

app.post("/block", async (req, res) => {
	
})

app.listen(3000, () => console.log("listening on port 3000"))