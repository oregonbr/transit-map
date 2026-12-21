
async function ini(){
    let headerHtml = await getHTML("../common/header.html")
    document.querySelector("#header-location").innerHTML = headerHtml
    console.log(headerHtml)

    let agencies = await getBackend("agencies")

    console.log(agencies)
    populateAgencies(agencies)
}

ini()


function populateAgencies(agencies){
    let body = document.getElementById("agencies-list").getElementsByTagName("tbody")[0];

    // iterate each
    for(let agency of agencies){
        let main = document.createElement("tr");
        main.id = `agency-${agency.agency_id}`

        let id = document.createElement('td');
        id.innerText = agency.agency_id;

        // create title interactive
        let title = document.createElement('td');
        let titleLink = document.createElement("a")
        titleLink.href = `/admin/agency/?id=${agency.agency_id}`
        titleLink.textContent = agency.title
        title.append(titleLink)

        // create Icon
        let icon_element = document.createElement('td');
        let icon = createAgencyIcon(agency)
        icon_element.append(icon)

        // create Code
        let code = document.createElement('td');
        code.innerText = agency.code;

        main.append(id, title,icon_element,code);
        body.append(main);
    }

    function createAgencyIcon(data){
        let main = document.createElement('div')
        main.classList.add("icon", "lato-bold")

        main.textContent = (data.title_short != '' && data.title_short)? data.title_short : data.title
        main.style.backgroundColor = data.color
        main.style.color = data.color_text

        return main;
    }
}
