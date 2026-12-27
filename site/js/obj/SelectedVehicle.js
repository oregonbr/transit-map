import { agency_database, vehiclePopup, routeLayer, stopLayer, stopInfoLayer, stopInfoController} from "../globals.js";
import * as util from "../util.js";
/**
 * By Levi Interian, OBR
 * 
 *  Controller for updating clicked vehicle.
 *  Needs rework.
 */
export default class SelectedVehicle {
	constructor(details){
		// clearOld
		stopInfoLayer.clear()
		//stopAlertsLayer.clear();
		stopLayer.clear()
		routeLayer.clear()

		Object.assign(this, details)
		this.onTrip = (this.trip != null); 	// if there isn't a trip
		this.hasRoute = (this.route != null);

		// set up if there is a trip
		if(this.onTrip){
			// adds/clears stops and list may need to change name
			//this.resetTripDetails();

			// get start date time if available in seconds
			let timezone = agency_database.getTimezone(agency_database.getAgencyIdFromRealId(this.real_feed_id))
			this.trip.daySeconds = (this.start_date) ? util.getYMDToEpoch(this.start_date, timezone): util.getTimzoneMidnight(timezone)
		
		}

		//console.log(this)
		
		this.initialize()
	}

	async initialize() {
		if(this.onTrip) {
			// for loading 
            console.log(vehiclePopup)
			vehiclePopup.createIS_loading(this)
			vehiclePopup.setLngLat([this.lon, this.lat])
			vehiclePopup.openPopup();

			let static_feed_id = this.static_feed_id;
			let shape_id = this.trip.shape_id;
			let trip_id = this.trip.id;
			let start_date = this.start_date;
			let vehicle_id = this.vehicle_id;

			let col = []
			col.push(util.fetchPostBackend("/trips/getInfo", {static_feed_id, trip_id, start_date, vehicle_id}))
			col.push(util.fetchPostBackend("/shape",{static_feed_id, shape_id}))
			let [trip_content, shape] = await Promise.all(col)
			console.log(trip_content)
			this.trip_content = trip_content;

			// parse from list
			this.trip.delay = null;
			this.trip.seq_headsign = null;

			// set up current delays
			[this.trip.delay, this.trip.seq_headsign] = this.parseList(this.trip_content, this.trip.daySeconds);
			// map stops
			stopLayer.mapStops(this.trip_content)
			routeLayer.mapRoute(shape)
			stopInfoLayer.addStopInfo(this.real_feed_id, this.trip_content)
			stopInfoController.forceUpdateLayer()
			//stopAlertsLayer.addStopAlerts()
			//stopAlertsController.forceUpdateLayer()

			// set popup full
			vehiclePopup.setIS(this)

		} else if (this.hasRoute) {
			vehiclePopup.setMin(this)
		} else {
			vehiclePopup.setNIS(this)
		}
		
		vehiclePopup.setLngLat([this.lon, this.lat])
		vehiclePopup.openPopup();
	}

	async update(details, timed){
		this.onTrip = false; 
		if(this.trip){
			this.onTrip = (this.trip != null);
		}

		// if this is a new trip, restart
		if(this.onTrip){
			if(details.trip.id != this.trip.id){
				//console.log("new trip!!", details.trip_info.trip_id, this.trip_info.trip_id)
				stopInfoLayer.clear()
				//stopAlertsLayer.clear();
				stopLayer.clear()
				routeLayer.clear()

				Object.assign(this, details)
				//console.log(details)
				// this.trip_info.stops;
				// this.trip_info.list;
				this.onTrip = (this.trip != null);

				this.initialize()
			}
			else{
				let trip_info_hold = details.trip;
				delete details.trip;
				Object.assign(this, details);
				Object.assign(this.trip, trip_info_hold)
				if(timed){
					//console.log(this)
					let d = await util.getClickedVehicleInfo(this.real_feed_id, this.trip.id, this.start_date, this.vehicle_id)
					this.trip.delay;
					this.trip.seq_headsign;
					// set up current delays
					[this.trip.delay, this.trip.seq_headsign] = this.parseList(this.trip_content, this.trip.daySeconds);
					//console.log("here", this.trip_info.delay, this.trip_info.seq_headsign)
					//console.log(this.stops)
					stopInfoLayer.clear()
					//stopAlertsLayer.clear();
					stopInfoLayer.addStopInfo(this.real_feed_id, this.trip_content)
					//stopAlertsLayer.addStopAlerts();
					stopInfoController.forceUpdateLayer()
					//stopAlertsController.forceUpdateLayer()

					vehiclePopup.setIS(this)
				}
			}
		} else if (this.hasRoute) {
			vehiclePopup.setMin(this)
		}
		else{
			vehiclePopup.setNIS(this)
		}
		vehiclePopup.setLngLat([this.lon, this.lat])
	}

	parseList(list, seconds){
		console.log(seconds, ":seconds")
		let delay = null;
		let headsign = null;
		//const seconds = Math.floor(Date.now() / 1000);
		//console.log(list)
		// loop list to extract data
		for(let i = 0; i < list.length-1; i++){
			const row = list[i];
			const nextRow = list[i+1];

			if(row.last_updated){
				//console.log(((row.last_updated == nextRow.last_updated) && (row.last_updated > seconds - 30)), (row.last_updated == nextRow.last_updated), (row.last_updated > seconds - 30) , "||", row.last_updated , nextRow.last_updated , " " , row.last_updated , seconds - 30, `:` ,  (row.last_updated - (seconds - 30)))
				if((row.last_updated == nextRow.last_updated)) {
					headsign = row.stop_headsign
					
					let time = row.arrival_time
					if(!time) time = row.departure_time
					if(!time) {continue;}; // if no time, keep searching untill

					let rtTime = row.new_arrival_time
					if(!rtTime) rtTime = row.new_departure_time;


					delay = (seconds + time - rtTime)
					console.log((seconds + time - rtTime), seconds,  time - rtTime, time , rtTime)
					break;	// end of done
				}
			}
			//console.log(row)
		}
		console.log(delay, headsign)
		return [delay, headsign]
	}

	isSelected(other_real_feed_id, other_vehicle_id) {
		return ((other_real_feed_id === this.real_feed_id) && (other_vehicle_id === this.vehicle_id))
	}

	getSelected(){
		return this.real_feed_id + "-" + this.vehicle_id;
	}

	close(){
		stopInfoLayer.clear();
		//stopAlertsLayer.clear();
		stopLayer.clear();
		routeLayer.clear();
		vehiclePopup.closePopUp();
	}

	// reset trip info
	resetTripDetails(){
		this.trip.stops = null;	// for holding list of stops for this trip
		this.trip.list = null;		// for holding arrival/departures for this trip
	}

	getTripDetails(){return this.trip_info;}
	getTripContent(){return this.trip_content;}
	isOnTrip(){return this.onTrip}
}