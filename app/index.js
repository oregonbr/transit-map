const express = require('express');
const session = require("express-session");
const app = express();
const cors = require("cors"); //this is a library to config easily cors


app.listen(3000, () => console.log("listening on port 3000"))