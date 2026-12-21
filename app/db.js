const { Pool } = require('pg');

const poolp = new Pool({
	user: process.env.DB_USER,
	host: process.env.DB_HOST,
	database: process.env.DB_NAME,
	password: process.env.DB_PASSWORD,
	port: process.env.DB_PORT, 
	max: 200, // maximum number of connections in the pool
	idleTimeoutMillis: 2000, // close idle connections after 5 seconds
	connectionTimeoutMillis: 6000, // return an error after 3 seconds if connection could not be established
});

function pgPool() {
    return poolp;
}

module.exports = {
    pgPool
}