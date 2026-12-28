import MarkerGroup from './MarkerGroup.js';
import { getTimzoneMidnight, getEpochToFormat } from '../util.js';
import { agency_database, maplibregl} from "../globals.js";

/**
 * Class for stop information
 */
export default class StopInfoLayer {
	constructor(map){
        this.map = map
		this.popups = new MarkerGroup(map)
	}

	addStopInfo(real_feed_id, list){
		let timezone = agency_database.getTimezone(agency_database.getAgencyIdFromRealId(real_feed_id));
		let midnightSeconds = getTimzoneMidnight(timezone)
		console.log(timezone, midnightSeconds)
		for(let s of list){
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
		console.log(row, timezone, midnight)
		let content = document.createElement('div');
		const HAS_REAL = (row.new_arrival_time != null) || (row.new_departure_time != null)
		// create displayTime time
		let time = document.createElement('p')
		time.classList.add('lato-bold')
		if (HAS_REAL){
			time.classList.add('textRTTime')
			if(row.new_arrival_time != null){
				let timeSec = row.new_arrival_time;
				time.innerText = getEpochToFormat(timeSec, timezone)
			}
			else{
				let timeSec = row.new_departure_time_time
				time.innerText = getEpochToFormat(timeSec, timezone);
			}
			content.append(time);
		}
		else{
			if(row.arrival_time != null){
				let timeSec = (row.arrival_time + midnight);
				time.innerText = getEpochToFormat(timeSec, timezone);
				content.append(time);
			}
			else if(row.departure_time != null){
				let timeSec = (row.departure_time + midnight);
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