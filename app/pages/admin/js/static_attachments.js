const table = new TableController('attach-table')
async function ini(){
    await setAdminHeader();

    let d = await fetchGetBackend("/static_feeds/attachments");
    let a = await fetchGetBackend("/agencies/code");

    console.log(d)
    const drop = [];
    for(const row of a) {
        drop.push([row.id, row.code])
    }

    populate(d, drop);
}

function populate(feeds, drop_vals){
    let body = table.getTableBody();

    for(const feed of feeds){
        let main = document.createElement("tr")
        main.id = `static-${feed.id}`
        main.classList.add("highlight")
        let change_select = createDisplayTypeDropdown(drop_vals,  [feed.static_feed_id, feed.static_agency_id].join("-"), updateChanges)
        change_select.value = feed.site_agency_id;

        let icon = createAgencyIcon(feed)

        let id = table.createCell(feed.static_feed_id)

        let agency_id = table.createCell(feed.static_agency_id)
        let name = table.createCell(feed.static_agency_name)

        let cur = table.createCellContent(icon);
        let change_to = table.createCellContent(change_select);
        //let sele = createSelector(`selector*${feed.static_feed_id}*${feed.id}`, options)

        main.append(id, agency_id, name, cur, change_to)
        body.append(main)
    }
}

async function sendChanges(){
    let o = document.getElementsByTagName("select")
    let updates = []
    for(const s of o){
        if(s.value == "null"){continue}
        let g = s.id.split('*')
        let static_feed = g[1];
        let static_agency_id = g[2];

        updates.push([static_feed, static_agency_id, s.value])
    }

    console.log(updates)
    let {status} = await postBackend("ud/static_feed/attachments", {updates})
    if(status == "nok"){console.error("our"); return}
    //window.location.reload();
}

async function updateChanges(e){
    const main = e.target;
    const [static_feed_id, static_agency_id] = main.id.split('-');
    console.log(main.id)
    let new_site_agency_id = main.value;

    let response = await fetchPostBackend(`/ud/static_feed/attachment`, {static_feed_id, static_agency_id, new_site_agency_id})
    console.log(response);

    if (response.status === "error") {
        alert("Nothing was updated!")
        main.value = original_value;
    }
    return;
}

function createAgencyIcon(data){
    let main = document.createElement('div')
    main.classList.add("icon", "lato-bold")

    main.textContent = data.site_agency_title
    main.style.backgroundColor = data.site_agency_color
    main.style.color = data.site_agency_color_text

    return main;
}

ini()