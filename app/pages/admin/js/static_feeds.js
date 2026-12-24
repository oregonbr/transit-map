const table = new TableController('feed-list')

async function ini(){
    await setAdminHeader();

    let d = await fetchGetBackend("/static_feeds")
    console.log(d)
    populate(d)

}

function populate(feeds){
    let body = table.getTableBody();

    for(const feed of feeds){
        let main = document.createElement("tr")
        main.id = `static-${feed.id}`

        let id = table.createCell(feed.id)
        let url = table.createCellTextInput(feed.url, `static-url-${feed.id}`, null, "list-url")
        let last_updated = table.createCell(getTime(feed.last_updated));
        let mdb = table.createCellTextInput(feed.mdb, `static-mdb-${feed.id}`, null, "list-mdb")
        let tl = table.createCellTextInput(feed.tl, `static-tl-${feed.id}`, null, "list-tl")
        let area = table.createCellTextArea(feed.comments, `static-comments-${feed.id}`)
        let actions = table.createCellContent(createButton(`static-button-update_feed-${feed.id}`, "Update Feed", updateFeed));

        let mess = table.createCell('', `static-message-${feed.id}`)

        main.append(id, url, last_updated, mdb, tl, area, actions, mess)
        body.append(main)
    }
}

async function updateFeed(e){
    let ele = e.target
    console.log(ele)

    let id = ele.id.split("-")
    let static_feed_id = id[3]
    console.log(static_feed_id)
    let msg = document.getElementById(`static-message-${static_feed_id}`)
    msg.innerText = "feed is sent for updating"
    postBackend("ud/static_feed/parse", {static_feed_id})
}

async function updateAllFeeds(){
    let download_new_data = document.getElementById("download").checked
    let clear_database = document.getElementById("cleardb").checked
    postBackend('ud/static_feeds/all', {download_new_data,clear_database});
}


ini()