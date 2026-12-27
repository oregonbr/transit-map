const table = new TableController('feed-list')

const forWarning = ['vehicle_id_setup', "other", "trips", "vehicles", "alerts"];
const columns = ["vehicles", "trips", "alerts", "other", "update", "display", "format", "display_type", "vehicle_id_setup"];


async function ini(){
    await setAdminHeader();


    let d = await fetchGetBackend("/real_feeds")
    console.log(d);
    populate(d)

}

function populate(feeds){
    let body = table.getTableBody();

    for(const feed of feeds){
        let main = document.createElement("tr")
        main.id = `real-${feed.id}`
        main.classList.add("highlight");

        let id = table.createCell(feed.id);

        //let static = (feed.parent_static_id) ? feed.parent_static_id : ''
        //let parent = table.createCell(static)

        let vehicles_input = createTextInput(feed.vehicles, `real-vehicles-${feed.id}`,feed.vehicles, (e) => updateFeed(e, feed.vehicles));
        let trips_input = createTextInput(feed.trips, `real-trips-${feed.id}`, feed.trips, (e) => updateFeed(e, feed.trips));
        let alerts_input = createTextInput(feed.alerts, `real-alerts-${feed.id}`, feed.alerts, (e) => updateFeed(e, feed.alerts));
        let other_input = createTextInput(feed.other, `real-other-${feed.id}`, feed.other, (e) => updateFeed(e, feed.other));

        // create display type
        let display_types_select = createDisplayTypeDropdown (
            [["transit", "Transit"], ["passenger", "Passenger"]],
            `real-display_type-${feed.id}`,
            (e) => updateFeed(e, feed.display_type)

        );
        display_types_select.value = feed.display_type;
        
        // create vehicle_id set up
        let v_id_select = createDisplayTypeDropdown(
            [['', ""], ["vehicle-label", "GTFS Label"], ["vehicle-id", "GTFS Id"]],
            `real-vehicle_id_setup-${feed.id}`,
            (e) => updateFeed(e, feed.vehicle_id_setup)
        )
        v_id_select.value = feed.vehicle_id_setup

        let vehicles_ele = table.createCellContent(vehicles_input);
        let trips_ele = table.createCellContent(trips_input);
        let alerts_ele = table.createCellContent(alerts_input);
        let other_ele = table.createCellContent(other_input);

        let update_ele = table.createCellCheckboxInput(feed.update, `real-update-${feed.id}`, updateFeed);
        let display_ele = table.createCellCheckboxInput(feed.display, `real-display-${feed.id}`, updateFeed);
        let display_type_ele = table.createCellContent(display_types_select);
        let format_ele = table.createCell(feed.format);
        let v_id_ele = table.createCellContent(v_id_select);

        main.append(id,
            vehicles_ele, 
            trips_ele, 
            alerts_ele, 
            other_ele, 
            update_ele, 
            display_ele,
            display_type_ele,
            format_ele,
            v_id_ele
        );
        body.append(main)
    }
}
async function updateFeed(e, original_value = null){
    const main = e.target;
    console.log(e.target)
    const [real, column, updateId] = main.id.split('-');

    console.log(column, updateId, main.value, main.checked);

    if(forWarning.includes(column)) {
        if (!confirm(`Column ${column.toUpperCase()} is a delicate change!\nAre you sure?`)) {
            console.log("User exited")
            main.value = original_value;
            return;
        }
    }
    const updateTable = columns.indexOf(column);

    let updateValue = main.value
    switch (main.type) {
        case "checkbox":
            updateValue = main.checked
            break;
        default:
            console.log(updateValue)
            if(updateValue == '') updateValue = null;
            console.log(updateValue)
            break;
    }
    let response = await fetchPostBackend("/ud/real", {updateTable, updateId, updateValue})
    console.log(response);
    return;
    let t = document.getElementsByTagName("select")
    let updates = []
    for (const y of t){
        let h = y.id.split("-")
        let real_id = h[2]
        let [static_feed_id, static_agency_id] = y.value.split('*')
        if(y.value != "null") updates.push([Number(real_id), Number(static_feed_id), static_agency_id])
    }

    console.log(updates)
    if(!updates.length){return}
    let y = postBackend("ud/real/feed_attachments", {updates})

    if(y.status == "ok"){window.location.reload();}
}


ini()