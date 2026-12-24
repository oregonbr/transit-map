const urlParams = new URLSearchParams(window.location.search);
const id = urlParams.get('id');

async function ini() {
    let y = await postBackend('real_feed', {id})   

    let head = document.getElementById("head")
    head.textContent = `Real Feed ${y.id} Info`
    console.log(y)
    populateData(y) 
}

async function getVisualDate(){
    let select_value = document.getElementById("data_selection").value

    let link = document.getElementById(select_value).value
    let type = document.getElementById("type").value

    let box = document.getElementById('data_visualize_box')
    box.innerHTML = "getting data"

    if(type =='') type = "default";

    let data = await postBackend(`getGTFSRTData`, {link, type})
    box.innerHTML = JSON.stringify(data, null, 4);
}

function populateData(data){
    // run/populate main data
    for(const [key, value] of Object.entries(data)){
        let element = document.getElementById(key)
        if(!element) {continue}
        
        let tag = element.tagName;
        if(tag == 'A' || tag == "H2") {element.textContent = value;}
        if (tag == "INPUT") {
            let type = element.type;
            if(type == "color" || type == "text"){

                element.value = value;
                element.placeholder = value
                element.onchange = changedBox
            }
        }
    }
}

function changedBox(e){
    let item = e.target

    if(item.placeholder != item.value){
        item.classList.add("changed")
    }
    else{
        item.classList.remove("changed")
    }

    if(item.type == "color"){
        updateMap();
    }
}

ini()