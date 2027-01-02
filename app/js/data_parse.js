LABEL = 0;
ID = 1;
const regex = /,(?=(?:(?:[^"]*"){2})*[^"]*$)/;
const com = require('./common.js');

// +++++++++++++++++++++++++ REAL TIME PARSING ++++++++++++++++++++++++++++++++

function vehicleParse(feed,data){
    try{
        switch(feed.type){
            case "default": 
            case "asm": 
            case "njt-rail":
            case "njt-bus":
            case "swiftly": return vehicleDefaultParse(feed,data);
            case "trimet" : return vehicleTriMetParse(feed, data.resultSet);
            case "umo" : return vehicleUmoParse(feed, data);
            case "hm" : return vehicleHoParse(feed, data);
        }
    } catch(e){
        console.error(e)
    }
        
}
function vehicleDefaultParse(feed,data){
    let feed_id = feed.id
    let vehicle_id=  feed.vehicle_id;

    let {header, entity} = data;
    if(!entity.length){return null}

    let cur_time = header.timestamp.low;
    let passed = cur_time-60;
    if(feed_id == 22) passed = cur_time-(60*3)

    let inVeh = new Set();
    let vId_location = (vehicle_id === "vehicle-label") ? LABEL : ID;

    let out = []

    for(let i = 0; i < entity.length; i++){
        let v = entity[i].vehicle;
        let timestamp = v.timestamp.low;
        // if were have no position, ignore
        if (!v.position) continue;
        // if data is old, ignore
        if(timestamp < passed){
            continue;
        }
    
        let vId;
        if(vId_location == ID){
            vId = v.vehicle.id
        }
        else{
            vId = v.vehicle.label
        }

        // if vehicle id not found
        if(feed_id === 2){vId = vId.replace("CTRAN", "")}

        if(inVeh.has(vId)){/*console.log("Repeat Vehicle", vId, "feed", feed+id*/continue;}
        inVeh.add(vId)

        let pos = v.position;
        let tId = null; // trip id
        let tStart = null; // trip start date
        let r = null;   // routes
        const s = pos.speed ?? null; //nullish coalescing operator
        const lon= pos.longitude;
        const lat= pos.latitude;
        const HAS_BEARING = Object.hasOwn(pos, "bearing"); 
        const bearing = HAS_BEARING ? pos.bearing : -1; //nullish coalescing operator
    
        if(v.trip != null){
            let trip = v.trip
            tId = trip.tripId;
            r = (trip.routeId != '') ? trip.routeId : null
            tStart = (trip.startDate != null && trip.startDate != "")? trip.startDate : null
        }
        out.push(feed_id,vId,tId,r,bearing,s,timestamp,lon,lat,tStart);
    }
    return out;
}
function vehicleTriMetParse(feed, data){
    let feed_id = feed.id

    let {queryTime, vehicle} = data;
    if(!vehicle.length){return [null, null]}

    let cur_time = queryTime;

    let inVeh = new Set();

    let out = []
    let c = 1;  // count for postgres
    for(let i = 0; i < vehicle.length; i++){
        let v = vehicle[i];
        let timestamp = Math.floor(v.time/1000);

        // if data is old, ignore
        if(v.expires < cur_time){
            continue;
        }
        // get vehicle id
        let vId = v.vehicleID;

        // if duplicate, move on
        if(inVeh.has(vId)){continue;}
        inVeh.add(vId) // add to set

        let r = v.routeNumber;   // routes
        let tId = null;
        let tStart = null;

        // keep track if dead heading to no add trip id
        const IS_DEADHEADING = (r == '921' || r == '922')

        // check if on route
        if(!IS_DEADHEADING){
            tId = v.tripID;
            tStart = com.epochToYMD(v.serviceDate).join('');
        }
        else { r = null;} // Yeah this needs a fix

        const lon= v.longitude;
        const lat= v.latitude;
        const bearing = v.bearing ?? -1; //nullish coalescing operator

        out.push(feed_id,vId,tId,r,bearing,null,timestamp,lon,lat, tStart);
    }
    return out;
}
function vehicleUmoParse(feed, data){
    let feed_id = feed.id;
    let {vehicle, lastTime} = data;
    if(!vehicle){return null}
    const seconds = Math.floor(lastTime.time / 1000)
    
    let out = []
    try{
        for(const v of vehicle){
            const speed = Math.floor(v.speedKmHr / 1.609)
            const r = v.routeTag

            out.push(feed_id, v.id, "", r, v.heading, speed, (seconds - v.secsSinceReport), v.lon, v.lat, null)
        }
    }
    catch(e){return null}
    return out
}
function vehicleHoParse(feed, data){    
    let feed_id = feed.id;
	
    const {value} = data;
    let out = []
	try{
		for(const row of value){
            let trip_id_parse = row.TripId.split("_")

			let v_id = row.VehicleId;
			let r_id = row.RouteName;
            let t_id = trip_id_parse[2];
            let lon = row.Longitude;
            let lat = row.Latitude;
            let time = Date.parse(row.VehicleReportTime) / 1000;

            let start_parse = row.TripStartTimeLocal.split('-');
            let start_date = Number(`${start_parse[0]}${start_parse[1]}${start_parse[2].slice(0, 2)}`)

            out.push(feed_id, v_id, t_id, r_id, -1, null, time, lon, lat, start_date)
		}
	}
	catch(e){
		console.error("Issue with: Houson metro")
	}
	return out
}

function tripsParse(feed, data, seconds){
    try{
        switch(feed.type){
            case "default": 
            case "asm": 
            case "swiftly":
            case "njt-bus":
            case "njt-rail": return tripsDefaultParse(feed, data, seconds);
            case "trimet" : return tripsTriMetPasrse(feed, data.resultSet, seconds);
        }
    } catch(e) {
        console.error("parse_error feed:", feed.id, e)
        return
    }
}

function tripsDefaultParse(feed, data, timestamp){
    let feed_id = feed.id;
    let collector = [];
    let currentYMD = com.epochToYMD(timestamp*1000).join('')

    let {header, entity} = data;
    if(!entity.length){return []}

    let cur_time = header.timestamp.low;
    let passed = cur_time-60;
    //if(feed_id == 22) passed = cur_time-(60*3)

    // set to prevent duplicate trips
    const trip_set = new Set();

    // loop trips
    for(const ent of entity){
        if(!ent.tripUpdate) continue;

        let t = ent.tripUpdate
        let trip_id = t.trip.tripId

        // if no trip, continue
        if(trip_id == ''){continue;}

        // if already done
        if (trip_set.has(trip_id)) continue;
        trip_set.add(trip_id)

        let timestamp = t.timestamp.low;
        // if data is old, ignore
        if(timestamp < passed){continue;}

        let start_date = (t.trip.startDate != null)? t.trip.startDate : null //currentYMD

        let vehicle_id = null
        try{vehicle_id = (feed.vehicle_id === "vehicle-label")? t.vehicle.label : t.vehicle.id;}
        catch(e){;}
        if(feed_id === 2 && vehicle_id != null){vehicle_id = vehicle_id.replace("CTRAN", "")}

        let trip_tag = '';
        if(start_date){
            trip_tag = "s-"+start_date;
        }
        else if(vehicle_id){
            trip_tag = "v-"+vehicle_id; 
        }

        let added_stops = new Set();

        // loop stop times
        let stop_times = t.stopTimeUpdate;
        for(const s of stop_times){
            let seq = s.stopSequence;
            let stop_id = s.stopId
            let epochNewArrival = (s.arrival != null) ? s.arrival.time.low : null;
			let epochNewDeparture = (s.departure != null) ? s.departure.time.low : null;

            // to prevent the same info and things from breaking
            let set_label = [trip_id, seq, stop_id].join('-');
            if (added_stops.has(set_label)) {continue}
            added_stops.add(set_label);

            collector.push([feed_id, trip_id,trip_tag, seq, stop_id, epochNewArrival,epochNewDeparture, timestamp])
        }
    }
    return collector
}
function tripsWorkerParse(feed, data, timestamp){
    let feed_id = feed.id;
    let collector = [];
    let currentYMD = com.epochToYMD(timestamp*1000).join('')

    let {header, entity} = data;
    if(!entity.length){return [null, null]}

    let cur_time = header.timestamp.low;
    let passed = cur_time-60;
    if(feed_id == 22) passed = cur_time-(60*3)

    // loop trips
    let i = 0;
    for(const ent of entity){
        if(!ent.tripUpdate) continue;

        let t = ent.tripUpdate
        let trip_id = t.trip.tripId

        if(!trip_id){continue;}

        let timestamp = ent.timestamp.low;
        // if data is old, ignore
        if(timestamp < passed){
            continue;
        }

        let start_date = (t.trip.startDate != null)? t.trip.startDate : null //currentYMD

        let vehicle_id = null
        try{vehicle_id = (feed.vehicle_id === "vehicle-label")? t.vehicle.label : t.vehicle.id;}
        catch(e){;}
        if(feed_id === 2 && vehicle_id != null){vehicle_id = vehicle_id.replace("CTRAN", "")}

        let trip_tag = '';
        if(start_date){
            trip_tag = "s-"+start_date;
        }
        else if(vehicle_id){
            trip_tag = "v-"+vehicle_id; 
        }

        // loop stop times
        let stop_times = t.stopTimeUpdate;
        for(const s of stop_times){
            let seq = s.stopSequence ?? -1
            let stop_id = s.stopId ?? ''
            let epochNewArrival = (s.arrival) ? (s.arrival.time)? s.arrival.time.low :null  : null;
            let epochNewDeparture = (s.departure) ? (s.departure.time)?s.departure.time.low :null : null;

            
            
            collector.push([feed_id, trip_id,trip_tag, seq, stop_id, epochNewArrival,epochNewDeparture, timestamp])
        }
    }
    return collector
}

function tripsTriMetPasrse(feed, data, timestamp){
    let feed_id = feed.id;
    let collector = [];

    // loop trips
    for(const t of data.trip){
        let trip_id = t.tripID
        let startDate = "s-"+(com.epochToYMD(t.scheduleDay).join(''))
        

        // if trip has no stops end
        if(!t.stop){
            continue;
        }

        //loop stops
        for(s of t.stop){
            if(s.isPassed){
                continue;
            }
            if(!s.adjustedArrival && !s.adjustedDeparture){
                continue;
            }

            let seq = s.stopSequence;
            let stop_id = s.locid;
            let epochNewArrival = Math.floor(s.adjustedArrival/1000); 
			let epochNewDeparture = Math.floor(s.adjustedDeparture/1000);

            collector.push([feed_id, trip_id, startDate, seq, stop_id, epochNewArrival,epochNewDeparture, timestamp]);

        }
    }
    return collector;
}

function alertsParse(feed, alertsData, timestamp){
    switch(feed.type){
        case "default": return alertsDefaultParse(feed, alertsData.entity, timestamp);
        case "trimet" : return alertsTriMetParse(feed, alertsData.resultSet.alert, timestamp);
        default : data = null; return; 
    } 
}

function alertsDefaultParse(feed, data, timestamp){
    let feed_id = feed.id;
    
    // iterate each alert element
    let main_alerts = []
    let informed_alerts = []
    for (const ele of data){
        // check if something is there
        if(!ele.alert){continue;}

        const id = ele.id; // alert id
        let alert = ele.alert; 

        // get element of this alert
        let activePeriod_end = null
        let activePeriod_start = null
        let cause = (alert.cause)? alert.cause : 0
        let effect = (alert.effect)? alert.effect : 0

        let header = (alert.headerText) ? alert.headerText.translation[0].text: null
        let desc = (alert.descriptionText) ? alert.descriptionText.translation[0].text : null
        let url = (alert.url) ? alert.url.translation[0].text : null;

        let serverity = (alert.severityLevel) ? alert.severityLevel : 0

        if(alert.activePeriod.length){
            let activePeriod = alert.activePeriod
            let activePeriodBegin = activePeriod[0];
            let activePeriodFinish = activePeriod[activePeriod.length - 1]

            if(activePeriodBegin.start) activePeriod_start = activePeriodBegin.start.low;
            if(activePeriodFinish.end) activePeriod_end = activePeriodFinish.end.low;
        }


        main_alerts.push([
            feed_id, 
            id, 
            header, 
            desc, 
            url, 
            cause,
            effect, 
            activePeriod_start, 
            activePeriod_end,
            serverity,
            timestamp
        ])

        // get informed entity
        let informed = alert.informedEntity
        let added_set = new Set();
        if(informed){
            if(informed.length){
                for(const entity of informed){
                    let route_id = (entity.routeId) ? entity.routeId : null
                    let stop_id = (entity.stopId) ? entity.stopId : null
                    let label = [route_id, stop_id].join(',');
                    if (added_set.has(label)) {continue}
                    added_set.add(label);
                    informed_alerts.push([feed_id, id, route_id, stop_id, timestamp])
                }
            }
        }
    }
    return [main_alerts, informed_alerts]
}
function alertsTriMetParse(feed, alertsData, timestamp){
    let feed_id = feed.id;
    // iterate each alert element
    let main_alerts = []
    let informed_alerts = []
    for (const ele of alertsData){
        // check if something is there
        if(!ele){continue;}

        const id = ele.id; // alert id
        const routes = ele.route
        const location = ele.location

        // get element of this alert
        let activePeriod_end = (ele.end)? Math.floor(ele.end / 1000) : null
        let activePeriod_start = (ele.begin)? Math.floor(ele.begin / 1000) : null
        let cause = null
        let effect = null

        let header = (ele.header != '') ? ele.header_text : null
        let desc = ele.desc
        let url = ele.info_link_url
        let serverity = null

        //locate if not serving
        if(location){effect = Number(location[0].no_service_flag)}

        main_alerts.push([
            feed_id, 
            id, 
            header, 
            desc, 
            url, 
            cause,
            effect, 
            activePeriod_start, 
            activePeriod_end,
            serverity,
            timestamp
        ])
        

        // if we have route
        if(routes){
            for(const route of routes){
                let route_id = route.id

                //get locations to match routes and stops
                if(location){
                    for(const stop of location){
                        let stop_id = stop.id
                        informed_alerts.push([feed_id, id, route_id, stop_id, timestamp])
                        
                    }
                }
                else {
                    informed_alerts.push([feed_id, id, route_id, null, timestamp])
                    
                }
            }
        }
        // else try location
        else if(location) {
            for(const stop of location){
                let stop_id = stop.id
                informed_alerts.push([feed_id, id, null, stop_id, timestamp])
                
            }
        }
        
    }
    return [main_alerts, informed_alerts];
}
// +++++++++++++++++++++ STATIC GTFS PARSE +++++++++++++++++

function parseAgency(feed_id, data, timezones){
    data[0] = data[0].replaceAll('\"', '');
    let fl = data[0].split(regex)

    let idIndex = fl.indexOf("agency_id");
    let nameIndex = fl.indexOf("agency_name");
    let timezoneIndex = fl.indexOf("agency_timezone")

    const HAS_AGENCY_COL = (idIndex != -1)

    let returnValues = []

    let id_counter = 1;

    let main_id = null
    let row_count = 0;

    for(let i = 1; i < data.length;i++){
        if(data[i] == ''){continue;}
        let line = data[i].split(regex);
        line = purifyArray(line)

        let agency_id
        if(!HAS_AGENCY_COL){
            agency_id = String(id_counter);
            id_counter++;
        }
        else{agency_id = line[idIndex]}

        let name = line[nameIndex]
        let time = timezones[line[timezoneIndex]];

        // get the main agency_id
        if(!main_id) main_id = agency_id

        returnValues.push(feed_id, agency_id ,name, time)
        row_count++;
    }

    return [returnValues, main_id, row_count];
}

function parseRoutes(feed_id, data, route_agency_map, main_agency_id) {
    data[0] = data[0].replaceAll('\"', '')
    let fL = data[0].split(regex);
    let routeIndex = fL.indexOf("route_id");
    let short_nameIndex = fL.indexOf("route_short_name");
    let long_nameIndex = fL.indexOf("route_long_name");
    let colorIndex = fL.indexOf("route_color")
    let colorTextIndex = fL.indexOf("route_text_color")
    let typeIndex = fL.indexOf("route_type")
    let agency_idIndex = fL.indexOf("agency_id")

    const HAS_AGENCY_COL = (agency_idIndex != -1)

    let returnValues = [];
    for(let i = 1; i<data.length ;i++){
        if(data[i] == ''){continue;}
        //data[i] = data[i]
        let line = data[i].split(regex);

        let routeId = line[routeIndex];
        let short_name = (line[short_nameIndex] != "")? line[short_nameIndex] : null;
        let long_name = (line[long_nameIndex] != "")? line[long_nameIndex] : null;
        let color = null;
        let colorText = null;
        let type = line[typeIndex];

        let agency_id = (HAS_AGENCY_COL)? line[agency_idIndex] : main_agency_id

        if(colorIndex != -1){color = line[colorIndex];}
        if(colorTextIndex != -1){colorText = line[colorTextIndex];}


        let final_data = [feed_id, routeId, agency_id, type,short_name, long_name, color, colorText]

        final_data = purifyArray(final_data)

        route_agency_map[final_data[1]] = final_data[2]

        returnValues.push(final_data)
    }

    return returnValues;
}
function parseStops(feed_id, data){
    data[0] = data[0].replaceAll('\"', '')
    let fL = data[0].split(regex);
    let stopIdIndex = fL.indexOf("stop_id")
    let latIndex = fL.indexOf("stop_lat");
    let lonIndex = fL.indexOf("stop_lon");
    let nameIndex = fL.indexOf("stop_name")
    let timezoneIndex = fL.indexOf("stop_timezone")
    let codeIndex = fL.indexOf("stop_code")
    let parentIndex = fL.indexOf("parent_station");

    let stopData = [];

    for(let i = 1; i < data.length; i++){
        if(data[i] == ''){continue;}
        let stop = data[i].split(regex);
        stop = purifyArray(stop);

        let stopId = stop[stopIdIndex];
        let stopLon = stop[lonIndex].replaceAll('\"','');
        let stopLat = stop[latIndex].replaceAll('\"','');
        let code = stop[codeIndex];
        let parent = stop[parentIndex];

        if(stopLon == '') stopLon = 0;
        if(stopLat == '') stopLat = 0;
        let time = (timezoneIndex !=- 1)? stop[timezoneIndex]: null
        if(time == ""){time = null}

        stopData.push(feed_id, stopId, Number(stopLon), Number(stopLat), stop[nameIndex], code, parent, time);
    }
    return stopData
}
function parseShapes(feed_id, data, shape_route_map, route_agency_map, shapes_map){
    data[0] = data[0].replaceAll("\"","")
    fLine = data[0].split(",")
    distIndex = fLine.indexOf("shape_dist_traveled")
    shapeIdIndex = fLine.indexOf("shape_id")
    shapeLatIndex = fLine.indexOf("shape_pt_lat")
    shapeLonIndex = fLine.indexOf("shape_pt_lon")
    shapeSeqIndex = fLine.indexOf("shape_pt_sequence")

    shapeIds = {}

    // collect all needed for each shape
    for(let i = 1; i < data.length; i++){
        if(data[i] == ''){continue;}
        data[i] = data[i].replaceAll("\"","")
        let line = data[i].split(regex);

        let shapeId = line[shapeIdIndex];
        let shapeLat = line[shapeLatIndex];
        let shapeLon = line[shapeLonIndex];
        let seq = Number(line[shapeSeqIndex]);
        // add to collector
        if(!(shapeId in shapeIds)){
            shapeIds[shapeId] = []
        }
        shapeIds[shapeId].push({coord:[shapeLon, shapeLat], seq:seq})
    }
    // sort each shape
    let shapesData = [];
    let values = [];
    let p = 1;
    for(let key in shapeIds){
        //can't have one point
        if(shapeIds[key].length < 2){continue};
        // add to global map bc we filted single dots
        shapes_map.add(key);
        shapeIds[key] = com.mergeSortIn(shapeIds[key], "seq")

        // generate out string of all point contatinated
        
        let holder = []
        for(let point of shapeIds[key]){
            holder.push(point.coord[0] + " " + point.coord[1]);
        }
        let string = `LINESTRING(${holder.join(", ")})`
        
        values.push(`($${p++}, $${p++}, ST_SetSRID(ST_GeomFromText($${p++}), 4326), $${p++})`)
        let agency = route_agency_map[shape_route_map[key]]
        shapesData.push(feed_id, key, string, agency);
    }

    return [shapesData, values];    
}
function parseTrips(feed_id, data, seconds, shape_route_map, route_agency_map, shapes_map){
    data[0] = data[0].replaceAll('\"', '');
    let fl = data[0].split(regex)
    let trip_idIndex = fl.indexOf("trip_id");
    let service_idIndex = fl.indexOf("service_id")
    let route_idIndex = fl.indexOf("route_id")
    let shape_idIndex = fl.indexOf("shape_id");
    let block_idIndex = fl.indexOf("block_id");
    let headsignIndex = fl.indexOf("trip_headsign");
    let returnValues = []
    for(let i = 1; i < data.length;i++){
        if(data[i] == ''){continue;}
        let line = data[i].split(regex);

        let trip_id = line[trip_idIndex].replaceAll('\"', '');
        let service_id = line[service_idIndex].replaceAll('\"', '');
        let route_id = line[route_idIndex].replaceAll('\"', '');
        let shape_id = line[shape_idIndex].replaceAll('\"', '');
        let block_id = null;
        if(block_idIndex != -1){block_id = line[block_idIndex].replaceAll('\"', '')}
        let headsign = null;
        if(headsignIndex != -1){
            headsign = line[headsignIndex].replaceAll('\"', '')
            if(headsign == '') headsign = null;
        }

        if(shape_id == ''){shape_id = null}
        // check if that shape exists. Thanks translink lol
        if (shape_id) {if (!shapes_map.has(shape_id)) continue;}
        let d = purifyArray([feed_id, trip_id, route_id,service_id, block_id, shape_id, headsign, seconds])
    
        // check if valid shape to agency
        let s_id = d[5]
        let r_id = d[2]

        let shape_agency = route_agency_map[shape_route_map[s_id]]
        let route_agency = route_agency_map[r_id]

        // if shape_id is not null
        if(s_id){
            if(!shape_route_map[s_id]){
                shape_route_map[s_id] = r_id;
            }
            else {
                if(shape_agency != route_agency){                    
                    console.error("shape: ", s_id, (s_id == ""))
                    console.error("another agency for shape!", `${s_id} to shape agency ${shape_agency} is to route agency ${route_agency}`);                
                }
            }
        }
        

        returnValues.push(d)
    }

    return returnValues;
}
function parseTripStops(feed_id, data){
    let fl = data[0].replaceAll('\"', '');
    fl = fl.split(regex)
    let trip_idIndex = fl.indexOf("trip_id");
    let arrivalIndex = fl.indexOf("arrival_time")
    let departIndex = fl.indexOf("departure_time")
    let seqIndex = fl.indexOf("stop_sequence");
    let headsignIndex = fl.indexOf("stop_headsign");
    let stopIdIndex = fl.indexOf("stop_id");

    let returnTripsStops = []
    let returnTripStartEnd = {}

    // add all stops
    for(let i = 1; i < data.length;i++){
        if(data[i] == ''){continue;}
        let line = data[i].split(regex);

        let trip_id = line[trip_idIndex].replaceAll('\"', '');
        let seq = Number(line[seqIndex].replaceAll('\"', ''));
        let stop_id = line[stopIdIndex].replaceAll('\"', '');
        let headsign = null;

        if(headsignIndex != -1){
            headsign = line[headsignIndex].replaceAll('\"', '')
            if(headsign == '') headsign = null;
        }

        // initialize trip for map
        if(!Object.hasOwn(returnTripStartEnd, trip_id)){
            returnTripStartEnd[trip_id] = {
                start: null,
                end:null,
                end_seq: 0,
                headsign: null
            }
        }

        let arrival_time = null
        // parse times
        if(line[arrivalIndex].replaceAll('\"', '') != ''){
            arrival_time = com.timeToSeconds(line[arrivalIndex].replaceAll('\"', ''));
        }
        if(line[departIndex].replaceAll('\"', '') != ''){
            departure_time = com.timeToSeconds(line[departIndex].replaceAll('\"', ''));
        }

        
        if(returnTripStartEnd[trip_id].start == null){
            let time = arrival_time;
            if(!time) time = departure_time;
            returnTripStartEnd[trip_id].start = time
            returnTripStartEnd[trip_id].headsign = headsign
        }

        if(returnTripStartEnd[trip_id].end_seq < seq){
            let time = arrival_time;
            if(!time) time = departure_time;
            
            if(time) {returnTripStartEnd[trip_id].end = time; returnTripStartEnd[trip_id].end_seq = seq; } 
        }
        returnTripsStops.push(purifyArray([feed_id, trip_id, seq,stop_id, arrival_time, departure_time,headsign]))
    }

    let finalStartEnd = []

    for(const [key, value] of Object.entries(returnTripStartEnd)){
        finalStartEnd.push(purifyArray([feed_id, key, value.start, value.end, value.headsign]))
    }

    // add begining and end
    return [returnTripsStops, finalStartEnd];
}
function parseCalendarDates(feed_id, data, sid_set){
    let fl = data[0].replaceAll('\"', '');
    fl = fl.split(regex)
    let service_idIndex = fl.indexOf("service_id")
    let dateIndex = fl.indexOf("date");
    let expIndex =  fl.indexOf("exception_type");

    let returnValues = []
    for(let i = 1; i < data.length;i++){
        if(data[i] == ''){continue;}
        data[i] = data[i].replaceAll('\"', "")
        let line = data[i].split(regex);

        let service_id = line[service_idIndex];
        let date = line[dateIndex];
        let exp = line[expIndex];

        returnValues.push(purifyArray([feed_id, service_id, date, exp]))
        sid_set.add(service_id)
    }

    return returnValues;
}
function parseCalendar(feed_id, data, sid_set){
    let fl = data[0].replaceAll('\"', '');
    fl = fl.split(regex)
    let service_idIndex = fl.indexOf("service_id")
    let mondayIndex = fl.indexOf("monday");
    let tuesdayIndex =  fl.indexOf("tuesday");
    let wednesdayIndex = fl.indexOf("wednesday");
    let thursdayIndex = fl.indexOf("thursday")
    let fridayIndex = fl.indexOf("friday");
    let saturdayIndex = fl.indexOf("saturday");
    let sundayIndex = fl.indexOf("sunday");
    let startIndex = fl.indexOf("start_date");
    let endIndex = fl.indexOf("end_date");

    let returnValues = []
    for(let i = 1; i < data.length;i++){
        if(data[i] == ''){continue;}
        let line = data[i].replaceAll("\"")
        line = line.split(regex);

        let service_id = line[service_idIndex];
        let monday = line[mondayIndex];
        let tuesday = line[tuesdayIndex];
        let wednesday = line[wednesdayIndex];
        let thursday = line[thursdayIndex];
        let friday = line[fridayIndex];
        let saturday = line[saturdayIndex];
        let sunday = line[sundayIndex];
        let start_date = line[startIndex];
        let end_date = line[endIndex];


        returnValues.push(purifyArray([feed_id, service_id, monday, tuesday, wednesday, thursday, friday, saturday, sunday, start_date, end_date]))
        sid_set.add(service_id)
    }

    return returnValues;
}

function getStaticAgencies(data){
    data[0] = data[0].replaceAll('\"', '');
    let fl = data[0].split(regex)

    let idIndex = fl.indexOf("agency_id");
    let nameIndex = fl.indexOf("agency_name");
    let timezoneIndex = fl.indexOf("agency_timezone")

    const HAS_AGENCY_COL = (idIndex != -1)

    let returnValues = []

    let id_counter = 1;

    let main = null

    for(let i = 1; i < data.length;i++){
        if(data[i] == ''){continue;}
        let line = data[i].split(regex);

        let agency_id
        if(!HAS_AGENCY_COL){
            agency_id = String(id_counter);
            id_counter++;
        }
        else{agency_id = line[idIndex]}

        

        let name = line[nameIndex]
        let time = line[timezoneIndex];

        let final_data = [ agency_id ,name, time]
        final_data = purifyArray(final_data)

        if(!main) main = final_data[1]

        returnValues.push(final_data)
    }
    return returnValues
}

function getAllServiceIDs(feed_id,calender, calendarDates, seconds, sid_set){
    // put as array data
    let setData = [...sid_set]
    let finalData = []

    for (service_id of setData){
        finalData.push(purifyArray([feed_id, service_id, seconds]))
    }
    return finalData
}

function purifyArray(final_data){
    for(let i = 0; i<=final_data.length; i++){
        let line = final_data[i]
        if(typeof(line) === "string") {final_data[i] = line.replaceAll("\"", "").replaceAll('﻿','');}
    }
    return final_data
}

module.exports = {
    vehicleParse,
    tripsParse,
    tripsWorkerParse,
    alertsParse,
    parseRoutes,
    parseStops,
    parseShapes,
    parseTrips,
    parseTripStops,
    parseCalendarDates,
    parseCalendar,
    getAllServiceIDs,
    parseAgency,
    getStaticAgencies
}