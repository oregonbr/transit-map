// TODO document

export default class UIMapOverlay {
    constructor() {
        this.mainPopout = document.getElementById("mainOverlay");
        this.contentBox = this.mainPopout.querySelector("#mainOverlayContainer");
        this.uiContent = null; /// refrence main UI content 
        this.ini();
    }

    /**
     * Initialize
     */
    ini() {
        let exitButton = this.mainPopout.querySelector(".mapUIcloseButton");
        exitButton.addEventListener("click", (e) => {
            console.log(e.target)
            this.close();
		});
    }
    /**
     * set size of the popup
     * @param {string} size size of the popup
     */
    setSize(size){
        this.mainPopout.classList.remove("large", "small", "medium")
        this.mainPopout.classList.add(size)
    }

    /**
     * Set the content for the screen
     * @param {UIContent} content the stuff to be displayed
     */
    setContent(content, size, display = false){
        //if we have content
        if(this.uiContent) {
            this.contentBox.innerHTML = "";
        }
        // set box size
        this.setSize(size)
        // add the content pointer and add its content
        this.uiContent = content;
        this.contentBox.append(this.uiContent.createContent());

        // if show, add/remove classes
        if(display) this.displayPopout();
    }

    displayPopout(){
        this.mainPopout.classList.remove("hide");
    }
    /**
     * Close the popout
     */
    close(){this.clear();this.mainPopout.classList.add("hide");}
    /**
     * Clear all needed internal state
     */
    clear(){this.uiContent = null,this.contentBox.innerHTML = ''}
    isDisplay(){ (!this.mainPopout.classList.contains("hide"));}
    // more like get content id
    getId(){return (this.uiContent)? this.uiContent.getId() : null;}
}