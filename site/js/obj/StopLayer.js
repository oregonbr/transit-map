import * as turf from 'https://esm.sh/@turf/turf@7';

/**
 * Controller for stop highligher
 */
export default class StopLayer {
	constructor(map){ 
        this.map = map;
	}

	mapStops(content){
		const geojson = {
			type: "FeatureCollection",
			features: content.map(s => this.makeCircle(s))
		}
		//console.log(geojson)
		this.map.getSource("highlight-stops").setData(geojson);
	}

	clear(){
		this.map.getSource("highlight-stops").setData({
			type: "FeatureCollection",
			features: []
		});
	}

	makeCircle(stop) {
		const lng = Number(stop.lng)
		const lat = Number(stop.lat)
		const rad = 50
		const isAlert = (stop.alerts)?true:false
		const serverity = (isAlert)? stop.alerts[0].severity_level : null
		const effect = (isAlert)? stop.alerts[0].effect : null;

		const center = turf.point([lng, lat]);

		let circle = turf.buffer(center, rad, {
			units: "meters"
		});

		circle.properties = {isAlert: isAlert,effect:effect, severityLevel: serverity}
		return circle;
	}
}