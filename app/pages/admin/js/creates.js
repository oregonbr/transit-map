
function createBoxWLabel(value = null, id= null,itemlabel, boxTitle,width = null, callback = null){
    let main = document.createElement("div")
    main.classList.add("flex-row")

    let label = document.createElement("a")
    label.textContent = itemlabel

    let box = document.createElement("input");
    box.type = 'text';
    box.title = boxTitle;
    box.name = boxTitle;
    box.placeholder = boxTitle;
    if(width)box.style.width = width;
    if(id) box.id = id
    if(callback){box.onchange = callback};
    if(value){ box.value = value}

    main.append(label, box)

    return main;
}

function createRowContainer(){
    let main = document.createElement("div")
    main.classList.add("flex-row")

    return main;
}

function createColorInput(id = null, title, color = null, callback = null){
    let main = document.createElement("input")
    main.type = "color";
    //main.title;
    main.name = title
    main.value = "#FFFFFF"
    if(color) main.value = color
    if(callback) main.onchange = callback

    return main
}

function createButton(id = null, name, classes, callback){
    let main = document.createElement("button")
    main.textContent = name
    main.onclick = callback
    if(classes) main.classList.add(...classes)
    return main
}

function createTextarea(id = null, title, row, col, placeholder, callback = null){
    let main = document.createElement("textarea")
    main.rows = row
    main.cols = col
    main.title = title
    main.name = title
    if(placeholder) main.placeholder = placeholder
    if(id) main.id = id;
    if(callback) main.callback;
    return main
}

function createCheckBox(id = null, label, title, isChecked, callback){
    let main = document.createElement("div")
    main.classList.add('flex-row')

    let labelText = document.createElement("a")
    labelText.textContent = label

    let input = document.createElement("input")
    input.type = "checkbox"
    input.checked = isChecked;
    input.title = title;
    input.name = title

    if(id){input.id = id}
    if(callback) input.callback
    main.append(labelText, input)
    return main;
}
function createSelector(id = null, title, items){
    let main = document.createElement("select")
    main.title = title
    main.name = title
    if(id) main.id=id

    for(const ele of items){
        main.append(ele)
    }
    return main
}

function createSelectorOptions(value, textContent, title = null){
    let o = document.createElement('option')                
    o.value = value
    o.textContent= textContent
    if(title) o.title = title
    return o
}