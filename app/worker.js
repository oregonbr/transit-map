// to contain trip worker

const dp = require('./js/data_parse.js');
const { parentPort } = require("worker_threads");

parentPort.on("message",({jobId, feed, data, timestamp})=>{
    // send herer
    try {
        let result = dp.tripsWorkerParse(feed, data, timestamp)

        parentPort.postMessage({
            jobId,
            success: true,
            result
        });
    }
    catch(e){
        parentPort.postMessage({
            jobId,
            success: false,
            error: e
        });
    }
})