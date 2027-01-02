const fsd = require("fs");//def;
const fs = require("node:fs/promises");
const cron = require('node-cron');
const db = require('../db.js');

const GtfsRealtimeBindings = require("gtfs-realtime-bindings");

////////////------------------TIME----------------

const SERVER_KEY = process.env.SERVER_KEY;

/**
 * 
 * @param {string} status if thinks is ok
 * @param {string} action what to do
 * @param {Object} data what trsults are
 */
async function sendToWS(channel, status, action, data = null){
	await fetch("http://127.0.0.1:3001/internal/event", {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			"Authorization": SERVER_KEY
		},
		body: JSON.stringify(
			{
				channel:channel,
				content:{
					status: status,
					action: action,
					data: data
				}
			}
		)
	});
}

function getGMTTime(){
	const date = new Date();
	const year = date.getFullYear();
	const month = date.getMonth();
	const day = date.getDate();
	const gmtTime = Date.UTC(year, month, day);
	//console.log(epochToDate(gmtTime), "gtm", gmtTime)
	return Number(gmtTime);
}	
function epochToDate(time){
		date = new Date(time)
		year = date.getFullYear()
		month = date.getMonth()+1;
		day = date.getDate();
		var hours = date.getHours();
		var minutes = date.getMinutes();
		let seconds = date.getSeconds();
		if (minutes < 10){minutes = "0"+minutes;}
		if (seconds < 10){seconds = "0"+seconds;}
		let ap = "AM"
		if(hours > 11){ap = "PM";}
		if(hours > 12){hours = hours-12;}
		//return month+"-"+day+"-"+year+" "+hours+":"+minutes + ":"+seconds+" " + ap
		return month+"-"+day+"-"+year+" "+hours+":"+minutes + " " + ap
}				
function epochToTimeHour(time){
	const date = new Date(time);
	var hours = date.getHours();
	var minutes = date.getMinutes();
	let seconds = date.getSeconds();
	return combineTime(hours, minutes, seconds);
}	
function epochToDateUTC(time){
	const date = new Date(time)
	let year = date.getUTCFullYear();
	let month = date.getUTCMonth();
	let day = date.getUTCDate();
	let hours = date.getUTCHours();
	let minutes = date.getUTCMinutes();
	let seconds = date.getUTCSeconds();
	if (minutes < 10){minutes = "0"+minutes;}
	if (seconds < 10){seconds = "0"+seconds;}
	let ap = "AM"
	if(hours > 11){ap = "PM";};
	if(hours > 12){hours = hours-12;};
	
	//console.log(date, hours,minutes,"1")
	return month+"-"+day+"-"+year+" "+hours+":"+minutes + " " + ap
}	
function epochToTimeHourUTC(time){
	const date = new Date(time)
	let hours = date.getUTCHours();
	let minutes = date.getUTCMinutes();
	let seconds = date.getUTCSeconds();
	return combineTime(hours, minutes, seconds);
}	
function timeToSeconds(iTime){
	const times = iTime.split(":")
	const hour = Number(times[0]) * 3600
	const min = Number(times[1]) * 60
	const seconds = Number(times[2])
	//console.log(hour , min , seconds, iTime, Number(hour + min + seconds))
	return (Number(hour + min + seconds))
}
function epochToYMD(time){
	const date = new Date(time)
	const year = date.getUTCFullYear().toString();
	const month = (date.getUTCMonth() + 1).toString();
	const day = (date.getUTCDate()).toString();
	
	return [year,month.padStart(2, "0"),day.padStart(2, "0")]
}
const weekday = ["sunday","monday","tuesday","wednesday","thursday","friday","saturday"];
function epochToDayName(time){
	const date = new Date(time)
	return weekday[date.getUTCDay()]
}
function getYMDtoDayName(ymd){
	let year = ymd.slice(0,4);
	let month = ymd.slice(4, 6);
	let day = ymd.slice(6,8);

	const m = year + '-'+ month + "-" + day
	const date = new Date(m)
	return weekday[date.getUTCDay()]
}

