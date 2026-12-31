const url = `${window.location.origin}/be`

/**
 * Basic get api request
 * @param {String} link Link to fetch data from
 * @returns JSON
 */
async function fetchGet(link) {
    return new Promise ((res, rej)=>{
        fetch(link).then(responce => {
            if (!responce.ok) {console.log(`HTTP error! status: ${responce.status}`, link);}
			return responce.json();
        })
        .then(json => {
            res(json); // return result
        })
        .catch(e => {
            // reject result
            console.error(e)
            rej(e);
        })
    })
}

async function fetchGetBackend(route) {
    return await fetchGet(url + route)
}

async function fetchPost(link, params) {
    const postData = JSON.stringify(params);
    return new Promise ((res, rej)=>{
        fetch(link, {
            method: 'POST',
			headers: {'Content-Type': 'application/json'},
			body: postData
        })
        .then(responce => {
            if (!responce.ok) {console.log(`HTTP error! status: ${responce.status}`, link);}
			return responce.json();
        })
        .then(json => {
            res(json); // return result
        })
        .catch(e => {
            // reject result
            console.error(e)
            rej(e);
        })
    })
}

async function fetchPostBackend(route, params) {
    return await fetchPost(url + route, params)
}

/**
 * 
 * @param {string} item url of html code
 * @returns html code
 */
async function getHTML(item){
	return new Promise((res, rej)=>{
		fetch(item).then(rep =>{
			if(!rep.ok){
				rej(`File ${item} does not exist`)
			}
			res(rep.text())
		})

	})
}

async function setAdminHeader() {
    let headerHtml = await getHTML("/admin/common/header")
    document.querySelector("#header-location").innerHTML = headerHtml
}

async function websocketConnection(){
    const {key} = await fetchGetBackend("/wss/key");
    return new WebSocket(`wss://data.oregonbr.com/ws?key=${key}`);
}

function formatTimeMS(time){
    if(!time){return ''}

    if(time > 999){
        const seconds = Math.floor(time / 1000)
        const ms = Math.floor(time - (seconds * 1000))
        return `${seconds}s ${ms}ms`
    }
    else{
        return `${time.toFixed(3)} ms`
    }
}

function getTime (epoch_ms) {
    const date = new Date(epoch_ms * 1000);
    return date.toLocaleString()
}

async function updateFeed(e, original_value, columns, route){
    const main = e.target;
    console.log(e.target)
    const [column, updateId] = main.id.split('-');

    console.log(column, updateId, main.value, main.checked);

    if(forWarning.includes(column)) {
        if (!confirm(`Column ${column.toUpperCase()} is a delicate change!\nAre you sure?`)) {
            console.log("User exited")
            main.value = original_value;
            return;
        }
    }
    const updateTable = columns.indexOf(column);

    let updateValue = main.value
    switch (main.type) {
        case "checkbox":
            updateValue = main.checked
            break;
        default:
            console.log(updateValue)
            if(updateValue == '') updateValue = null;
            console.log(updateValue)
            break;
    }
    let response = await fetchPostBackend(`/ud${route}`, {updateTable, updateId, updateValue})
    console.log(response);

    if (response.status === "error") {
        alert("Nothing was updated!")
        main.value = original_value;
    }
    return;
}

function parseCSV(data) {
    const regex = /,(?=(?:(?:[^"]*"){2})*[^"]*$)/;

    let result = [];
    
	data = data.replaceAll("\r", "").replaceAll('\'', '').split("\n");

    for (const row of data) {
        if(row == '') continue;
        let line = row.split(regex);
        result.push(line);
    }

    return result;
}

function createButton (id, text, onclick_cb){
    let b = document.createElement("button")
    b.textContent = text
    b.id = id
    b.onclick = onclick_cb
    return b
}

function createDisplayTypeDropdown (values, id, onchange_cb) {
    let main = document.createElement("select");
    main.id = id;

    if (onchange_cb) main.onchange = onchange_cb;

    for ( const row of values ) {
        let option = document.createElement("option");
        option.value = row[0];
        option.textContent = row[1];

        main.append(option);
    }

    return main;
}

function createTextInput(value, id, placeholder, onchange_cb = null, ...classList) {
    let text_input = document.createElement("input");
    text_input.classList.add(...classList);

    if (id) text_input.id = id;
    if (onchange_cb) text_input.onchange = onchange_cb;
    text_input.value = value;
    text_input.type = "text";

    return text_input;
}

class TableController {
    constructor (id) {
        this.table = document.getElementById(id);
    }

    getTableHead() {return this.table.querySelector('thead')}
    getTableBody() {return this.table.querySelector('tbody')}

    /** cell creators */
    
    /**
     * Create a basic cell for a table
     * @param {string} text Text of the cell content
     * @param {string} id DOM id of the cell
     * @param  {string} classList list of classes to add to the cell
     * @returns the cell DOM
     */
    createCell(text, id = null, ...classList){
        let main = document.createElement("td")
        main.innerText = text;
        if(id) main.id = id;
        main.classList.add(...classList);
        return main
    }

    /**
     * Create a cell with content
     * @param {Document} content DOM of the element to add
     * @param {string} id cell DOM id
     * @param  {...any} classList list of classews to add to cell
     * @returns cell DOM 
     */
    createCellContent(content, id = null, ...classList){
        let main = document.createElement('td')
        if(id) main.id = id        
        main.classList.add(...classList);
        main.append(content);

        return main
    }

    createCellTextInput(value, id, onchange_cb = null, ...classList) {
        let main = document.createElement("td");
        main.classList.add(...classList);

        let text_input = document.createElement("input");
        if (id) text_input.id = id;
        if (onchange_cb) text_input.onchange = onchange_cb;
        text_input.value = value;
        text_input.type = "text";
        main.append(text_input);

        return main;
    }

    createCellTextArea(value, id, onchange_cb = null, ...classList){
        let main = document.createElement('td');
        main.classList.add(...classList);

        let area = document.createElement('textarea');
        if (id) area.id = id;
        if (onchange_cb) area.onchange = onchange_cb;
        area.value = value;
        area.rows = 2;
        area.cols = 30;

        main.append(area)

        return main
    }

    createCellCheckboxInput(value, id, onchange_cb = null, ...classList) {
        let main = document.createElement("td");
        main.classList.add(...classList);

        let input = document.createElement("input");
        if (id) input.id = id;
        if (onchange_cb) input.onchange = onchange_cb;
        // if true, then add checked
        if (value) input.checked = true;
        input.type = "checkbox";
        main.append(input);

        return main;
    }
}