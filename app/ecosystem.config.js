module.exports = {
    apps : [
        {
            script: 'index.js',
            name: "data.obr",
            watch: true,
            watch_delay: 1000,
            ignore_watch : ["node_modules", "gtfs", "public", "private", "router", "sql"]
        },
        {
            script: 'cron.js',
            name: "data-cron.obr",
            watch: false,
            watch_delay: 1000,
            ignore_watch : ["node_modules", "gtfs", "public", "private", "router", "sql" ]
        },
        {
            script: 'websocket.js',
            name: "data-ws.obr",
            watch: true,
            watch_delay: 1000,
            ignore_watch : ["node_modules", "gtfs", "public", "private", "router", "sql" ]
        }
    ]
};
