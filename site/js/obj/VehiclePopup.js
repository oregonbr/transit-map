import * as maplibregl from 'https://unpkg.com/maplibre-gl@6.6.0/dist/maplibre-gl.mjs';
import { agency_database, scheduleUI, uiOverlay } from '../globals.js';
import * as util from "../util.js"
// TODO: document 
export default class VehiclePopup {
	constructor(map) {
		this.popup = new maplibregl.Popup({
			closeButton: false,
			closeOnClick: false,
			anchor:"bottom",
			offset: [0, -10]
		});
        this.map = map // the map this is for
	}

	/**
	 * Set html dom to popup
	 * @param {DOM} DOM Document object
	 */
	setContent(DOM){
		this.popup.setDOMContent(DOM)
	}

	/**
	 * Set the longitude and latitude
	 * @param {Array} lnglat 
	 */
	setLngLat(lnglat){
		this.popup.setLngLat(lnglat)
	}

	/**
     * add popup to map
     */
	openPopup(){
		this.popup.addTo(this.map);
	}
    /**
     * close popup
     */
	closePopUp(){
		this.popup.remove();
	}

	setNIS(clicked){

		// create main holder
		let main = document.createElement("div")
		main.classList.add("vehiclePopUp")
		main.id = "mainClickedPopUp";

		// create not in service
		let head = document.createElement('div')
		head.innerText = "Not In Service";
		head.classList.add("nis", "lato-bold")

		let title = this.createAgencyTitle(clicked.agency_title)
		let v_id = this.createVehicleId(clicked.vehicle_id)
		let updated = this.createLastUpdated(clicked.last_updated)
		let model = (clicked.vehicle_detail)?this.createVehicleInfo(clicked.vehicle_detail):'';

		main.append(head, title, v_id,model,updated)

		this.popup.setDOMContent(main)
	}

	/**
	 * 
	 * @param {SelectedVehicle} clicked 
	 */
	setIS(clicked){
		let main = document.createElement("div")
		main.classList.add("vehiclePopUp");
		main.id = "mainClickedPopUp"

		let headsign = this.createHead(clicked)
		let title = this.createAgencyTitle(clicked.agency_title)
		let alerts = (clicked.route.has_alert)?this.createHasAlert(agency_database.getAgencyIdFromRealId(clicked.real_feed_id),clicked.route):''
		let v_id = this.createVehicleId(clicked.vehicle_id)
		let block = this.createBlockId(clicked.static_feed_id, clicked.trip, clicked.start_date, clicked.real_feed_id)
		let updated = this.createLastUpdated(clicked.last_updated)
		let delay = this.createDelay(clicked.trip)
		let model = (clicked.vehicle_detail)?this.createVehicleInfo(clicked.vehicle_detail):'';
		main.append(headsign, title, v_id,model,block, alerts,delay, updated)
		this.popup.setDOMContent(main)
	}

	setMin(clicked){
		let main = document.createElement("div")
		main.classList.add("vehiclePopUp");
		main.id = "mainClickedPopUp"

		let headsign = this.createHead(clicked)
		let title = this.createAgencyTitle(clicked.agency_title)
		let v_id = this.createVehicleId(clicked.vehicle_id)
		let alerts = (clicked.route.has_alert)?this.createHasAlert(agency_database.getAgencyIdFromRealId(clicked.real_feed_id),clicked.route):''
		let model = (clicked.vehicle_detail)?this.createVehicleInfo(clicked.vehicle_detail):'';

		let updated = this.createLastUpdated(clicked.last_updated)

		main.append(headsign, title, v_id,model,alerts, updated)
		
		this.popup.setDOMContent(main)
	}

	createIS_loading(clicked){
		let main = document.createElement("div")
		main.classList.add("vehiclePopUp", "lato-regular");
		main.id = "mainClickedPopUp"

		let headsign = this.createHead(clicked)
		let title = this.createAgencyTitle(clicked.agency_title)
		let v_id = this.createVehicleId(clicked.vehicle_id)
		let block = this.createBlockId(clicked.static_feed_id, clicked.trip, clicked.start_date, clicked.real_feed_id)
		let updated = this.createLastUpdated(clicked.last_updated)

		let model = (clicked.vehicle_detail)?this.createVehicleInfo(clicked.vehicle_detail):'';
		main.append(headsign, title, v_id,model,block, updated)
		this.popup.setDOMContent(main)
	}