function combineTime(hours, minutes, seconds){
	if (minutes < 10){minutes = "0"+minutes;}
	if (seconds < 10){seconds = "0"+seconds;}
	let ap = "AM"
	if(hours > 11){ap = "PM";};
	if(hours > 12){hours = hours-12;};

	if(hours == 0){hours = 12;}
	return hours+":"+minutes + " " + ap
}
function parseStartDate(date){
	if(typeof date === "number"){
		const d = new Date(date);

		const year = d.getFullYear().toString();
		const month = (d.getMonth() + 1).toString().padStart(2, "0"); 
		const day = d.getDate().toString().padStart(2, "0");
		date = year+month+day;
	}
	return date;
}

/**
 * Get the date of the region in GTFS specific format
 * @param {string} timezone IANA timezone
 * @param {integer} dayOffet number of days offset
 * @returns YYYYMMDD
 */
function getRegionDate(timezone, dayOffet = 0){
	let fecha = new Date();
	fecha.setDate(fecha.getDate() + dayOffet)
	let day = new Intl.DateTimeFormat('en-CA', {timeZone: timezone, dateStyle: 'short'}).format(fecha);
	return day.replaceAll('-', '');
}
function getRegionWeekday(timezone, dayOffset = 0){
	let fecha = new Date();
	fecha.setDate(fecha.getDate() + dayOffset)
	return (new Intl.DateTimeFormat('en-US',  {timeZone: timezone, weekday: 'long'}).format(new Date(fecha))).toLowerCase();

}
//--------------END TIME
//-----------------------saved data functions---------------------

///////------------------get -------------------------------


async function getGTFSFile(agency_id, file){
	return await getCSVFile("gtfs/" + agency_id +"/"+file)
}
function getJSONFile(loc){
	try{const rawData = fsd.readFileSync(loc, 'utf8');return data = JSON.parse(rawData);}
	catch(e){console.error("Not a valid file. \n"+e);return null;}
}


async function getCSVFile(file){
	try{
		let data = await fs.readFile(file, "utf-8");
		data = data.replaceAll("\r", "").replaceAll('﻿','').replaceAll('\'', '');
		return data.split("\n")
	}
	catch(e){
		console.error("Error opening csv for "+file); 
		return null;
	}
}

async function getProto(link){
	
	const response = await fetch(link, {method: "GET", headers: {}});

	if (!response.ok) {
		// if intetnal error or timeout or busy
		let stat = response.status;
		if(stat == 500 || stat == 522 || stat == 503 || stat == 404) {
			console.error(`${response.url} Status ${response.status}`)
			return null;
		} 
		throw new Error(`${response.url}: ${response.status} ${response.statusText}\n`);
	}
	const buffer = await response.arrayBuffer();
	try{
		const feed = GtfsRealtimeBindings.transit_realtime.FeedMessage.decode(new Uint8Array(buffer));
		return feed
	}
	catch(e){
		//console.error("proto parse buffer error",e)
		return null
	}
}

async function getSwiftProto(link){
	let header = {
		Accept: "application/json, application/json; charset=utf-8",
		Authorization: "c8108457301c0068cf2e3a4b51db50de"
	}

	const response = await fetch(link, {method: "GET", headers: header});

	if (!response.ok) {
		// if intetnal error or timeout or busy
		let stat = response.status;
		if(stat == 500 || stat == 522 || stat == 503) {
			return null;
		}
		throw new Error(`${response.url}: ${response.status} ${response.statusText}\n`);
	}
	const buffer = await response.arrayBuffer();
	const feed = GtfsRealtimeBindings.transit_realtime.FeedMessage.decode(
		new Uint8Array(buffer)
	);
	
	return feed;
}

// get externalJson
async function getExtJSON(link){
	return new Promise((res, rej) => {
		fetch(link)
		.then(rep => {
			if (!rep.ok) {
				console.log(`GET EXT JSON 2 HTTP error! status: ${rep.status}. Link ${link}`); 
				rej({status: rep.status})
			}
			return rep.json();
		})
		.then(a => {res(a);})
		.catch(e => {
			console.error(link,'Error fetching JSON:', e, "common");
			rej("ext JSON error")
		})
	})
}


