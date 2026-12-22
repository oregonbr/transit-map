async function ini(){
    let d = await getBackend("real_feeds")
    let a = await getBackend('avaiable_feeds/static_agencies')
    console.log(d,a)
    populate(d, a)

}

function populate(feeds, list){
    let body = document.getElementById("table-body")

    for(const feed of feeds){
        let main = document.createElement("tr")
        main.id = `real-${feed.id}`
        main.classList.add("highlight");

        let real_info = document.createElement("a")
        real_info.href = `/admin/real/view.html?id=${feed.id}`
        real_info.textContent = feed.id;

        let id = createCellContent([real_info])

        let static = (feed.parent_static_id) ? feed.parent_static_id : ''
        let parent = createCell(static)

        let vehicles = createCellText(feed.vehicles, `real-vehicles-${feed.id}`)
        let trips = createCellText(feed.trips, `real-trips-4${feed.id}`)
        let alerts = createCellText(feed.alerts, `real-alerts-${feed.id}`)
        let other = createCellText(feed.other, `real-other${feed.id}`)
        
        let o = []
        o.push(createSelectorOptions('null', ''))
        for(const row of list){
            let y = createSelectorOptions(row, row)
            o.push(y)
        }

        let selected = createSelector(`real-static-${feed.id}`, o)

        main.append(id, parent, vehicles, trips, alerts, other, selected)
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
    //array ofmitems
    function createSelector(id, items){
        let main = document.createElement("select")
        main.id=id

        for(const ele of items){
            main.append(ele)
        }
        return main
    }

    function createSelectorOptions(value, textContent, title = null){
        let o = document.createElement('option')                
        o.value = value
        o.textContent= textContent
        if(title) o.title = title
        return o
    }

    function createCellContent(content){
        let main = document.createElement('td')
        main.classList.add('cell-content')
 
        for(ele of content){
            main.append(ele)
        }
        return main
    }

    async function updateFeed(e){
        let ele = e.target
        console.log(ele)

        let id = ele.id
        id = id.split('*')
        let static_feed_id = id[3]

        let msg = document.getElementById(`static-message-${static_feed_id}`)
        msg.innerText = "feed is sent for updating"
        postBackend("ud/static_feed/parse", {static_feed_id})
    }


}

async function updateFeed(e){
    let t = document.getElementsByTagName("select")
    let updates = []
    for (const y of t){
        let h = y.id.split("-")
        let real_id = h[2]
        let [static_feed_id, static_agency_id] = y.value.split('-')
        if(y.value != "null") updates.push([real_id, static_feed_id, static_agency_id])
    }

    console.log(updates)
    if(!updates.length){return}
    //let y = await postBackend("ud/real/feed_attachments", {updates})

    //if(y.status == "ok"){window.location.reload();}
}


ini()