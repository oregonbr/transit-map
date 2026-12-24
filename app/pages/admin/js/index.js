

// initializaion
async function ini(){
    await setAdminHeader();
}

function setParseTimes(name, time_ms, date){
    document.getElementById(`${name}_parse_time`).textContent = formatTimeMS(time_ms)
    document.getElementById(`${name}_parse_date`).textContent = date
}

ini()