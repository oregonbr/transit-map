import UIContent from "./UIContent.js";
import { uiOverlay, agency_database } from "../../globals.js";
import * as util from "../../util.js"

export default class ScheduleContent extends UIContent {
    constructor(id) {
        super(id)
    }

    createContent(){
        return this.createLoadingScreen();
    }

    async getBlockContent(static_feed_id, block_id, start_date, real){
        this.set(this.createLoadingScreen())
        uiOverlay.setContent(this)

        console.log(static_feed_id, block_id, start_date, real)
        let [y, i] = await util.getBlockInfo(static_feed_id, block_id, start_date)
        console.log(y, i)
        let tz = agency_database.getTimezone(agency_database.getAgencyIdFromRealId(real))
        let time = (start_date)? util.getYMDToEpoch(start_date, tz) : getTimzoneMidnight(tz)

        // create the structure
        //let table = this.createTableStructure()

        // add the body elements

        let main = document.createElement("div");
        main.classList.add("mapUIScheduleTable")
        main.append(this.createTableStructure())

        for(let row of y){
            const color = row.color;
            const short_name = row.short_name;
            let tr = document.createElement('div');
            tr.classList.add("mapUIScheduleSecHeader")
            
            // route number
            let route = document.createElement("div");
            route.classList.add("route", "cell")

            let sn_icon = document.createElement("div")
            sn_icon.classList.add("lato-bold")
            if(short_name){
                sn_icon.classList.add("number_icon")
                sn_icon.textContent = filterText(row.short_name);
                sn_icon.style.backgroundColor = "#"+row.color;
                sn_icon.style.color = "#"+row.color_text;
            } else {
                sn_icon.classList.add("color_icon")
                sn_icon.style.backgroundColor = "#"+row.color;
            }
            

            let name = document.createElement("div")
            name.textContent = row.headsign
            name.classList.add("text")

            route.append(sn_icon, name)

            let timesDis = document.createElement("div")
            let three = `${getEpochToFormat((row.start_time + time), tz)} - ${getEpochToFormat((row.end_time + time), tz)}`
            //console.log(three, getEpochToFormat((row.start_time + time), tz))
            timesDis.textContent = three
            timesDis.classList.add("text", "times", "cell")

            let stop_cnt = document.createElement("div")
            stop_cnt.classList.add("cell", "stops", "text")
            stop_cnt.textContent = `Count: ${row.stop_count}`

            let details = document.createElement("div");
            details.classList.add("tripDetails", "hide");
            details.id = "t-" + row.trip_id;

            // // encaspulate the details
            // let details_main = document.createElement("tr")
            // let details_td = document.createElement("td")
            // details_td.colSpan = 4;
            // details_td.append(details)
            // details_main.append(details_td)

            tr.append(route, timesDis, stop_cnt);

            tr.addEventListener("click", (e) => {
                let box = document.getElementById("t-" + row.trip_id);
                box.classList.toggle("hide")
            });
            
            main.append(tr, details)
        }

        // add arrival time
        for(let line of i){
            let box = main.querySelector("#t-" + line.trip_id);
            //console.log(box)
            let stop = document.createElement("div");
            stop.innerText = getEpochToFormat((line.arrival + time), tz) + " | " + line.stop_id + " | " + line.name
            box.append(stop)
        }

        this.set(main);
        uiOverlay.setContent(this, `Block: ${block_id} Schedule`)
        uiOverlay.displayPopout() // keep this bc idr why it closes
    }

    show(static_feed_id, block_id, start_date, real){
        uiOverlay.setSize("large")
        uiOverlay.setContent(this, "Schedule", this.id)
        this.getBlockContent(static_feed_id, block_id, start_date, real);
        uiOverlay.displayPopout()
    }

    /**
     * creates the default head
     */
    createTableStructure(){
        let main = document.createElement('div')
        main.classList.add("mapUIScheduleSecHeader")

        let route = document.createElement("div");
        route.textContent = "Route"
        route.classList.add("text_head", "cell","route")
        


        let timesDis = document.createElement("div")
        timesDis.textContent = "Times"
        timesDis.classList.add("text_head", "times", "cell")

        let stop_cnt = document.createElement("div")
        stop_cnt.classList.add("cell", "stops", "text_head")
        stop_cnt.textContent = "Stop Count"

        main.append( route, timesDis, stop_cnt)

        return main;
    }

    


}