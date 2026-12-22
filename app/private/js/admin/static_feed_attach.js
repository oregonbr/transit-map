// const ws = new WebSocket("wss://data.oregonbr.com/ws?key=BEANSIfBEVO1");

// ws.onopen = () => {
//     console.log("ws connected")
//     // ws.send(JSON.stringify({
//     //     action: "channelSubcribe",
//     //     channels:["rt_parse"]
//     // }));
// };

// ws.onmessage = (event) => {
//     const response = JSON.parse(event.data);
//     const action = response.action
//     const data = response.data
//     console.log(data)
    
//     if(action === "subs"){

//     }
    
// };

async function ini(){
    let {static_feeds, available_site_agencies} = await getBackend("static_feeds/attachments");
    console.log(static_feeds, available_site_agencies)
    populate(static_feeds, available_site_agencies)
}

function populate(feeds, a){
    let body = document.getElementById("table-body")

    for(const feed of feeds){
        let main = document.createElement("tr")
        main.id = `static*${feed.id}`
        main.classList.add("highlight")

        let id = createCell(feed.static_feed_id)

        let agency_id = createCell(feed.id)
        let name= createCell(feed.name)

        let currenttext = (feed.site_agency_id)? feed.site_agency_id : "N/A"

        let cur = createCell(currenttext)
    
        let options = []
        options.push(createSelectorOptions(null, ''))
        for(const [key, value] of Object.entries(a)){
            options.push(createSelectorOptions(key, value, key))
        }

        let sele = createSelector(`selector*${feed.static_feed_id}*${feed.id}`, options)

        

        main.append(id, agency_id, name, cur, sele)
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

    function createCellContent(...content){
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

ini()