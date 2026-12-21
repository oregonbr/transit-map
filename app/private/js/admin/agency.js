const urlParams = new URLSearchParams(window.location.search);
const id = urlParams.get('id');

async function ini(){
    let headerHtml = await getHTML("../common/header.html")
    document.querySelector("#header-location").innerHTML = headerHtml

    let d = await postBackend("agency", {id})
    console.log(d)
    populateData(d)
}

ini()

function populateData(data){
    // run/populate main data

    // set values to page
    // set titles
    let title = data['title']
    document.getElementById("title_large").textContent = title
    document.getElementById("icon_long").textContent = title
    document.getElementById("title").value = title
    document.getElementById("title").onchange = changedBox

    let title_short = data['title_short']
    document.getElementById("title_short").value = title_short
    document.getElementById("title_short").onchange = changedBox
    if(title_short != null && title_short != ''){
        let e = document.getElementById("icon_short")
            e.textContent = data['title_short']
            e.classList.remove("none")
    }

    // set colors
    document.getElementById("icon_long").style.backgroundColor = data['color']
    document.getElementById("icon_short").style.backgroundColor = data["color"]
    document.getElementById("color").value = data["color"]
    document.getElementById("color").onchange = changedBox
    // text color
    document.getElementById("icon_long").style.color = data["color_text"]
    document.getElementById("icon_short").style.color = data["color_text"]
    document.getElementById("color_text").value = data["color_text"]
    document.getElementById("color_text").onchange = changedBox

    //agency id
    document.getElementById("agency_id_large").textContent = data["agency_id"]
    //document.getElementById("agency_id").textContent = data["agency_id"]

    // set mdb, tl, 
    document.getElementById('mdb').value = data['mdb']
    document.getElementById('tl').value = data['tl']
    document.getElementById('code').value = data['code']
    
    document.getElementById("mdb").onchange = changedBox
    document.getElementById("tl").onchange = changedBox
    document.getElementById("code").onchange = changedBox

    // localization
    document.getElementById("country").textContent = data['country']
    document.getElementById("region").textContent = data['region']
    document.getElementById("timezone").textContent = data['timezone']
    
    
}

function changedBox(e){
    let item = e.target
    let id = item.id

    if(item.placeholder != item.value){
        item.classList.add("changed")
    }
    else{
        item.classList.remove("changed")
    }

    if(id == "color" || id == "color_text" || id == "title" || id == "title_short"){
       setUpdatedIcons()
    }
}

function setUpdatedIcons(){
    let title = document.getElementById('title').value
    let title_short = document.getElementById("title_short").value

    let color = document.getElementById("color").value
    let color_text = document.getElementById("color_text").value

    let icon = document.getElementById("icon_long")
    let icon2 = document.getElementById("icon_short")

    icon.textContent = title;
    icon.style.backgroundColor = color;
    icon.style.color = color_text;

    icon2.classList.add('none')
    if(title_short != ''){
        icon2.classList.remove("none")
        icon2.textContent = title_short;
        icon2.style.backgroundColor = color;
        icon2.style.color = color_text;
    }
}

async function sendUpdates(){
    let changedElements = document.querySelectorAll(".changed")

    if(!changedElements.length) return;

    let updates = {}
    for(let ele of changedElements){
        let value = (ele.value != "null") ? ele.value : null
        updates[ele.id] = value
    }

    console.log(updates)
    let {status} = await postBackend("ud/agency", {id, updates})
    if(status == "nok"){
        setBackendError()
        return;
    }
    window.location.reload();
}

function setBackendError(){
    document.getElementById("be_fail").classList.remove("none")
}
function clearBackendError(){
    document.getElementById("be_fail").classList.add("none")
}

function setFormError(name){
    let o = document.getElementById("invalid_input")
    o.classList.remove("none")
    o.textContent = `Invalid Input for: ${name}`
}
function clearFormError(){
    document.getElementById("invalid_input").classList.add("none")
}

function clearError(){
    clearBackendError()
    clearFormError()
}

function resetPage(){
    window.location.reload();
}
