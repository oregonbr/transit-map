const express = require('express');
const session = require("express-session");
const app = express();
const cors = require("cors"); //this is a library to config easily cors
const path = require('node:path');
const cron = require('node-cron');

process.loadEnvFile();
const db = require("./db.js");
const com = require("./js/common.js");
const static = require('./js/static_gtfs_main.js');
const real = require('./js/real_gtfs_main.js');
const ma = require('./js/main.js');

app.use(express.json());
app.use(cors({ origin: true })); // enable origin cors

// ===============Site admin================
app.use(express.urlencoded({ extended: true }))
app.use(
	session({
		name: process.env.SESSION_NAME,
		secret: process.env.SESSION_SECRET,
		resave: false,
		saveUninitialized: false,
	})
);

const isAuthen = (req, res, next) => {
	if(!req.session.isAdmin){
		return res.redirect('/lol')
	} else {
		return next();
	}
}
app.use(express.static('public'));
app.use('/admin', isAuthen, express.static(__dirname + '/private/admin'))

app.get("/lol", (req, res) => {
	res.sendFile(__dirname + '/public/index.html')
});


app.get("/hi", (req, res) => {
	res.sendFile(__dirname + '/public/read.html')
});

app.get("/admin", isAuthen, (req, res) => {
	res.sendFile(__dirname + '/private/admin/index.html')
});

app.get("/admin/:page", isAuthen, (req, res) => {
	res.sendFile(path.join(__dirname, "private/admin", `${req.params.page}.html`))
});
app.get("/admin/static_feed/:page", isAuthen, (req, res) => {
	res.sendFile(path.join(__dirname, "private/admin/static", `${req.params.page}.html`))
});
app.get("/admin/real_feed/:page", isAuthen, (req, res) => {
	res.sendFile(path.join(__dirname, "private/admin/real", `${req.params.page}.html`))
});
app.get("/admin/agencies/:page", isAuthen, (req, res) => {
	res.sendFile(path.join(__dirname, "private/admin/agencies", `${req.params.page}.html`))
});
app.use("/private/css/admin", isAuthen, express.static(path.join(__dirname, "private/css/admin")));
app.use("/private/js/admin", isAuthen, express.static(path.join(__dirname, "private/js/admin")));

const ADMIN_USER = process.env.ADMIN_USER;
const ADMIN_PASS = process.env.ADMIN_PASS;

app.post('/ad-login', async (req, res) => {
  	const { username, password } = req.body;
  	if (username === ADMIN_USER && password === ADMIN_PASS) {
  	  	req.session.isAdmin = true; 
  		return res.redirect('/admin');
  	}
  	res.status(401).send('Invalid login');
});

const stopsRouter = require("./js/router_stops.js");
app.use("/stops", stopsRouter)
const beRouter = require("./js/router_backend.js")
app.use("/be", beRouter)

app.get("/test", async (req, res)=>{
	await static.upsertGTFSFeed(2)
	res.json({"sd": "ds"})
})


app.listen(3000, () => console.log("listening on port 3000"))