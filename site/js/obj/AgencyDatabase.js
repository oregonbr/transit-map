/**
 * By OBR for getting available agencies
 * 
 * Version: 0.0.1
 * 9-1-26
 */

//// TODO Properly document and add more functions

export default class AgencyDatabase {
	constructor(){
		this.agencies = {}
		this.agency_real_site_map = {}
		this.colors = ["match", ["get", "real_feed_id"]];
	}

	/**
	 * fetch and format data
	 */
	async initialize(){
		let {agencies, agency_real_site_map} = await this.fetchData();
		console.log(agencies);
		this.agencies = agencies;
		this.agency_real_site_map = agency_real_site_map;
		for (const [real_id, value] of Object.entries(this.agency_real_site_map)){
			
			// set colors
			this.colors.push(Number(real_id))
			this.colors.push(this.agencies[value].color)
		}
		this.colors.push("#999999")
	}

	/**
	 * Get the data from backend
	 * @returns array of data
	 */
	async fetchData(){
		return new Promise((res, rej) => {
			fetch('https://data.oregonbr.com/agencies/main')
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

	/**
	 * get dots color format
	 */
	getAllColors(){
		return this.colors
	}

	/**
	 * Get the color for agency
	 * @param {Integer} id agency id
	 * @returns hex color
	 */
	getColor(id){
		return this.agencies[id].color ?? "#000000"
	}

    /**
     * Get the title of agency
     * @param {Integer} id agency id
     * @returns String of name
     */
	getTitle(id){
		return this.agencies[id].title
	}

    /**
     * 
     * @returns all info
     */
	getAllData(){
		return this.agencies
	}

	getTimezone(id){
		console.log(id)
		return this.agencies[id].timezone
	}
	getAgencyData(id){return this.agencies[id]}
	getAgencyIdFromRealId(real_id){return this.agency_real_site_map[real_id]}
	getStaticIdFromAgencyId(agency_id){ return this.agency[agency_id]}
	getStaticIdFromRealId(real_id){return this.getAgencyIdFromRealId(real_id)}
}