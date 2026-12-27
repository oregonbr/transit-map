
const table = new TableController('agencies-list')

async function ini(){
    await setAdminHeader();

    let agencies = await fetchGetBackend("/agencies")

    populateAgencies(agencies)
}

ini()


function populateAgencies(agencies){
    let body = table.getTableBody();

    for (const row of agencies) {
        let main = document.createElement("tr");
        main.id = `agency-${row.id}`;
        let id = table.createCell(row.id);
        let titleLink = document.createElement("a")
        titleLink.href = `/admin/agency/?id=${row.id}`
        titleLink.textContent = row.title
        let title = table.createCellContent(titleLink);
        let icon = createAgencyIcon(row);
        let icon_ele = table.createCellContent(icon);
        let code_ele = table.createCell(row.code)
        let v_cnt_ele = table.createCell(row.vehicle_count);

        main.append(id, title, icon_ele, code_ele,v_cnt_ele);
        body.append(main);
    }
    return;
}

function createAgencyIcon(data){
    let main = document.createElement('div')
    main.classList.add("icon", "lato-bold")

    main.textContent = (data.title_short != '' && data.title_short)? data.title_short : data.title
    main.style.backgroundColor = data.color
    main.style.color = data.color_text

    return main;
}
