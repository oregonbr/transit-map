/**
 * Basic get api request
 * @param {String} link Link to fetch data from
 * @returns JSON
 */
async function fetchGet(link) {
    return new Promise ((res, rej)=>{
        fetch(link).then(responce => {
            if (!responce.ok) {console.log(`HTTP error! status: ${responce.status}`, link);}
			return responce.json();
        })
        .then(json => {
            res(json); // return result
        })
        .catch(e => {
            // reject result
            console.error(e)
            rej(e);
        })
    })
}

/**
 * Get backend data
 * @param {String} route to backend endpoint
 * @returns json data
 */
export async function fetchGetBackend(route) {
    return await fetchGet(`https://data.oregonbr.com/` + route)
}

async function fetchPost(link, params) {
    const postData = JSON.stringify(params);
    return new Promise ((res, rej)=>{
        fetch(link, {
            method: 'POST',
			headers: {'Content-Type': 'application/json'},
			body: postData
        })
        .then(responce => {
            if (!responce.ok) {console.log(`HTTP error! status: ${responce.status}`, link);}
			return responce.json();
        })
        .then(json => {
            res(json); // return result
        })
        .catch(e => {
            // reject result
            console.error(e)
            rej(e);
        })
    })
}

export async function fetchPostBackend(route, params) {
    return await fetchPost(`https://data.oregonbr.com/` + route, params)
}


async function getLink(link, params)
{
	const postData = JSON.stringify(params);
	return new Promise((res, rej) => {
		fetch(link, {
			method: 'POST',
			headers: {'Content-Type': 'application/json'},
			body: postData
		})
		.then(rep => {
			if (!rep.ok) {console.log(`HTTP error! status: ${rep.status}`, link);}
			return rep.json();
		})
		.then(a => {
			res(a);
			})
		.catch(e => {
	    console.error('Error fetching data\n'+ e);
  		});
	})
}

async function getAgencyStructure()
{
	return new Promise((res, rej) => {
		fetch('https://data.oregonbr.com/site/agencyStructure')
		.then(rep => {
			if (!rep.ok) {console.log(`HTTP error! status: ${rep.status}`);}
			return rep.json();
		})
		.then(a => {
			res(a);
			})
		.catch(e => {
	    console.error('Error fetching agnecy structure\n'+ e);
  		});
	})
}

async function getAgencyDatabase()
{
	return new Promise((res, rej) => {
		fetch('https://data.oregonbr.com/agencyData')
		.then(rep => {
			if (!rep.ok) {console.log(`HTTP error! status: ${rep.status}`);}
			return rep.json();
		})
		.then(a => {
			res(a);
			})
		.catch(e => {
	    console.error('Error fetching agnecy structure\n'+ e);
  		});
	})
}
export async function getTransitStopInfo(agency_id, stop_id)
{
	const postData = JSON.stringify({agency_id: agency_id, stop_id: stop_id});
	return new Promise((res, rej) => {
		fetch('https://data.oregonbr.com/getStopArrivals', {
			method: 'POST',
			headers: {'Content-Type': 'application/json'},
			body: postData
		})
		.then(rep => {
			if (!rep.ok) {console.log(`HTTP error! status: ${rep.status}`);}
			return rep.json();
		})
		.then(a => {
			res(a);
			})
		.catch(e => {
	    console.error('Error fetching agnecy structure\n'+ e);
  		});
	})
}

export async function getClickedVehicleInfo(static_feed_id, trip_id, start_date, vehicle_id)
{
	const postData = {static_feed_id, trip_id, start_date, vehicle_id};
	return await getLink("https://data.oregonbr.com/trips/getInfo", postData)
}

async function getRouteAlerts(agency_id, route_id)
{
	const postData = {agency_id: agency_id,route_id: route_id};
	return getLink("https://data.oregonbr.com/route/alerts", postData)
}


export async function getClickedVehicleShape(static_feed_id, shape_id)
{
	const postData ={static_feed_id, shape_id};
	return await getLink('https://data.oregonbr.com/shape', postData)
}

export async function getBlockInfo(static_feed_id, block_id, start_date)
{
	const postData = JSON.stringify({static_feed_id, block_id, start_date});
	console.log(postData)
	return new Promise((res, rej) => {
		fetch('https://data.oregonbr.com/getBlockInfo', {
			method: 'POST',
			headers: {'Content-Type': 'application/json'},
			body: postData
		})
		.then(rep => {
			if (!rep.ok) {console.log(`HTTP error! status: ${rep.status}`);}
			return rep.json();
		})
		.then(a => {
			res(a);
			})
		.catch(e => {
	    console.error('Error fetching shape\n'+ e);
  		});
	})
}

