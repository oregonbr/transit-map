const { loadEnvFile } = require('node:process');
const pg = require('pg');
pg.types.setTypeParser(20, (val) => Number(val));

loadEnvFile();
const poolp = new pg.Pool({
	user: process.env.DB_USER,
	host: process.env.DB_HOST,
	database: process.env.DB_NAME,
	password: process.env.DB_PASSWORD,
	port: process.env.DB_PORT,
	max: 200, // maximum number of connections in the pool
	idleTimeoutMillis: 2000, // close idle connections after 5 seconds
	connectionTimeoutMillis: 6000, // return an error after 3 seconds if connection could not be established
});

/**
 * get the postgre pool
 * @returns Pool
 */
function pgPool() {
    return poolp;
}

/**
 * this function is for creating nodejs 'pg' library placeholders for inserting data
 */
function pgPlaceholder(row, columns, start_cnt = 1)
{
    // main container to hold rows
    const stringify = [];
    let c = start_cnt; // counter for incrementing

    // read each row
    for (let j = 0; j < row; j++) {
        // hold the content ($1) for each column
        let inner_layer = []

        // iterate each column
        for (let i = 0; i < columns; i++)
        {
            // add the placeholder to array
            inner_layer.push(`$${c++}`)
        }

        // join the array and add the parentheses to build a row
        let built = "(" + inner_layer.join(",") + ")";
        // add row to main container
        stringify.push(built)
    }

    // create the final result
    // join and add parentheses
    let result = stringify.join(',')
    return result;
}


module.exports = {
    pgPool,
	pgPlaceholder
}