	// Elements for popup
	createHead(v){
		let trip = v.trip
		let short_name = v.route.short_name
		let long_name = v.route.long_name
		let back_color = v.route.color
		let fore_color = v.route.color_text
		// create container
		let head = document.createElement("div");
		head.classList.add('tripHead');

		// add number
		let number = document.createElement("div");
		number.innerText = util.filterText(short_name);
		if(back_color== null){
			number.classList.add("basicNumber");
		}
		else{
			number.classList.add("routeNumber")
			number.style.backgroundColor = "#"+back_color;
			number.style.color = "#"+fore_color;
		}

		// add line name
		let title = document.createElement("div")
		let text = long_name
		if(v.trip){
			if(trip.seq_headsign){text = trip.seq_headsign}
			else if(trip.headsign) text = trip.headsign;
		}
		//console.log(trip_info.seq_headsign, trip_info.headsign, trip_info)
		text = util.filterText(text)
		
		title.innerHTML = text.replace(short_name + " - ", '').replace(short_name + ' ', '');
		title.classList.add('tripTitle',"lato-bold")

		head.append(number, title)
		return head;
	}

	createAgencyTitle(title)
	{
		let s = document.createElement('div');
		s.innerHTML = title;
		s.classList.add("agencyTitle");
		return s;
	}

	createVehicleId(id)
	{
		let s = document.createElement('div');
		s.innerHTML = "Vehicle ID: "+id;
		s.classList.add('vehicleId')
		return s;
	}
	createBlockId(agency_id, trip, start_date, real){
		if(trip.block_id){
			let s = document.createElement('div');
			let t = document.createElement("a")
			t.innerText = util.filterText(trip.block_id);
			t.classList.add("clickable");

			s.innerHTML = "Block ID: ";
			s.append(t)
			s.classList.add('blockId')

			t.addEventListener('click', async () => {
				//let params = {agency: agency, blockId: id, startDate:startDate, stops:stops, routes:routes}
				uiOverlay.setContent(scheduleUI,"schedule", true)
				scheduleUI.getBlockContent(agency_id, trip.block_id, start_date, real);
			});
			return s;
		}	
	}
	createDelay(trip){
		if(trip.delay != null){
			let s = document.createElement('div');
			s.innerHTML = util.getTripDelay(trip.delay)
			return s;
		}
		return "";
	}
	createLastUpdated(time){
		let main = document.createElement("div")

		main.textContent = "Last Reported: \n"+util.formatTime(time)

		return main;
	}
	createHasAlert(agency_id, route){
		let main = document.createElement("div")
		main.classList.add("mapUIalertContainer")
		
		
		let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -960 960 960"><path d="M508.5-291.5Q520-303 520-320t-11.5-28.5Q497-360 480-360t-28.5 11.5Q440-337 440-320t11.5 28.5Q463-280 480-280t28.5-11.5ZM440-440h80v-240h-80v240ZM200-120q-33 0-56.5-23.5T120-200v-560q0-33 23.5-56.5T200-840h168q13-36 43.5-58t68.5-22q38 0 68.5 22t43.5 58h168q33 0 56.5 23.5T840-760v560q0 33-23.5 56.5T760-120H200Zm0-80h560v-560H200v560Zm301.5-598.5Q510-807 510-820t-8.5-21.5Q493-850 480-850t-21.5 8.5Q450-833 450-820t8.5 21.5Q467-790 480-790t21.5-8.5ZM200-200v-560 560Z"/></svg>`
		let alert_icon = document.createElement('template')
		alert_icon.innerHTML = svg.trim()
		alert_icon = alert_icon.content.firstElementChild

		let text = document.createElement("a")
		text.textContent = "View Alerts"

		text.addEventListener("click", async () => {
			let alerts = await getRouteAlerts(agency_id, route.id)
		})

		main.append(alert_icon, text)

		return main
	}

	createVehicleInfo(detail) {
		let main = document.createElement("div");
		main.textContent = `${detail.year} ${detail.manufacturer} ${detail.model}`
		main.classList.add("mapUIvehicleDetails");
		console.log(detail);
		return main;
	}
}