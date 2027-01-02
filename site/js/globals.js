/**
 * Globals for map.
 * Will be changed frequently
 */

// Packge we use

import * as maplibre from 'https://unpkg.com/maplibre-gl@6.6.0/dist/maplibre-gl.mjs';

import createMap from './map.js';
import MarkerGroup from './obj/MarkerGroup.js';
import AgencyDatabase from './obj/AgencyDatabase.js';
import ZoomToggler from './obj/ZoomToggler.js';
import VehiclePopup from './obj/VehiclePopup.js';
import RouteLayer from './obj/RouteLayer.js';
import VisableAgencies from './obj/VisableAgencies.js';
import AlertsDatabase from './obj/AlertsDatabase.js';
import StopLayer from './obj/StopLayer.js';
import StopInfoLayer from './obj/StopInfoLayer.js';
import LayerToggleController from './obj/LayerToggleController.js'

import UIMapOverlay from './obj/UI/UIMapOverlay.js';
import SettingContent from "./obj/UI/ContentSetting.js"
import UIContent from "./obj/UI/UIContent.js";
import ScheduleContent from "./obj/UI/ContentSchedule.js"
import LocationContent from './obj/UI/ContentLocation.js'
import AlertsContent from './obj/UI/ContentAlerts.js';

// local consts
const MAX_ZOOM_AGENCIES = 10;

// maplibre and map
export const maplibregl = maplibre;
export const map = createMap(maplibregl);

// global vars
export const MAX_VISABLE_UPDATE = 15;
export const SCREEN_MARGIN_EXTENTION = 0.01;
export const MAX_ZOOM_DEFINTE = 22;

// shared
export const agency_database = new AgencyDatabase();
export const vehicleLayer = new MarkerGroup(map);
export const vehiclePopup = new VehiclePopup(map);
export const routeLayer = new RouteLayer(map);
export const stopLayer = new StopLayer(map);
export const stopInfoLayer = new StopInfoLayer(map);
export const stopInfoController = new LayerToggleController(map, 22, 14.5, stopInfoLayer);
export const transitVehicleLayer = new ZoomToggler(MAX_ZOOM_DEFINTE, 10.5, map);
export const passengerVehicleLayer = new ZoomToggler(MAX_ZOOM_DEFINTE, 8.5, map);

// encapsulation
export const visableAgencies = new VisableAgencies(MAX_ZOOM_AGENCIES, map);
export const alertsDatabase = new AlertsDatabase()
visableAgencies.addUpdate_cb(alertsDatabase)

export let settingsData = {
	"bus_icon_layout":{
		"top":"num",
        "bottom":"vid"
	},
	"hide_stale":false,
    "stale_time_sec": 10,
	"display_onlyonroute":false,
	"display_bearing": true,
	"vehicle_popup_display" : false
}

export const G = {
    mappedVehicles: null,  // to keep track of clicked
    clickedVehicle: null // for caching vehicles
}



export const uiOverlay = new UIMapOverlay("map-common-overlay", true);
export const scheduleOverlay = new UIMapOverlay("map-schedule-overlay", true);
export const settingsUI = new SettingContent("settings_content", "Settings");
export const scheduleUI = new ScheduleContent("schedule_content");
export const locationUI = new LocationContent("location_content", "Teleport");
export const alertsUI = new AlertsContent("alerts_content", "Agency Alerts");


/**
 * Update anything that zooms
 */
export function updateZooms(){
	transitVehicleLayer.updateZoomStatus();
	passengerVehicleLayer.updateZoomStatus()
}