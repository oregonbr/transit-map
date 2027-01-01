const table = new TableController('feed-list')

const forWarning = ['vehicle_id_setup', "other", "trips", "vehicles", "alerts"];
const columns = ["vehicles", "trips", "alerts", "other", "update", "display", "format", "display_type", "vehicle_id_setup", "comments"];


async function ini(){
    await setAdminHeader();

    let d = await fetchGetBackend("/real_feeds")
    populate(d)
}

function populate(feeds){
    let body = table.getTableBody();

    for(const feed of feeds){
        let main = document.createElement("tr")
        main.id = `real-${feed.id}`
        main.classList.add("highlight");

        let id_ele = document.createElement("a");
        id_ele.textContent = feed.id;
        id_ele.href = `/admin/real_vehicles?id=${feed.id}`;
        let id = table.createCellContent(id_ele);

        let vehicles_input = createTextInput(feed.vehicles, `vehicles-${feed.id}`,feed.vehicles, (e) => updateFeed(e, feed.vehicles, columns, "/real"));
        vehicles_input.addEventListener("blur", function() {
            navigator.clipboard.writeText(this.value);
        });
        let trips_input = createTextInput(feed.trips, `trips-${feed.id}`, feed.trips, (e) => updateFeed(e, feed.trips, columns, "/real"));
        trips_input.addEventListener("blur", function() {
            navigator.clipboard.writeText(this.value);
        });
        let alerts_input = createTextInput(feed.alerts, `alerts-${feed.id}`, feed.alerts, (e) => updateFeed(e, feed.alerts, columns, "/real"));
        alerts_input.addEventListener("blur", function() {
            navigator.clipboard.writeText(this.value);
        });
        let other_input = createTextInput(feed.other, `other-${feed.id}`, feed.other, (e) => updateFeed(e, feed.other, columns, "/real"));
        other_input.addEventListener("blur", function() {
            navigator.clipboard.writeText(this.value);
        });

        // create display type
        let display_types_select = createDisplayTypeDropdown (
            [["transit", "Transit"], ["passenger", "Passenger"]],
            `display_type-${feed.id}`,
            (e) => updateFeed(e, feed.display_type, columns, "/real")

        );
        display_types_select.value = feed.display_type;
        
        // create vehicle_id set up
        let v_id_select = createDisplayTypeDropdown(
            [['', ""], ["vehicle-label", "GTFS Label"], ["vehicle-id", "GTFS Id"]],
            `vehicle_id_setup-${feed.id}`,
            (e) => updateFeed(e, feed.vehicle_id_setup, columns, "/real")
        )
        v_id_select.value = feed.vehicle_id_setup

        let vehicles_ele = table.createCellContent(vehicles_input);
        let trips_ele = table.createCellContent(trips_input);
        let alerts_ele = table.createCellContent(alerts_input);
        let other_ele = table.createCellContent(other_input);

        let update_ele = table.createCellCheckboxInput(feed.update, `update-${feed.id}`, (e) => updateFeed(e, null, columns, "/real"));
        let display_ele = table.createCellCheckboxInput(feed.display, `display-${feed.id}`, (e) => updateFeed(e, null, columns,"/real"));
        let display_type_ele = table.createCellContent(display_types_select);
        let format_ele = table.createCell(feed.format);
        let v_id_ele = table.createCellContent(v_id_select);
        let area = table.createCellTextArea(feed.comments, `comments-${feed.id}`, (e) => updateFeed(e, feed.comments, columns, "/real"))

        main.append(id,
            vehicles_ele, 
            trips_ele, 
            alerts_ele, 
            other_ele, 
            update_ele, 
            display_ele,
            display_type_ele,
            format_ele,
            v_id_ele,
            area
        );
        body.append(main)
    }
}
ini()