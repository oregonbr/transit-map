//TODO document
import { uiOverlay, visableAgencies, alertsUI } from "../globals.js";
import { getAgencyAlerts } from "../util.js";

export default class AlertsDatabase {
	constructor () {
		this.db = {}
		this.timestamp_latest
	}

	async update(){
		// update only when on screen and ui is open
		console.log(uiOverlay.getId())
		if(uiOverlay.getId() != "alerts_content"){console.log("skip"); return;}
		if(!visableAgencies.getIsOnDisplay()){alertsUI.updateContent(); return;}
		console.log("sdds")
		// set times
		const timestamp = Math.floor(Date.now() / 1000);
		const timestamp_expire = timestamp - (2*60)

		// using viable, get ageives with alerts at this moment
		let alert_agencies = visableAgencies.getAgenciesWAlerts();
		console.log(alert_agencies)


		for(const agency_id of alert_agencies){
			// is not in, add
			if(!this.db[agency_id]){
				this.db[agency_id] = {
					timestamp: timestamp,
					alerts: {},
					routes: {}
				}
			}
			// else update timestamo
			else{
				this.db[agency_id].timestamp = timestamp
			}
		}
		this.timestamp_latest = timestamp;

		// delete old
		for (const [agency_id, value] of Object.entries(this.db)){
			if (this.db[agency_id].timestamp < timestamp_expire) {
				delete this.db[agency_id];
			}
		}

		// finaly update screen
		console.log(this.db)
		alertsUI.updateContent()
	}

	async fetchAgencyAlerts(agency_id, callback = null){
		let [alerts, routes] = await getAgencyAlerts(agency_id);
		let agency = this.db[agency_id]
		console.log("g", agency)
		// add a;erts
		for(const alert of alerts){
			let route_id = alert.route_id
			let route = this.db[agency_id].alerts[route_id]
			if (!this.db[agency_id].alerts[route_id] ){
				this.db[agency_id].alerts[route_id] = []
			}

			let parsed = alert
			delete parsed.route_id
			this.db[agency_id].alerts[route_id].push(parsed)
		}
		// add alerts
		for(const route of routes){
			let route_id = route.route_id
			agency.routes[route_id] = route
			delete agency.routes[route_id].route_id
		}
		console.log(alerts, routes)
		
		if(callback){ callback();}
	}

	getAlerts(){return this.db}
	getLatestTimestamp(){return this.timestamp_latest}

	/**
	 * get agencies as an array
	 * @returns array of agency
	 */
	getVisableAlerts(){
		let return_value = []
		for(const [agency_id, value] of Object.entries(this.db)){
			if(value.timestamp == this.timestamp_latest){
				return_value.push(agency_id)
			}
		}
		return return_value;
	}
	hasAlerts(agency_id){return Object.entries(this.db[agency_id].alerts).length; }
	/**
	 * 
	 * @param {Interger} agency_id id of agency
	 * @returns object with routes and alerts
	 */
	getAgencyAlerts(agency_id){
		return this.db[agency_id]
	}
}