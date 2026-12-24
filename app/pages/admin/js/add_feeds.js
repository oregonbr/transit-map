function addSiteAgency(){
    let host = document.getElementById("sa_content");
    let main = document.createElement("div")
    main.classList.add("contentElement")
    
    let titles = createRowContainer();
    let titleBox = createBoxWLabel(null, null, "Agency Title", "title")
    let titleShortBox = createBoxWLabel(null, null, "Short Title", "title_short", "40px")
    let code = createBoxWLabel(null, null, "Code", "code", "25px", async(e)=>{
        let value = e.target.value;
        if(!value)return;
        clearCodeExists()
        let isExisting = await getBackend(`codeexists/${value}`)
        if(isExisting){
            setCodeExists()
        }
    })
    titles.append(titleBox, titleShortBox, code)

    let refs = createRowContainer()
    let mdb = createBoxWLabel(null, null, "Mobility DB Ref", "mdb", "50px")
    let tl = createBoxWLabel(null, null, "Transit.land Ref", 'tl', "60px")
    refs.append(mdb, tl)

    let color_box = createRowContainer()
    let colors = createColorInput(null, 'color', null, null)
    let color_text = createColorInput(null, "color_text", "000000", null)
    color_box.append(colors, color_text)

    let localization = createRowContainer()
    let region = createBoxWLabel(null, null, "Region", "region", "20px")
    let country = createBoxWLabel(null, null, "Country", "country", "20px")
    let timezone = createBoxWLabel(null, null, "Timezone", "timezone")
    localization.append(country, region, timezone)

    
    let comCont = createRowContainer()
    let comments = createTextarea(null, "comments", 4, 70, "Comments...");
    comCont.append(comments)

    let deleteVox = createRowContainer()
    let button = createButton(null, "Delete Agency", ["delete"], (e)=>{
        let ele = e.target;
        let parent = ele.parentElement.parentElement;
        console.log(parent)
        parent.remove()
    })
    deleteVox.append(button)

    main.append(titles, refs, color_box, localization,comCont, deleteVox)
    host.append(main)
}

function addStaticFeed(){
    let host = document.getElementById("sf_content")

    let main = document.createElement("div")
    main.classList.add("contentElement")

    let agencies = document.createElement("div")
    agencies.classList.add("row-col", "static_agencies")

    let urlBox =createRowContainer()
    let url = createBoxWLabel(null, null, "URL", 'static_url', "300px", async (e)=>{
        let value = e.target.value
        if(!value) return;

        let r = await getStaticAgences(value)
        
        agencies.innerHTML = '';
        for(const l of r){
            let y = document.createElement("div")
            y.classList.add("flex-row", "sa_agencies")

            let a_id = createBoxWLabel(l[0], null, `Agency Id:`, "agency_id")

            let a = document.createElement("a")
            a.textContent = `Name: ${l[1]} Zone: ${l[2]}`

            let b = createBoxWLabel(null, null,"for ageny code", "for_agency_code", "40px")

            y.append(a_id, a, b)
            agencies.append(y)
        }
    })
    urlBox.append(url)

    let refs = createRowContainer()
    let mdb = createBoxWLabel(null, null, "Mobility DB Ref", "mdb", "50px")
    let tl = createBoxWLabel(null, null, "Transit.land Ref", 'tl', "60px")
    refs.append(mdb, tl)

    let comCont = createRowContainer()
    let comments = createTextarea(null, "comments", 4, 70, "Comments...");
    comCont.append(comments)

    let deleteVox = createRowContainer()
    let button = createButton(null, "Delete Agency", ["delete"], (e)=>{
        let ele = e.target;
        let parent = ele.parentElement.parentElement;
        console.log(parent)
        parent.remove()
    })
    deleteVox.append(button)

    main.append(urlBox, refs, comCont,agencies, deleteVox)
    host.append(main)
}
function addRealFeed(){
    let host = document.getElementById("rf_content")

    let main = document.createElement("div")
    main.classList.add("contentElement")

    let vehicles = createBoxWLabel(null, null, "Vehicles", "vehicles")
    let trips = createBoxWLabel(null, null, "Trips", "trips")
    let alerts = createBoxWLabel(null, null,"Alerts", "alerts")
    let other = createBoxWLabel(null, null, "other", "other")

    let sett = createRowContainer()
    let display_feed = createCheckBox(null, "Display Feed", "display_feed",true)
    let display_type = createBoxWLabel(null, null, "Display Type", "display_type")
    let real_type = createBoxWLabel(null, null, "Real Type", "type")
    let vehicle_id_position = createBoxWLabel(null, null, "Vehicle ID", "vehicle_id_position")
    sett.append(display_feed, real_type, display_type, vehicle_id_position)

    let feed_num = createRowContainer()
    let fors = createBoxWLabel(null, null, "For feed", "for_feed")
    feed_num.append(fors)

    let options = []
    options.push(createSelectorOptions("vehicles", 'Vehicles'))
    options.push(createSelectorOptions("trips", 'Trips'))
    options.push(createSelectorOptions("alerts", 'Alerts'))
    
    let feed_select = createRowContainer()
    let sele = createSelector("","select_feed", options)
    let view = createButton("", "view Feed", null, async(e) =>{
        let parent = e.target.parentElement.parentElement
        let option = parent.querySelector(`[name="select_feed"]`).value
        let link = parent.querySelector(`[name="${option}"]`).value
        if(link == ''){return}

        let type = parent.querySelector('[name="type"]').value
        if(type === '') type = "default"
        let r = await postBackend(`getGTFSRTData`, {link, type})
        
        parent.querySelector('[name="view_feed"]').innerHTML = JSON.stringify(r, null, 4)
        
    })
    feed_select.append(view, sele)

    let veiws = createTextarea(null, "view_feed", 25, 100, '')

    
    let deleteVox = createRowContainer()
    let button = createButton(null, "Delete Agency", ["delete"], (e)=>{
        let ele = e.target;
        let parent = ele.parentElement.parentElement;
        console.log(parent)
        parent.remove()
    })
    deleteVox.append(button)

    main.append(vehicles, trips,alerts, other, sett,feed_num, feed_select,veiws, deleteVox)
    host.append(main)

}

