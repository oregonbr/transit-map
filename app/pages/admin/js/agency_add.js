let sent = false;
let running_checks = false;

async function ini(){
    await setAdminHeader();


    // get timezone lists
    let timezones = await fetchGetBackend('/timezones');
    populateTimezones(timezones);
    console.log(timezones)
}

function display_sample_text(){
    // get text
    let title_text = document.getElementById("title").value;
    let title_short_text = document.getElementById("title_short").value;
    // get color
    let color = document.getElementById("color").value;
    let color_text = document.getElementById("color_text").value;

    let sample_title = document.getElementById('title_name')
    let sample_title_short = document.getElementById('short_title_name')

    sample_title.textContent = title_text;
    sample_title_short.textContent = title_short_text;

    sample_title.style.backgroundColor = color;
    sample_title.style.color = color_text;

    sample_title_short.style.backgroundColor = color;
    sample_title_short.style.color = color_text;

    // set the colors
    if(title_text == '') sample_title.classList.add('none');
    else sample_title.classList.remove('none');

    if(title_short_text == '') sample_title_short.classList.add('none');
    else sample_title_short.classList.remove('none');
}
function populateTimezones(d) {
    let main = document.getElementById("timezone_select");
    for (const row of d) {
        let option = document.createElement('option')
        option.value = row.id;
        option.textContent = row.name;
        main.append(option)
    }
}

async function sendUpdates() {
    // get code
    let code = document.getElementById("code").value;
    let title = document.getElementById('title').value;
    let title_short = document.getElementById('title_short').value;
    let mdb = document.getElementById('mdb').value;
    let tl = document.getElementById('tl').value;
    let color = document.getElementById('color').value;
    let color_text = document.getElementById('color_text').value;
    let country = document.getElementById('country').value;
    let region = document.getElementById('region').value;
    let timezone = document.getElementById('timezone_select').value;

    if (title_short == '') title_short = null;
    if (mdb == '') mdb = null;
    if (tl == '') tl = null;

    if(code == ''){alert("add a code!"); return;}

    let response = await fetchPostBackend("/ud/agency/add", {values: [code, title, title_short, country, region, timezone, color, color_text, mdb, tl]})
    if (response.status == "error") {
        alert('there was an issue');
    }
    window.location.reload();
}

ini();