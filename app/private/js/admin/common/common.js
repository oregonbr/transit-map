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


async function postBackend(route, postData = {})
{
    const params = JSON.stringify(postData);
	console.log(params, url + route)
	return new Promise((res, rej) => {
		fetch(url + route, {
			method: 'POST',
			headers: {'Content-Type': 'application/json'},
			body: params
		})
		.then(rep => {
			if (!rep.ok) {console.error(`getLink HTTP error! status: ${rep.status}`);}
			return rep.json();
		})
		.then(a => {
			res(a);
			})
		.catch(e => {
	    console.error('Error fetching shape\n'+ e);
  		});
	})
}

async function getBackend(route){
    let data = await fetch(url + route)
    return await data.json()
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