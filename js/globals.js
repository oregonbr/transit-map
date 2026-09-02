/**
 * Globals for map.
 * Will be changed frequently
 */

import mapI from './map.js';
import MarkerGroup from './obj/MarkerGroup.js';
import AgencyDatabase from './obj/AgencyDatabase.js';
import ZoomToggler from './obj/ZoomToggler.js';
import VehiclePopup from './obj/VehiclePopup.js';
import RouteLayer from './obj/RouteLayer.js';

export const map = mapI;

export const MAX_VISABLE_UPDATE = 15;
export const SCREEN_MARGIN_EXTENTION = 0.01;
export const MAX_ZOOM_DEFINTE = 22;

export const vehicleLayer = new MarkerGroup(map);
export const agency_database = new AgencyDatabase();

export const transitVehicleLayer = new ZoomToggler(MAX_ZOOM_DEFINTE, 10.5, map);
export const passengerVehicleLayer = new ZoomToggler(MAX_ZOOM_DEFINTE, 8.5, map);

export const vehiclePopup = new VehiclePopup(map);
export const routeLayer = new RouteLayer(map)

export let settingsData = {
	"bus_icon_layout":{
		"top":"num",
        "bottom":"vid"
	},
	"hide_stale":false,
    "stale_time_sec": 10,
	"display_onlyonroute":false,
	"display_bearing": true
}

export const G = {
    mappedVehicles: null,  // to keep track of clicked
    clickedVehicle: null // for caching vehicles
}

/**
 * Update anything that zooms
 */
export function updateZooms(){
	transitVehicleLayer.updateZoomStatus();
	passengerVehicleLayer.updateZoomStatus()
}