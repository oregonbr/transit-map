/**
 * Base for all content popups
 */

// TODO document and clean
export default class UIContent {
    static checkmark = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -960 960 960"><path d="M400-304 240-464l56-56 104 104 264-264 56 56-320 320Z"/></svg>'

    constructor(id, title = null) {
        this.id = id

        // get the main
        this.main = this.createBaseTemplate();

        // set the title
        this.content_title = this.main.querySelector(".mapUIContentTitle");
        if(title) this.content_title.innerHTML = title; 

        // set the content body
        this.content_body = this.main.querySelector(".mapUIContentBody");
        this.content_body.append(this.createContentBody());
    }

    createBaseTemplate() {
        let main = document.createElement("div");
        main.classList.add("mapUIContentContainer");
        main.id = this.id

        let title_element = document.createElement("a");
        title_element.classList.add("mapUIContentTitle","lato-bold");

        let content_container = document.createElement("div");
        content_container.classList.add("mapUIContentBody")

        main.append(title_element, content_container);
        return main;
    }

    /**
     * Create a default view of what is to display
     * @returns DOM element of body
     */
    createContentBody(){
        let body = document.createElement("div")
        return body
    }

    // name title, data we have with current, optons, selctked key
    createDropdown(name, data, options, selectedData, behavior = null){
        let main = document.createElement("div")
        main.classList.add("mapUIDropdown")

        let title = document.createElement("div")
        title.textContent = name

        let buttonContain = document.createElement("div")
        buttonContain.classList.add("buttonContain")
        
        // set to current option
        let button = document.createElement("div")
        button.textContent = options[data[selectedData]]
        button.classList.add("button")

        let dropContain = document.createElement("div");
        dropContain.classList.add("dropdown", "hide")
        
        // add all options
        for(const [key, value] of Object.entries(options)){
            let ele = document.createElement("div")
            ele.classList.add("element")
            ele.textContent = value
            ele.value = key

            // if it's what we was selected
            if(key == data[selectedData]){
                ele.classList.add("selected")
            }

            dropContain.append(ele)
        }

        buttonContain.append(button, dropContain)

        // button delegation!!!
        dropContain.addEventListener("click", (e) => {
            const element = event.target.closest("div")
            // if not the element
            if(!element.classList.contains("element")){
                return
            }

            //console.log(element.value, element)

            // reassign settings
            data[selectedData] = element.value;

            // highlight new
            // get parent
            let container = element.parentElement;
            console.log(container.children)

            // for each element remove selected
            for(let ele of container.children){
                ele.classList.remove("selected")

                // if element value is new selected, add it
                if(ele.value == data[selectedData]){
                    ele.classList.add("selected")
                }
            }
            button.textContent = options[data[selectedData]]

            // if there is something to do after, do it
            if(behavior){
                behavior()
            }
        })

        // add toggle for display
        button.addEventListener("click", (e)=>{
            (dropContain.style.display == "flex") ? dropContain.style.display = "none" : dropContain.style.display = "flex"
        })

        main.append(title, buttonContain)

        return main;
    }

    createCheckmark(title, data, selected, behavior = null){
        let main = document.createElement("div")
        main.classList.add("mapUICheckmark")

        main.textContent = title;

        let check = document.createElement("div");
        check.classList.add("icon")

        // set check now
        check.innerHTML = data[selected] ? UIContent.checkmark : ""

        // add event listener
        check.addEventListener("click", (e) => {
            const element = e.target;
            data[selected] = !data[selected];

            check.innerHTML = data[selected] ? UIContent.checkmark : ""
            if(behavior){
                behavior()
            }
        })

        main.append(check)
        return main;
    }

    createLoadingScreen(){
        let main = document.createElement("div")
        main.classList.add("lato-regular", "mapUIloading")
        main.textContent = "loading"

        return main;
    }

    createTabContainer(){
        let tagContainer = document.createElement("div")
        tagContainer.classList.add("mapUItabContainer")
        return tagContainer;
    }
    createTabElement(name, id){
        let tab = document.createElement("div")
        tab.textContent = name;
        tab.id = id
        tab.classList.add("mapUItab")
        return tab
    }

    createTextBox(name, id, after_name,  start_value, width, callback){
        let main = document.createElement("div")
        main.classList.add("mapUIinputText")
        main.id = id;

        let title = document.createElement("div")
        title.textContent = name

        let input = document.createElement("input")
        input.type = "text";
        input.onchange = callback;
        input.style.width = width
        if (start_value) input.value = start_value;

        let after = ""
        if(after_name){
            after = document.createElement("div")
            after.textContent = after_name
        }

        main.append(title, input, after);
        return main
    }

    createTable(...headers) {
        let table = document.createElement("table");

        // create headers
        let header = document.createElement("thead");
        let htr = document.createElement("tr");

        for (const head of headers) {
            let cell = document.createElement("th");
            cell.textContent = head;
            htr.append(cell);
        }
        header.append(htr)
        // create row
        let body = document.createElement("tbody")

        table.append(header, body);
        return table;
    }

    /**
     * get content title and body
     */
    getContent(){return this.main;}
    /**
     * Set the viable conntent
     * @param {HTMLDocument} content 
     */
    setContent(content){ this.clearContent(); this.content_body.append(content);}
    clearContent() {
        for(const child of this.content_body.children) {
            child.remove();
        }
    }
    /**
     * Set the title of the body
     * @param {String} title header of body
     */
    setTitle(title) {this.content_title.innerHTML = title;}
    getId(){return this.id}
}