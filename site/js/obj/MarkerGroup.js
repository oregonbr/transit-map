/**
 * class to hold all markers or popups.
 * To add and delete on map.
 * 
 * By OBR
 * Version 1.0.0
 * 9-1-26
 */
export default class MarkerGroup {
    /**
     * Create a map
     * @param {map} map 
     */
    constructor(map){
        this.markers = [];  /// array of markert
        this.map = map      /// the map we are for
    }

    /**
     * Add a marker to group and map.
     * @param {any} element 
     */
    addMarker(element){
        this.markers.push(element);
    }

    /**
     * show marker to map
     */
	showMarkers(){
		for(let ele of this.markers){
            ele.addTo(this.map);
        }
	}

	/**
	 * remove from map
	 */
	removeMarkers(){
		for(let ele of this.markers){
            ele.remove();
        }
	}

    /**
     * Delete All Markers in group and map 
     */
    clearGroup(){
        this.removeMarkers()
        this.markers = [];
    }
}