const url = `${window.location.origin}/be/`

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