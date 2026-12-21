import UIContent from "./UIContent.js";
import { settingsData } from "../../../globals.js";
import { placeVehicleMarkers } from "../../../markers.js";
import { uiOverlay } from "../../../globals.js";


export default class SettingContent extends UIContent {
    static vIconOptions = {
        "num": "Route",
        "vid": "Vehicle",
        "no": "None"
    }
    constructor(id) {
        super(id)
    }

    createContent(){
        let main = document.createElement("div");
        main.classList.add("mapUIContent")

        let title = document.createElement("div")
        title.textContent = "Settings"
        title.classList.add("mapUIPopoutTitle", "lato-bold")

        let topDrop = this.createDropdown(
            "Icon Top: ", 
            settingsData.bus_icon_layout,
            SettingContent.vIconOptions,
            "top",
            placeVehicleMarkers
        )
        let bottomDrop = this.createDropdown(
            "Icon Bottom: ", 
            settingsData.bus_icon_layout,
            SettingContent.vIconOptions,
            "bottom",
            placeVehicleMarkers
        )
        let stale = this.createCheckmark("Dispaly Stale", settingsData, "hide_stale", placeVehicleMarkers)
        let stale_time = this.createTextBox("Stale Time", "settings-stale_time", "Mins", settingsData.stale_time_sec, "25px", (e) =>{
            let value = Number(e.target.value);
            console.log(value)
            if(Number.isNaN(value)) return;
            settingsData.stale_time_sec = value
            getVehicles();
            
        })
        let onroute = this.createCheckmark("Dispaly On Route", settingsData, "display_onlyonroute", placeVehicleMarkers)
        let bearing = this.createCheckmark("Dispaly Rotation", settingsData, "display_bearing", placeVehicleMarkers)

        
        main.append(topDrop, bottomDrop, stale, stale_time, onroute, bearing)
        return main;
    }

    show(){
        uiOverlay.setSize("small")
        uiOverlay.setContent(this, "Settings", this.id)
        uiOverlay.displayPopout()
    }
}