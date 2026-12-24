const url = `${window.location.origin}/be/`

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
    let headerHtml = await getHTML("./admin/common/header")
    document.querySelector("#header-location").innerHTML = headerHtml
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