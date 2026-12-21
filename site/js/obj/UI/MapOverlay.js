// TODO document

export default class MapOverlay {
    constructor() {
        this.popout = this.createContainer();
        this.contentDisplay;
        this.content;
        this.title;
        this.onDisplay = false;
        this.content_id = null;
    }

    createContainer() {
        let main = document.createElement("div");
        main.classList.add("mapUIPopout");

        let title = document.createElement("div");
        title.classList.add("mapUIPopoutTitle")
        title.textContent = "";
        this.title = title;

        let container = document.createElement("div");
        container.classList.add("mapUIPopoutContainer");
        this.contentDisplay = container;

        let closeButton = document.createElement("div");
		closeButton.classList.add("mapUIcloseButton");
		closeButton.innerText = "X";
		closeButton.addEventListener("click", (e) => {
            this.close();
		});
        main.append(closeButton, title, container)

        return main;
    }

    /**
     * set size of the popup
     * @param {string} size size of the popup
     */
    setSize(size){
        this.popout.classList.remove("large", "small", "medium")
        this.popout.classList.add(size)
    }

    /**
     * Set the content for the screen
     * @param {UIContent} content the stuff to be displayed
     */
    setContent(content, text = null){
        if(this.content) {this.contentDisplay.children[0].remove();this.content.close();}
        this.content = content;
        if(text) this.setTitle(text);
        this.contentDisplay.append(this.content.get())
    }

    setTitle(text){console.log(this.title, text);this.title.textContent = text;}

    displayPopout(){
        let main = document.getElementById("mapContainer");
        main.append(this.popout)
        this.onDisplay = true;
    }
    close(){
        this.popout.remove();
        this.onDisplay = false;
    }
    isDisplay(){return this.onDisplay;}
    getId(){return (this.content)? this.content.id : null;}
}