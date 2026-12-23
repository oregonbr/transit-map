export default class StopAlertsLayer {
	constructor(){
		this.popups = new MarkerGroup()
	}

	addStopAlerts(){
		let content = clickedVehicle.getTripContent();

		for(let s of content){
			if(!s.alerts) continue;
			let popup = new maplibregl.Popup({
				anchor:"bottom",
				closeButton: false,
				closeOnClick: false,
				maxWidth: "300px",
				offset: [0,-40]
			});
			popup.setDOMContent(this.createContent(s))
				.setLngLat([s.lng, s.lat])

			//popup.addTo(map)
			this.popups.addMarker(popup)
		}
	}

	/**
	 * Show popups
	 */
	show(){this.popups.showMarkers()}
	remove(){this.popups.removeMarkers()}
	clear(){this.popups.clearGroup()}

	createContent(stop){
		let alert = stop.alerts[0]
		let content = document.createElement('div');
		let header;
		let desc;

		if(alert.alert_header != '' || alert.alert_header != null){
			header = document.createElement("h3")
			header.textContent = alert.alert_header;
		}
		if(alert.alert_desc != "" || alert.alert_desc != null){
			desc = document.createElement("p")
			desc.textContent = alert.alert_desc;
		}

		content.append(header, desc)
		//console.log(content)
		return content;
	}
}