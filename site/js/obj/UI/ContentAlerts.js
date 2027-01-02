import UIContent from "./UIContent.js";
import { visableAgencies , alertsDatabase, agency_database} from "../../globals.js";

// TO DO REDO

export default class AlertsContent extends UIContent {
    constructor(id, title = null) {
        super(id, title);
        this.alerts_list_id = "mapUIAlertList"
        this.alerts_list;
        this.header_list;

        this.selected_agency;
    }
    
    createContentBody() {
        let display = document.createElement("div");
        display.classList.add("mapUIContent")
        display.id = this.id

        let header_list = document.createElement('div')
        header_list.classList.add("mapUIalertsAgencyTab", "no-scrollbar", 'hide')
        this.header_list = header_list;
        console.log("sdafd",this.header_list)

        let alerts_container = document.createElement('div')
        alerts_container.classList.add("mapUIalertsList")
        this.alerts_list = alerts_container;
        display.append(header_list, alerts_container)

        return display
    }

    updateContent() {
        //if(!this.alerts_list){this.initialize()}

        //let data = alertsDatabase.getAlerts()
        let visable = visableAgencies.getIsOnDisplay()

        if(visable){
            //console.log("show alerts", alertsDatabase.getVisableAlerts().length)
            if(alertsDatabase.getVisableAlerts().length){this.refresh()}
            else {this.createNoAlerts();}
        }
        else{
            console.log('show closer')
            this.createZoomToSee()
        }
        
    }

    refresh(){
        console.log("0",this.header_list)
        this.showHeader()
        let visable_agencies = alertsDatabase.getVisableAlerts();
        console.log(visable_agencies)

        let p = []
        for(let id of visable_agencies){
            let y = this.createAgencyIcon(id)
            // console.log(y)
            p.push(y)
        }

        if(this.header_list) {
            this.header_list.innerHTML = '';
            this.header_list.append(...p)
        }
        console.log("1",this.header_list, p)
        //remove not here
        // for(let r of agency_icons){
        //     let o = r.id.split("-");
        //     let id = o[1]
        //     r.remove()            
        //     // we don't have this one
        //     // if (linearSearch(visable_agencies, id) == -1){
        //     //     console.log("removed", id)
        //     //     document.getElementById("alerts_agency_icon-" + id).remove()
        //     // }
        // }
        
        // add missing
        

    }

    createNoAlerts(){
        this.hideHeader()

        let main = document.createElement("div")
        main.textContent = "There are no alerts at this moment"

        this.alerts_list.replaceChildren(main)
    }
    createZoomToSee(){
        this.hideHeader()

        let main = document.createElement("div")
        main.textContent = "Zoom Closer to see alerts"

        this.alerts_list.replaceChildren(main)
    }

    createUpdaingData(){
        let main = document.createElement("div")
        main.textContent = "Fetching data"

        let display = document.getElementById(this.id)
        display.innerHTML = ''
        display.append(main)
    }

    createAgencyIcon(agency_id){
        let agency_info = agency_database.getAgencyData(agency_id)
        //console.log(agency_info)

        let agency_icon = document.createElement("div");
        agency_icon.id = "alerts_agency_icon-" + agency_id;
        agency_icon.classList.add('mapUIalertsAgencyIcon')
        agency_icon.innerText = (agency_info.title_short) ? agency_info.title_short : agency_info.title;

        agency_icon.style.backgroundColor = agency_info.color
        agency_icon.style.color = "white"

        agency_icon.addEventListener('click', ()=>{
            this.selected_agency = agency_id
            this.setAlert(this.selected_agency)
            //alertsDatabase.fetchAgencyAlerts(agency_id, this.updateAlertsList);
        })
        return agency_icon;
    }

    async setAlert(id){
        if(!alertsDatabase.hasAlerts(id)){
            await alertsDatabase.fetchAgencyAlerts(id)
        }

        let value = alertsDatabase.getAgencyAlerts(id); 

        let agency_container = this.alerts_list
        agency_container.innerHTML = ''
        console.log(agency_container)

        let alerts = value.alerts
        let routes = value.routes
        // console.log(value)
        for(const [route_id, value_alerts] of Object.entries(alerts)){
            // let ele = document.createElement("div")
            // ele.classList.add("mapUIAlertSegment")
            //console.log(route_id, route_id != "null")
            if(route_id != "null"){
                let route_num = document.createElement("div")
                route_num.classList.add("mapUIRouteHeader")

                let numb = document.createElement("div")
                numb.classList.add('number_icon', "lato-bold")
                //console.log(routes[route_id].color)
                numb.textContent = routes[route_id].short_name
                numb.style.backgroundColor = "#"+routes[route_id].color
                numb.style.color = "#"+routes[route_id].color_text

                let rout = document.createElement("div")
                rout.classList.add('lato-regular', "text")
                rout.textContent = routes[route_id].long_name

                route_num.append(numb, rout)

                agency_container.append(route_num)
            }

            for (const route_alert of value_alerts){
                let desc = document.createElement('div')

                let t = ''
                if(route_alert.header) t += `<h4>${route_alert.header}</h4>`
                if(route_alert.description) t += `<p>${route_alert.description}</h4>`
                desc.innerHTML = t;
                agency_container.append(desc)
            }
            
        }
    }

    updateAlertsList(){
        //his = alertsUI;
        if(alertsDatabase.hasAlerts(alertsUI.selected_agency)){
            alertsUI.createUpdaingData();
            return;
        }

        let value = alertsDatabase.getAgencyAlerts(alertsUI.selected_agency); 

        let agency_container = document.getElementById(alertsUI.alerts_list_id)
        agency_container.innerHTML = ''

        let alerts = value.alerts
        let routes = value.routes
        // console.log(value)
        for(const [route_id, value_alerts] of Object.entries(alerts)){
            // let ele = document.createElement("div")
            // ele.classList.add("mapUIAlertSegment")
            //console.log(route_id, route_id != "null")
            if(route_id != "null"){
                let route_num = document.createElement("div")
                route_num.classList.add("mapUIRouteHeader")

                let numb = document.createElement("div")
                numb.classList.add('number_icon', "lato-bold")
                //console.log(routes[route_id].color)
                numb.textContent = routes[route_id].short_name
                numb.style.backgroundColor = "#"+routes[route_id].color
                numb.style.color = "#"+routes[route_id].color_text

                let rout = document.createElement("div")
                rout.classList.add('lato-regular', "text")
                rout.textContent = routes[route_id].long_name

                route_num.append(numb, rout)

                agency_container.append(route_num)
            }

            for (const route_alert of value_alerts){
                let desc = document.createElement('div')

                let t = ''
                if(route_alert.header) t += `<h4>${route_alert.header}</h4>`
                if(route_alert.description) t += `<p>${route_alert.description}</h4>`
                desc.innerHTML = t;
                agency_container.append(desc)
            }
            
        }
        
    }

    hideHeader(){
        if(this.header_list) this.header_list.style.display = 'none'
    }
    showHeader(){
        if(this.header_list) this.header_list.style.display = ''
    }
}