async function getStaticAgences(url){
    console.log(url)
    let r = await postBackend("temp/static_agencies",{link:url})
    console.log(r)
    return r;
}

function setCodeExists(){
    let o = document.getElementById("code_exist")
    console.log(o)
    o.classList.remove("none")
}
function clearCodeExists(){
    document.getElementById("code_exist").classList.add("none")
}
function setIncomplete(){
    let o = document.getElementById("incomplete_error")
    o.classList.remove("none")
}
function clearIncomplete(){
    document.getElementById("incomplete_error").classList.add("none")
}

function sendData(){
    let site_agencies = document.getElementById('sa_content').children
    let static_data = document.getElementById("sf_content").children
    let real_data =document.getElementById("rf_content").children
    clearIncomplete()

    let sa_parse = []
    for(const a of site_agencies){
        let code = a.querySelector('[name="code"]').value
        let title = a.querySelector('[name="title"]').value
        let title_short = a.querySelector('[name="title_short"]').value
        let country = a.querySelector('[name="country"]').value
        let region = a.querySelector('[name="region"]').value
        let zone = a.querySelector('[name="timezone"]').value
        let color = a.querySelector('[name="color"]').value
        let color_text = a.querySelector('[name="color_text"]').value
        let mdb = a.querySelector('[name="mdb"]').value
        let tl = a.querySelector('[name="tl"]').value
        let com = a.querySelector('[name="comments"]').value

        if((code == "") || (title == "") || (country == "") || (region == "") || (zone == "") ){setIncomplete(); return;}

        if(title_short == '') title_short = null
        if(mdb == '') mdb = null
        if(tl == "") tl = null
        if(com == '') com = null

        let fn = [code, title, title_short, country, region, zone, color,color_text,mdb,tl,com]
        sa_parse.push(fn)
    }
    let sf_parse = []
    for(const s of static_data){
        let link = s.querySelector('[name="static_url"]').value
        let comments = s.querySelector("[name='comments']").value
        let mdb = s.querySelector('[name="mdb"]').value
        let tl = s.querySelector('[name="tl"]').value

        let thefor = []
        for(const p of s.querySelector('.sa_agencies')){
            let static_agency_id = p.querySelector("agency_id").value
            let site_agency_code = p.querySelector("for_agency_code")
            thefor.push([static_agency_id, site_agency_code])
        }

        if(link == ""){setIncomplete(); return;}

        if(comments == ""){comments = null}
        if(mdb == '') mdb = null
        if(tl == '') tl = null

        let fn = [link, comments, mdb, tl, thefor]
        sf_parse.push(fn)
    }

    let rf_parse = []
    for(const r of real_data){
        let v = r.querySelector("[name='vehicles']").value
        let t = r.querySelector("[name='trips']").value
        let a = r.querySelector('[name="alerts"]').value
        let o = r.querySelector('[name="other"]').value

        let type = r.querySelector("[name='type']").value
        let display_type = r.querySelector('[name="display_type"]').value
        let display_feed = r.querySelector('[name="display_feed"]').isChecked
        let v_p = r.querySelector('[name="vehicle_id_position"]').value

        let forfeed = r.querySelector('[name="for_feed]').value

        if(v == '') v = null
        t = (t=='') ? t : null
        if(a == '') a = null
        if(o == '') o = null
        if(type == '') type = "default"
        if(display_type == '') display_type= "transit"
        if(v_p == '') v_p = null


        let fn = [v,t,a,type,display_type, display_feed, v_p, forfeed]
        rf_parse.push(fn)
    }

    let out = {
        agencies:sa_parse,
        static:sf_parse,
        real:rf_parse
    }
    console.log(out)
}