async function getTokenNJT(feed){
	const form = new FormData();
	form.append("username", process.env.NJT_USER);
	form.append("password", process.env.NJT_PASS);

	const res = await fetch(
		feed.auth_link, {method: "POST",body: form}
	);
	const f = await res.json();
	console.log(f)
	const {Authenticated, UserToken} = f

	if(Authenticated){
		let q = `UPDATE real_feed_auth SET token = ?, expires = ? WHERE real_feed_id = ?`
		const now = Math.floor(Date.now()/1000);
		
		if(feed.type == "njt-bus"){
			let addHours = (24 * 60 * 60) - 34
			await db.pgPool().query(q, [UserToken, now + addHours, feed.id])
		}
		else if(feed.type == "njt-rail"){
			let addHours = (3 * 60 * 60) - 34
			await db.pgPool().query(q, [UserToken, now + addHours, feed.id])
		}
	}
	else{console.error("NOT AUTHOR", feed.auth_link,e); }

	console.log(UserToken)
	feed.token = UserToken;
	//return UserToken;

}

async function getTokenValidNJT(feed){
	const form = new FormData();
	form.append("token", feed.token);

	const res = await fetch(
		feed.valid_auth_link, {method: "POST",body: form}
	);

	// if no toke
	if(res.status == 204){return false;}

	const {validToken, userID, errorMessage} = await res.json();
	if(errorMessage){console.error(errorMessage);return;}
	return validToken;

}
async function getNJTBus(feed){
	const body = new FormData();
	body.append("token", feed.token);

	const response = await fetch(feed.link, {
		method: "POST",
		body, // multipart/form-data
	});
	
	if (!response.ok) {
		console.error("bad srep",response)
		let stat = response.status;
		if(stat == 500) {
			await getTokenNJT(feed)
			let f = await getNJTBus(feed)
			return f
		}
		// if intetnal error or timeout or busy
		if(stat == 522 || stat == 503) {
			return null;
		}
		throw new Error(`${response.url}: ${response.status} ${response.statusText}\n`);
	}
	
	const buffer = await response.arrayBuffer();
	try{
		const feed = GtfsRealtimeBindings.transit_realtime.FeedMessage.decode(new Uint8Array(buffer));
		return feed

	}
	catch(e){
		const m = await response.json()
		console.error("proto parse buffer error", m,e)
		return null
	}
}

async function getNJTRail(feed){

	const now = Math.floor(Date.now()/1000);
	let valid = true;
	if(now > feed.expires) {valid = await getTokenValidNJT(feed)}
	if(!valid){await getTokenNJT(feed);console.log("got", valid)}

	const body = new FormData();
	body.append("token", feed.token);

	const response = await fetch(feed.link, {
		method: "POST",
		body, // multipart/form-data
	});
	
	if (!response.ok) {
		console.error("bad srep",response)
		let stat = response.status;
		// if intetnal error or timeout or busy
		if(stat == 522 || stat == 503) {
			return null;
		}
		throw new Error(`${response.url}: ${response.status} ${response.statusText}\n`);
	}
	
	const buffer = await response.arrayBuffer();
	try{
		const feed = GtfsRealtimeBindings.transit_realtime.FeedMessage.decode(new Uint8Array(buffer));
		return feed

	}
	catch(e){
		const m = await response.json()
		console.error("proto parse buffer error", m,e)
		return null
	}
}

async function getFetchData(feed){
	try {
        switch(feed.type){
            case "default": return await getProto(feed.link);
            case "trimet": 
			case "hm":
			case "umo": return await getExtJSON(feed.link); 
            case "swiftly": return await getSwiftProto(feed.link);
			case "njt-bus": return await getNJTBus(feed);
			case "njt-rail": return await getNJTRail(feed)
			default: console.error("no place to get"); return null;
        }
    }
    catch (e) {
        console.error(`real_feed: ${feed.id} vehicle fetch error \n`, e)
        return null;
    }
}

// stuff-------------
/**
 * Get a map of timezone name to id
 * @param {Pool} client pg client
 * @returns key name of timezone ids
 */
