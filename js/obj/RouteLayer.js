/**
 * controller for route display
 */
export default class RouteLayer {
	constructor(map){
        this.map = map;
    }

	mapRoute(d){
		//console.log("s", d)
		this.map.getSource("selected-route").setData({
			type: "Feature",
			geometry: d
		});
	}
	clear(){
		this.map.getSource("selected-route").setData({
			type: "Feature",
			properties: {},
        	geometry: {
				type: "LineString",
				coordinates: []
			}
		});
	}
}