let sent = false;
let running_checks = false;

async function ini(){

}

async function getVisualData() {
    let type = document.getElementById("data_selection")

    let link = document.getElementById(type.value);
    let real_type = document.getElementById("real_type")

    let rt_value = real_type.value;
    //console.log(link, type)
    let link_val = link.value;
    if(link_val==null || link_val === "") {return}
    if(rt_value === ''){rt_value = "default"}

    let string = await getAgencyRTData(link_val, rt_value)

    let box = document.getElementById("data_visualize_box")
    box.innerHTML = JSON.stringify(string, null, 4)
}

async function addAgency(){
    if(sent){return}
    if(running_checks){return}
    running_checks = true;

    clearError()
    let newData=document.getElementsByClassName("new_data");
    console.log(newData)

    let code = document.getElementById("code").value
    let title = document.getElementById("title").value
    let title_short = document.getElementById("title_short").value
    let mdb = document.getElementById("mdb").value
    let tl = document.getElementById("tl").value
    let country = document.getElementById("country").value
    let region = document.getElementById("region").value
    let zone = document.getElementById("timezone").value
    
    if(code == '' || title == ''){
        error()
    }
    await postBackend("ud/agency/add",{ code, title, title_short, mdb, tl,country, region,zone})
    return
    // if not real
    if(!insert.agencies.has_realtime){
        delete insert.agency_spec;
        delete insert.agency_real_feed;
    }
    else{
        let rt = insert.agency_spec.real_type;
        let dt = insert.agency_spec.display_type;
        //console.log(rt == '' || dt == '', rt == '', dt == '')
        if(rt == null || dt == null){
            //console.log("rt or dt")
            error()
            running_checks = false;
            return;
        }
    }
    // verify code is unique
    let isgoodCodeRes = await fetch(`https://data.oregonbr.com/be/codeexists/${insert.agencies.agency_code}`);
    noGoodCode = await isgoodCodeRes.json()
    if(noGoodCode){
        error_code();
        running_checks = false;
        return;
    }

    // add agency_id to each
    for(const [key, value] of Object.entries(insert)){
        insert[key].agency_id = insert.agencies.agency_id
    }
    
    await insertAgency(insert)

    running_checks = false;
    console.log("full send")
    //sent = true;
    isDatabaseUpdated()

    function error(){
        document.getElementById("error").classList.remove("none")
    }
    function error_code(){
        document.getElementById("error_exist").classList.remove("none")
    }
    function clearError(){
        document.getElementById("error").classList.add("none")
        document.getElementById("error_exist").classList.add("none")
    }
}

async function isDatabaseUpdated(){
    let isupdting = await fetch(`https://data.oregonbr.com/h/isTransitDataUpdating`)
    if(isupdting.status){
        document.getElementById("db_updating").classList.remove("none")
    }
    else{
        document.getElementById("db_updating").classList.add("none")
        document.getElementById("db_updated").classList.remove("none")
    }

    setInterval(async function () {
        let isupdting = await fetch(`https://data.oregonbr.com/h/isTransitDataUpdating`)
        isupdting = await isupdting.json()
        if(isupdting.status){
            document.getElementById("db_updating").classList.remove("none")
        }
        else{
            document.getElementById("db_updating").classList.add("none")
            document.getElementById("db_updated").classList.remove("none")
        }
    },1000)

}

const validCode = async(e)=>{
    let value = e.target.value;
    if(!value)return;
    clearCodeExists()
    let isExisting = await getBackend(`codeexists/${value}`)
    if(isExisting){
        setCodeExists()
    }
}