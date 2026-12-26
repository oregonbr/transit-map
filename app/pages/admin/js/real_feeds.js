const table = new TableController('feed-list')

async function ini(){
    await setAdminHeader();


    let d = await fetchGetBackend("/real_feeds")
    // let a = await getBackend('avaiable_feeds/static_agencies')
    console.log(d)
    // populate(d, a)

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

        let vehicles_ele = table.createCellTextInput(feed.vehicles, `real-vehicles-${feed.id}`);
        let trips_ele = table.createCellTextInput(feed.trips, `real-trips-4${feed.id}`);
        let alerts_ele = table.createCellTextInput(feed.alerts, `real-alerts-${feed.id}`);
        let other_ele = table.createCellTextInput(feed.other, `real-other${feed.id}`);
        
        let update_ele = table.createCellCheckboxInput(feed.update, `real-update${feed.update}`);
        let display_ele = table.createCellCheckboxInput(feed.update, `real-display${feed.display}`);
        main.append(id, vehicles_ele, trips_ele, alerts_ele, other_ele, update_ele, display_ele);
        body.append(main)
    }
}

async function updateFeed(e){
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
    let y = await postBackend("ud/real/feed_attachments", {updates})

    if(y.status == "ok"){window.location.reload();}
}


ini()