import MarkerGroup from './MarkerGroup.js';
import { getTimzoneMidnight, getEpochToFormat } from '../util.js';
import { agency_database, maplibregl} from "../globals.js";

/**
 * Class for stop information
 */
export default class StopInfoLayer {
	constructor(map){
        this.map = map
		this.popups = new MarkerGroup()
	}

	addStopInfo(real_feed_id, list){
		let timezone = agency_database.getTimezone(agency_database.getAgencyIdFromRealId(real_feed_id));
		let midnightSeconds = getTimzoneMidnight(timezone)
		//console.log(midnightSeconds)

		for(let s of list){
			let stop_id = s.stop_id
			//console.log(s)
			if(s.timezone){midnightSeconds = getTimzoneMidnight(s.timezone); timezone = s.timezone}

			let popup = new maplibregl.Popup({
				anchor:"left",
				closeButton: false,
				closeOnClick: false,
				maxWidth: "150px",
				offset: [20,0]
			});
			popup.setDOMContent(this.createContent(s, timezone, midnightSeconds))
				.setLngLat([s.lng, s.lat])
			this.popups.addMarker(popup)
			
		}
	}

	/**
	 * Show popups
	 */
	show(){this.popups.showMarkers()}
	remove(){this.popups.removeMarkers()}
	clear(){this.popups.clearGroup()}

	createContent(row, timezone, midnight){
		let content = document.createElement('div');
		const HAS_REAL = (row.new_arrival != null) || (row.new_departure != null)
		// create displayTime time
		let time = document.createElement('p')
		time.classList.add('lato-bold')
		if (HAS_REAL){
			time.classList.add('textRTTime')
			if(row.new_arrival != null){
				let timeSec = row.new_arrival;
				time.innerText = getEpochToFormat(timeSec, timezone)
			}
			else{
				let timeSec = row.new_departure
				time.innerText = getEpochToFormat(timeSec, timezone);
			}
			content.append(time);
		}
		else{
			if(row.arrival != null){
				let timeSec = (row.arrival + midnight);
				time.innerText = getEpochToFormat(timeSec, timezone);
				content.append(time);
			}
			else if(row.departure != null){
				let timeSec = (row.departure + midnight);
				time.innerText = getEpochToFormat(timeSec, timezone);
				content.append(time);
			}
		}
		
		// create stopId
		try{
			let stopInfo = document.createElement('p');
			stopInfo.classList.add("stopId")
			let text = row.name + "\n"
			text += "Stop ID: "+row.stop_id;
			text += "\nSeq:" + row.sequence
			stopInfo.innerText = text;
			content.append(stopInfo);
			return content
		}
		catch(e){
			console.error( e)
		}
	}
}