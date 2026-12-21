import UIContent from "./UIContent.js";
import { uiOverlay } from "../../../globals.js";
import { map } from "../../../globals.js";

export default class LocationContent extends UIContent {
    constructor(id) {
        super(id)
        this.data = {
            state :null,
            city: null,
            region: null,
            other: null,
        }
        this.id = "location_content"
    }

    createContent(){
        let main = document.createElement("div");
        main.classList.add("mapUIContent")

        // create selectable tabs, not confused with tag
        let tagContainer = this.createTabContainer()

        let statesTab = this.createTabElement("States", "ui_statesTab");
        statesTab.addEventListener("click", () =>{
            this.populateTabDropdown("state")
        })
        
        let citiesTab = this.createTabElement("Cities", "ui_citiesTab");
        citiesTab.addEventListener("click", () =>{
            this.populateTabDropdown("city")
        })

        let regionTab = this.createTabElement("Regions", "ui_regionsTab");
        regionTab.addEventListener("click", ()=>{
            this.populateTabDropdown("region")
        })
        
        tagContainer.append(statesTab,citiesTab, regionTab)

        let tadDrop = this.createTabDropdown()

        main.append(tagContainer, tadDrop)
        this.drop = tadDrop;
        return main;
    }

    // this is the initial. will get data is not existant
    createTabDropdown(){
        let main = document.createElement("div")
        main.classList.add('mapUItabButtonDropdown', "hide")
        main.textContent = "loading"
        return main;
    }

    // populate drop
    async populateTabDropdown(type){
        // is missing data
        if(!this.data[type]){
            let d = await fetch("https://data.oregonbr.com/getMapLocations/" + type)
            this.data[type] = await d.json();
        }

        let locations = this.data[type]
        this.drop.innerHTML = ""
        this.drop.classList.remove("hide")
        //iterate each
        for(const loc of locations){
            let ele = document.createElement('div')
            ele.textContent = loc.name
            ele.classList.add("mapUIDropdownButtonElement", "lato-light")

            // add listeners
            ele.addEventListener("click", ()=>{
                map.jumpTo({center: [loc.lng, loc.lat], zoom:loc.zoom})

                const url = new URL(window.location.href);
                url.searchParams.set("region", loc.code);
                window.history.pushState({}, '', url);
            })
            
            this.drop.append(ele);
        }

    }


    show(){
        uiOverlay.setSize("small")
        uiOverlay.setContent(this, "Jump To...", this.id)
        uiOverlay.displayPopout()
    }
}
