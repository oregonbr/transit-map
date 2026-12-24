async function ini(){
    let d = await getBackend("static_feeds")
    populate(d)

}

function populate(feeds){
    let body = document.getElementById("table-body")

    for(const feed of feeds){
        let main = document.createElement("tr")
        main.id = `static-${feed.id}`

        let id = createCell(feed.id)

        let url = createCellText(feed.url, `static-url-${feed.id}`, "list-url")

        let last_updated = createCell(feed.last_updated)
        
        let mdb = createCellText(feed.mdb, `static-mdb-${feed.id}`, "list-mdb")
        let tl = createCellText(feed.tl, `static-tl-${feed.id}`, "list-tl")

        let area = createCellTextArea(feed.comments, `static-comments-${feed.id}`)

        // for actions
        let update_feed = createButton(`static-button-update_feed-${feed.id}`, "Update Feed", updateFeed)

        let actions = createCellContent(update_feed);

        let mess = createCell('', `static-message-${feed.id}`)

        main.append(id, url, last_updated, mdb, tl, area, actions, mess)
        body.append(main)
    }

    function createCell(text, id = ""){
        let main = document.createElement("td")
        main.innerText = text
        main.id = id

        return main
    }

    function createCellText(value, id = null, className = null){
        let main = document.createElement("td")

        let text = document.createElement("input")
        text.value = value
        text.type = "text"
        if(id) text.id = id
        if(className) text.classList.add(className)
        main.append(text)

        return main
    }

    function createCellTextArea(value, id, className = null){
        let main = document.createElement('td')

        let area = document.createElement('textarea')
        area.value = value
        area.rows = 2;
        area.cols = 30;
        if(id) area.id = id
        if (className) area.classList.add(className)

        main.append(area)

        return main
    }

    function createButton(id, text, onclick){
        let b = document.createElement("button")
        b.textContent = text
        b.id = id
        b.onclick = onclick
        return b
    }

    function createCellContent(...content){
        let main = document.createElement('td')
        main.classList.add('cell-content')
 
        for(ele of content){
            main.append(ele)
        }
        return main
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