async function wss() {
    const {key} = await fetchGetBackend("/wss/key");
    const ws = new WebSocket(`wss://data.oregonbr.com/ws?key=${key}`);

    ws.onopen = () => {
        console.log("ws connected")
        ws.send(JSON.stringify({
            action: "channelSubcribe",
            channels:["rt_parse"]
        }));
    };

    ws.onmessage = (event) => {
        const response = JSON.parse(event.data);
        const action = response.action
        const data = response.data
        console.log(data)
        
        if(action === "subs"){
        }
        else if(action === "newVehicleParseTime"){
            setParseTimes("vehicles", data.time_ms, data.date)
        }
        else if(action === "newTripsParseTime"){
            setParseTimes("trips", data.time_ms, data.date)
        }
        else if(action === "newAlertsParseTime"){
            setParseTimes("alerts", data.time_ms, data.date)
        }
        else if(action === "subscribed"){
            setParseTimes("alerts", data.alerts.time_ms, data.alerts.date)
            setParseTimes("trips", data.trips.time_ms, data.trips.date)
            setParseTimes("vehicles", data.vehicles.time_ms, data.vehicles.date)
        }
    };
}

// initializaion
async function ini(){
    await wss();
    await setAdminHeader();
}

function setParseTimes(name, time_ms, date){
    document.getElementById(`${name}_parse_time`).textContent = formatTimeMS(time_ms)
    document.getElementById(`${name}_parse_date`).textContent = date
}

ini()