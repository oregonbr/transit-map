/**
 * By Levi Interian, OBR
 * leviinterianuc@gmail.com
 * 9-1-26
 * 
 * Version 0.0.1
 * 
 * Replacement name for old VehicleMarkerLayer
 * To better define what it is for and add missing.
 */

// TODO document

/**
 * Class for defining if zoom is in condition
 */
export default class ZoomToggler {
    /**
     * Create toggler
     * @param {integer} minzoom minimum zoom
     * @param {integer} maxzoom maximim zoom
     */
	constructor(minzoom, maxzoom, map){
		this.minzoom = minzoom;
		this.maxzoom = maxzoom;
		this.status = false;

		this.map = map // the map it is for
	}


	getStatus(){let z = this.map.getZoom();return (z >= this.maxzoom && z <= this.minzoom);}
	updateZoomStatus(){this.status = this.getStatus()}
	getZoomStatus(){return this.status}
	getOnDisplay(){return this.status}

	getMinZoom(){return this.minzoom;}
	getMaxZoom(){return this.maxzoom;}
	setMinZoom(min){this.minzoom = min}
	setMaxZoom(max){this.maxzoom = max}


}