async function getTimzoneMap(client) {
	let y = (await client.query("SELECT id, name FROM timezone;")).rows;

	let out = {};
	for(const row of y) {
		out[row.name] = row.id;
	}
	return out;
}

// get services ids of agency
async function getDBServiceIds(client, static_feed_id, day, weekday){
	let datesSQL = 
	`SELECT DISTINCT service.id
	FROM (
		-- select service ids for this day
		SELECT 
			c.service_id AS id
		FROM calendar c
		WHERE c.static_feed_id = $1 AND c.start_date <= $2 AND c.end_date >= $2 AND c.${weekday} = true
		UNION
		SELECT 
			cd.service_id AS id
		FROM calendar_date cd WHERE cd.static_feed_id = $1 AND cd.date = $2 AND cd.exception_type = 1
	) service
	LEFT JOIN calendar_date cd2
		ON cd2.static_feed_id = $1 AND cd2.service_id = service.id
		AND cd2.date = $2 AND cd2.exception_type = 2 WHERE cd2.service_id IS NULL
	`

	let service_ids = (await client.query(datesSQL, [static_feed_id, day])).rows;

	return service_ids
}

// ================ SORT NORMAL==================
function merge(leftArr, rightArr){
	let out = []
	let leftIndex = 0;
	let rightIndex = 0;
	
	while(leftIndex < leftArr.length && rightIndex < rightArr.length){
		const leftEl = leftArr[leftIndex];
		const rightEl = rightArr[rightIndex];
		
		if(leftEl < rightEl){
			out.push(leftEl);
			leftIndex++
		}
		else{
			out.push(rightEl);
			rightIndex++
		}
	}
	return [...out, ...leftArr.slice(leftIndex), ...rightArr.slice(rightIndex)];
}
/**
 * Sort an default array
 * @param {Array} array 
 * @returns sorted array
 */
function mergeSort(array){
	if(array.length <= 1){return array}
	
	const middleIndex = Math.floor(array.length /2)
	const leftArr = array.slice(0, middleIndex)
	const rightArr = array.slice(middleIndex)
	
	return merge(mergeSort(leftArr), mergeSort(rightArr))
}

// ================ SORT WITH IN===================
function mergeIn(leftArr, rightArr, innerName){
	let out = []
	let leftIndex = 0;
	let rightIndex = 0;
	
	while(leftIndex < leftArr.length && rightIndex < rightArr.length){
		const locLeft = leftArr[leftIndex]
		const leftEl = locLeft[innerName];
		const locRight = rightArr[rightIndex]
		const rightEl = locRight[innerName];
		
		if(leftEl < rightEl){
			out.push(locLeft);
			leftIndex++
		}
		else{
			out.push(locRight);
			rightIndex++
		}
	}
	return [...out, ...leftArr.slice(leftIndex), ...rightArr.slice(rightIndex)];
}

/**
 * Sorts object 
 * @param {Object} array 
 * @param {*} innerName Key to use
 * @returns sorted object
 */
function mergeSortIn(array, innerName){
	if(array.length <= 1){return array}
	
	const middleIndex = Math.floor(array.length /2)
	const leftArr = array.slice(0, middleIndex)
	const rightArr = array.slice(middleIndex)
	
	return mergeIn(mergeSortIn(leftArr, innerName), mergeSortIn(rightArr, innerName), innerName)
}

function sleep(ms) {return new Promise(resolve => setTimeout(resolve, ms));}

module.exports = {
	sendToWS,
	epochToDate,
	epochToTimeHour,
	timeToSeconds,
	getGMTTime,
	epochToDateUTC,
	epochToTimeHourUTC,
	getRegionDate,
	getRegionWeekday,
	epochToYMD,
	epochToDayName,
	getYMDtoDayName,
	getJSONFile,
	getCSVFile,
	getGTFSFile,
	getProto,
	getExtJSON,
	getFetchData,
	parseStartDate,
	mergeSortIn,
	mergeSort,
	getSwiftProto,
	getTimzoneMap,
	getDBServiceIds
}