import UIContent from "./UIContent.js";
import { uiOverlay } from "../../globals.js";
import * as util from "../../util.js"

export default class ScheduleContent extends UIContent {
    constructor(id, title = null) {
        super(id, title)
    }

    async getBlockContent(static_feed_id, block_id, start_date, real){
        this.setContent(this.createLoadingScreen())
        let tripResult = await util.fetchPostBackend("/block/schedule",{static_feed_id, block_id, start_date})
        this.setTitle(`Block ${block_id} Schedule`)

        let main = document.createElement("div");
        main.classList.add("mapUISchedule")
        main.append(this.createScheduleHeader());

        // iterate through each trip
        for(let trip of tripResult){
            // create a section
            let section = document.createElement('div');
            section.classList.add("mapUIScheduleSection");

            // create the cells of the grid
            let icon_dom = this.createIcon(trip);

            let headsign_dom = document.createElement("div");
            headsign_dom.textContent = trip.headsign;
            headsign_dom.classList.add("headsign");

            let times_dom = document.createElement("div");
            times_dom.textContent = util.getSecondsToHour(trip.start_time);
            times_dom.classList.add("times");

            let stop_dom = document.createElement("div");
            stop_dom.textContent = trip.stop_count;
            stop_dom.classList.add('stop-cnt')

            let table = this.createTable("Stop Id", "Stop Name", "Arrival");
            table.classList.add("scheduleTable", "hide"); // hide is outside of ui css
            this.populateScheduleTable(table, trip.stops)

            // append to section
            section.append(icon_dom, headsign_dom, times_dom, table, stop_dom);

            // add callback to section
            section.onclick = (e) => {
                table.classList.toggle("hide");
            }

            // append section to main
            main.append(section);
        }

        this.setContent(main)
    }

    createScheduleHeader() {
        let header = document.createElement('div');
        header.classList.add('mapUIScheduleHeader', 'lato-bold');

        let icon_head = document.createElement("div");
        icon_head.textContent = "Route";

        let dest_head = document.createElement("div");
        dest_head.textContent = "Desintation";

        let times_head = document.createElement("div");
        times_head.textContent = "Times";

        let stop_cnt_head = document.createElement("div");
        stop_cnt_head.textContent = "Stop Count"

        header.append(icon_head, dest_head, times_head, stop_cnt_head);

        return header;
    }

    createIcon(row) {
        let sn_icon = document.createElement("div")
        sn_icon.classList.add("lato-bold")
        if(row.short_name){
            sn_icon.classList.add("number_icon")
            sn_icon.textContent = util.filterText(row.short_name);
            sn_icon.style.backgroundColor = "#"+row.color;
            sn_icon.style.color = "#"+row.color_text;
        } else {
            sn_icon.classList.add("color_icon")
            sn_icon.style.backgroundColor = "#"+row.color;
        }
        return sn_icon
    }

    populateScheduleTable(table, schedule) {
        let body = table.querySelector("tbody");

        for(const stop of schedule) {
            let tr = document.createElement("tr");

            let stopId = document.createElement("td");
            stopId.textContent = stop.stop_id;

            let stopName = document.createElement("td");
            stopName.textContent = stop.stop_name;

            let arrival = document.createElement("td");
            arrival.textContent = util.getSecondsToHour(stop.arrival_time);

            tr.append(stopId, stopName, arrival);
            body.append(tr);
        }
    }
}