const http = require("http");
const WebSocket = require("ws");
const ma = require('./js/static_gtfs_main.js');	//structures of data
const m = require('./js/main.js');	//structures of data

process.loadEnvFile();

const server = http.createServer();
const WS_KEY = process.env.WS_KEY;
const SERVER_KEY = process.env.SERVER_KEY;

function onSocketPreError(e) {
    console.error(e);
}
function onSocketPostError(e) {
    console.error(e);
}

function sendUnauthorized(ws){
    ws.send(JSON.stringify({
        success: false,
        error: "Unauthorized"
    }));
}

function sendData(ws, action, status, data = null){
    ws.send(JSON.stringify({
        success: true,
        action: "updatedStaticFeeds",
        data: result,
        status: result.status
    }));
}

function sendRawData(ws, body){
    ws.send(JSON.stringify(body));
}

async function sendSubcribed(ws){
    // if channel has data now
    let o = null
    if(ws.channels.has('rt_parse')){
        o = await fetch("http://127.0.0.1:3000/be/rt_parse_times")
        o = await o.json()
    }


    ws.send(JSON.stringify({
        success:true,
        action: "subscribed",
        data: o
    }))
}

const wss = new WebSocket.Server({ noServer: true});

server.on('upgrade', (req, socket, head) => {
    socket.on('error', onSocketPreError);
    
    const url = new URL(req.url, `http://${req.headers.host}`);
    const key = url.searchParams.get("key");

    let type = "public"

    // perform auth
    if (key === WS_KEY) {
        type = "admin"
    } else if (key) {
        socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
        socket.destroy();
        return;
    }

    wss.handleUpgrade(req, socket, head, (ws) => {
        socket.removeListener('error', onSocketPreError);
        ws.connectionType = type;
        wss.emit('connection', ws, req);
    });
});

wss.on('connection', (ws, req) => {

    ws.on('error', onSocketPostError);

    ws.on('message', async (msg) => {
        let request = JSON.parse(msg)

        ws.isAlive = true;

        ws.on("pong", () => {
            ws.isAlive = true;
        });

        ws.channels = new Set();

        if(request.action === "channelSubcribe"){
            for(const channel of request.channels){
                ws.channels.add(channel)
            }
            sendSubcribed(ws)
        }
        else if (request.action === "addStaticFeeds"){
                if(ws.connectionType != "admin") {sendUnauthorized(ws); return}
                let result = await ma.upsertGTFS(request.data)
                ws.send(JSON.stringify({
                    success: true,
                    action: "updatedStaticFeeds",
                    status: result.status
                }));
        }
        else if (request.action === "getTimezones"){
                if(ws.connectionType != "admin") {sendUnauthorized(ws); return}
                let result = await m.getTimezones()
                ws.send(JSON.stringify({
                    success: true,
                    action: "fetechTimeZones",
                    data: result,
                    status: "ok"
                }));
        }
        else if (request.action === "verifyCode"){
                if(ws.connectionType != "admin") {sendUnauthorized(ws); return}

                let result = await m.getCodeExists(request.data)
                ws.send(JSON.stringify({
                    success: true,
                    action: "resultCodeVerification",
                    data: result,
                    status: "ok"
                }));
        }
        else if (request.action === "addAgenies"){
                if(ws.connectionType != "admin") {sendUnauthorized(ws); return}

                await m.insertAgencies(request.data)
                let result = await ma.getAgencyFeedAttachment()
                ws.send(JSON.stringify({
                    success: true,
                    action: "newAgencyList_Attach",
                    data: result,
                    status: "ok"
                }));
        }
        else {
            ws.send(JSON.stringify({
                success: false,
                error: "function does not exist",
                requested: request.action
            }));
            return;
        }

    });

    ws.on('close', () => {
        console.log('Connection closed');
    });
});

// this is AI. learn from it bro
server.on("request", (req, res) => {
    if (req.method === "POST" && req.url === "/internal/event") {
        // Auth
        if (req.headers.authorization !== SERVER_KEY) {
            res.writeHead(401);
            res.end("Unauthorized");
            return;
        }

        let body = "";
        req.on("data", chunk => {
            body += chunk;
        });

        req.on("end", () => {
            try {
                const data = JSON.parse(body);
                if(data.channel === "rt_parse") broadcastRawAdmin(data.channel, data.content)

                res.writeHead(200, {
                    "Content-Type": "application/json"
                });

                res.end(JSON.stringify({
                    success: true
                }));

            } catch (err) {
                console.error("Internal event error:", err);

                res.writeHead(400);
                res.end("Invalid JSON");
            }
        });

        return;
    }

    // Don't interfere with WebSocket upgrades
    if (req.method !== "GET") {
        res.writeHead(404);
        res.end();
    }
});

// alive connections
const interval = setInterval(() => {
    wss.clients.forEach((ws) => {

        if (ws.isAlive === false) {
            return ws.terminate();
        }

        ws.isAlive = false;
        ws.ping();
    });
}, 5000);

function broadcast(channel, action, status, data = null){
    wss.clients.forEach(ws => {
        if (ws.readyState !== WebSocket.OPEN){return;}

        if(!ws.channels.has(channel)){return;}

        sendData(ws, action, status, data)
    })
}

function broadcastAdmin(channel, action, status, data = null){
    wss.clients.forEach(ws => {
        if (ws.readyState !== WebSocket.OPEN){return;}
        if(ws.type !== "admin"){return;}
        if(!ws.channels.has(channel)){return;}

        sendData(ws, action, status, data)
    })
}

function broadcastRawAdmin(channel, body){
    wss.clients.forEach(ws => {
        if (ws.readyState !== WebSocket.OPEN){return;}
        if(ws.connectionType !== "admin"){return;}
        if(!ws.channels.has(channel)){return;}

        sendRawData(ws, body)
    })
}

server.listen(3001, () => {
    console.log("WebSocket server listening on 3001");
});

process.on("SIGTERM", () => {
    clearInterval(interval);
    wss.close();
});