async function getAreaAgenciesBounds(){
	const bounds = map.getBounds();
	const params = {
		west: bounds.getWest(),
		south: bounds.getSouth(),
		east: bounds.getEast(),
		north: bounds.getNorth()
	}
	return await getLink('https://data.oregonbr.com/agencies/in-view', params)
}
export async function getAreaAgenciesCenter(map) {
	const center = map.getCenter();
	return await getLink('https://data.oregonbr.com/agencies/in-view-center', center)

}
async function getAgenciesAlerts(agency_ids){
	const params = {agency_ids: agency_ids}
	return await getLink('https://data.oregonbr.com/agencies/alerts', params)
}
async function getAgenciesWithAlerts(agencies){
	const params = {agencies: agencies}
	return await getLink('https://data.oregonbr.com/agencies/alerts/contains', params)
}

export async function getAgencyAlerts(agency_id){
	const params = {agency_id: agency_id}
	return await getLink('https://data.oregonbr.com/agency/alerts', params)
}

/** 
 * to purify text 
 */
export function filterText(text, agency_id = null,){
	if(text == null || text == undefined){return text;}
	text = text.replace(/^0+/, '')
	

	return text;
}

export function getTripDelay(delay_sec){	
	// on time
	if((delay_sec > -59) && (delay_sec< 59)){
		return "ON TIME"
	}
	else{
		let main = getMinSec(delay_sec) + " "+getLateEarly(delay_sec)
		return main;
	}
}
function getLateEarly(rawtime){
	if(rawtime < 0){return "LATE"}
	else{return "EARLY"}
}
function getMinSec(seconds){
	seconds = Math.abs(seconds)
	let min = Math.floor(seconds/60)
	let sec = seconds % 60
	let out = ''
	if(min > 0){out += min + "m "}
	if(sec > 0){out += sec + "s"}
	return out
	
}

const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export function formatTime(epoch_sec){
	const date = new Date(epoch_sec); 

	const year = date.getFullYear();
	const month = months[date.getMonth()]
	const day = date.getDate();

	let hours = date.getHours();
	let minutes = date.getMinutes();
	let seconds = date.getSeconds();
	if (minutes < 10){minutes = "0"+minutes;}
	if (seconds < 10){seconds = "0"+seconds;}
	let ap = "AM"
	if(hours > 11){ap = "PM";};
	if(hours > 12){hours = hours-12;};

	return `${month} ${day}, ${year} ${hours}:${minutes} ${ap}`
}

export function getYMDToEpoch(date, timezone){
	let year = date.slice(0,4);
	let month = date.slice(4, 6);
	let day = date.slice(6,8);

	const m = year + '-'+ month + "-" + day
	const ms = getTimzoneMidnight(timezone, m)
	console.log(year, month, day, timezone, m, ms)
	return ms;
}

export function getTimzoneMidnight(timezone, date = null){
	// Start with UTC midnight of the same calendar date
	//console.log(`getTimezoneMidnight(${timezone}, ${date})`, getRegionDate(timezone))
	date = (date) ? date : getRegionDate(timezone)
	//console.log(date + 'T00:00:00Z')
	const now = new Date(date + 'T00:00:00Z')
    //const utcGuess = new Date(dateStr + 'T00:00:00Z');

    const offsetPart = new Intl.DateTimeFormat('en-US', {
        timeZone: timezone,
        timeZoneName: 'longOffset'
    })
    .formatToParts(now)
    .find(p => p.type === 'timeZoneName')
    .value;

    // Example: "GMT-04:00"
    const match = offsetPart.match(/GMT([+-])(\d{2}):(\d{2})/);

    const sign = match[1] === '+' ? 1 : -1;
    const hours = Number(match[2]);
    const mins = Number(match[3]);

    const offsetSeconds = sign * (hours * 3600 + mins * 60);

    // Midnight local = UTC midnight - offset
    return Math.floor(now.getTime() / 1000) - offsetSeconds;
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
	return day;
}

export async function setStartRegion(map){
	const queryString = window.location.search;
	const urlParams = new URLSearchParams(queryString);

	const hasStartRegion = urlParams.has('region')

	if(!hasStartRegion){return}
	let regionName = urlParams.get('region');
	let location = await fetch(`https://data.oregonbr.com/map/code/${regionName}`)
	location = await location.json()

	const lng = location[0].lng
	const lat = location[0].lat
	const zoom = location[0].zoom

	if(location){
		map.jumpTo({center: [lng, lat], zoom:zoom})
	}
}

/**
 * Get the time at a specific timezone
 * @param {bigint} epoch time in seconds
 * @param {String} timezone 
 * @returns time at timezone
 */
export function getEpochToFormat(epoch, timezone){
	const date = new Date(epoch * 1000);
	const formattedTime = date.toLocaleString('en-US', {
		timeZone: timezone,
		hour: '2-digit',
		minute: '2-digit',
		hour12: true
	});
	return formattedTime;
}