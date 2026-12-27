const table = new TableController('attach-table')
async function ini(){
    await setAdminHeader();

    let d = await fetchGetBackend("/real_feeds/attachments");
    let a = await fetchGetBackend("/static_feeds/attachments");

    let o = []
    for (const row of a) {
        o.push([`${row.static_feed_id}-${row.static_agency_id}`, row.static_agency_name])
    }

    console.log(d, a)
    populate(d,o);
}

function populate(feeds, drop_vals){
    let body = table.getTableBody();

    for(const feed of feeds){
        let main = document.createElement("tr")
        main.id = `real-${feed.real_feed_id}`
        main.classList.add("highlight")
        let change_select = createDisplayTypeDropdown(drop_vals,  `select-${feed.real_feed_id}`, updateChanges)
        change_select.value = `${feed.parent_static_id}-${feed.parent_static_agency_id}`;

        let icon = createAgencyIcon(feed)

        let id = table.createCell(feed.real_feed_id)
        let static_id = table.createCell(feed.parent_static_id)

        let agency_id = table.createCell(feed.parent_static_agency_id)
        let name = table.createCell(feed.static_agency_name)

        let change_to = table.createCellContent(change_select);


        main.append(id, static_id, agency_id, change_to)
        body.append(main)
    }
}

async function updateChanges(e){
    const main = e.target;
    const id_seg = main.id.split('-');
    const update_id = id_seg[1];
    console.log(update_id)
    let [parent_static_id, parent_static_agency_id] = main.value.split('-');

    let response = await fetchPostBackend(`/ud/real/attachment`, {parent_static_id, parent_static_agency_id, update_id})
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

ini();