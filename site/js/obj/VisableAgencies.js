import { getAreaAgenciesCenter } from "../util.js"

/**
 * This is to see all the visable transit agencies on the map
 * and also hold details such as if they have alerts
 */
// TODO document

export default class VisableAgencies {
	constructor(max, map){
        this.map = map // the map it is for
		this.agencies = [] // to be an array or agencies
		this.hasAlerts = []
		this.maxZoom = max // max zoom before stop updating
		this.isOnDisplay = false
		this.postUpdates = []
	}

	update(){
		this.isOnDisplay = false

		let zoom = this.map.getZoom()
		if(zoom > this.maxZoom){
			this.isOnDisplay = true
		}
		//console.log(this.isOnDisplay)
		if(this.isOnDisplay){this.updateAgencies()}
	}
	getAgencies(){return this.agencies;}
	getIsOnDisplay(){return this.isOnDisplay;}
	getAgenciesWAlerts(){return this.hasAlerts;}

	async updateAgencies(){
		let {success, data} = await getAreaAgenciesCenter(this.map)
		if(!success){console.log("there was an error!");return}
		const {agencies, has_alerts} = data
		this.agencies = agencies; this.hasAlerts = has_alerts;
		console.log(this.agencies)
		
		// update all that needs updating
		for(let item of this.postUpdates){
			//console.log("items to update", item)
			item.update()
		}
	}

	addUpdate_cb(...itemsToUpdate){
		for(const item of itemsToUpdate){
			this.postUpdates.push(item)
		}
	}
}