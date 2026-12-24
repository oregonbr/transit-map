/**
 * main for cron jobs
 */
const express = require('express');
const app = express();
const cors = require("cors");

const cron = require('node-cron');
const ma = require('./js/main.js');
const real = require('./js/real_gtfs_main.js');

let rt_vehicle_parse_time;
let rt_trips_parse_time;
let rt_alerts_parse_time;

let rt_vehicle_parse_date;
let rt_trips_parse_date;
let rt_alerts_parse_date;

cron.schedule('*/15 * * * * *', async() => {
    [rt_vehicle_parse_time, rt_vehicle_parse_date] = await real.upsertVehicles();
});

cron.schedule('*/30 * * * * *', async() => {
    [rt_trips_parse_time, rt_trips_parse_date] = await real.upsertTrips();
});
cron.schedule('0 * * * *', async() => {
    ma.updateUpcommingSIDs();
});
cron.schedule("*/5 * * * *", async() => {
    [rt_alerts_parse_time, rt_alerts_parse_date] = await real.upsertAlerts();
})

app.use(cors({ origin: true }));

app.get('/times', (req, res) => {
    let returns = {
        trips: {time_ms: rt_trips_parse_time, date: rt_trips_parse_date},
        vehicles: {time_ms: rt_vehicle_parse_time, date: rt_vehicle_parse_date},
        alerts: {time_ms: rt_alerts_parse_time, date: rt_alerts_parse_date}
    }

    res.status(200).json(returns);
})

app.listen(3010, () => console.log("cron listening on port 3010"))

