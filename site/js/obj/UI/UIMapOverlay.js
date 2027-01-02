// TODO document

export default class UIMapOverlay {
    constructor(id, hasExit = false) {
        // get item in question
        this.mainPopout = document.getElementById(id);

        // create it's internals
        let content_continer = document.createElement("div");
        content_continer.classList.add("mapUIPopoutContainer")
        let exit = '';
        if(hasExit) {
            exit = document.createElement("div");
            exit.classList.add("mapUIcloseButton");
            exit.addEventListener("click", (e) => {
                console.log(e.target)
                this.close();
            })
            exit.textContent = "X"
        }
        // assign content box, then add popout
        this.contentBox = content_continer;
        this.mainPopout.append(content_continer, exit) 

        this.uiContent = null; /// refrence main UI content 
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
    setContent(content, size = null, display = false){
        //if we have content
        if(this.uiContent) {
            this.contentBox.innerHTML = "";
        }
        // set box size
        if(size) this.setSize(size)
        // add the content pointer and add its content
        this.uiContent = content;
        this.setHTML(this.uiContent.getContent());

        // if show, add/remove classes
        if(display) this.displayPopout();
    }

    setHTML(html) {
        //if we have content
        this.contentBox.innerHTML = "";
        this.contentBox.append(html);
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
    onDisplay(){ (!this.mainPopout.classList.contains("hide"));}
    // more like get content id
    getId(){return (this.uiContent)? this.uiContent.getId() : null;}
}