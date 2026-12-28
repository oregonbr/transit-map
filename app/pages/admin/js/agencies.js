
const table = new TableController('agencies-list')
const columns = ['timezone_id']
const forWarning = [];

async function ini(){
    await setAdminHeader();

    let agencies = await fetchGetBackend("/agencies");
    let timezones = await fetchGetBackend("/timezones");

    let o = []
    o.push(['', ''])
    for (const row of timezones){
        o.push([row.id, row.name]);
    }

    populateAgencies(agencies, o);
}

ini()


function populateAgencies(agencies, o) {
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

        // timezone
        let tz = createDisplayTypeDropdown(o, `timezone_id-${row.id}`, (e) => updateFeed(e, row.timezone_id, columns, "/agency"));
        tz.value = row.timezone_id;
        let timezone = table.createCellContent(tz);

        main.append(id, title, icon_ele, code_ele,v_cnt_ele, timezone);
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
