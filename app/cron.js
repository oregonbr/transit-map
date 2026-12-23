/**
 * main for cron jobs
 */

const cron = require('node-cron');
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