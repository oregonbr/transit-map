

// initializaion
async function ini(){
    let headerHtml = await getHTML("./common/header.html")
    document.querySelector("#header-location").innerHTML = headerHtml
}

function setParseTimes(name, time_ms, date){
    document.getElementById(`${name}_parse_time`).textContent = formatTimeMS(time_ms)
    document.getElementById(`${name}_parse_date`).textContent = date
}

function formatTimeMS(time){
    if(!time){return ''}

    if(time > 999){
        const seconds = Math.floor(time / 1000)
        const ms = Math.floor(time - (seconds * 1000))
        return `${seconds}s ${ms}ms`
    }
    else{
        return `${time.toFixed(3)} ms`
    }
}

ini()