/**
 * main for cron jobs
 */

const cron = require('node-cron');
const ma = require('./js/main.js');
const real = require('./js/real_gtfs_main.js');

cron.schedule('*/15 * * * * *', async() => {
    real.upsertVehicles();
});

cron.schedule('*/30 * * * * *', async() => {
    real.upsertTrips();
});
cron.schedule('0 * * * *', async() => {
    ma.updateUpcommingSIDs();
});
cron.schedule("*/5 * * * *", async() => {
    real.upsertAlerts()
})