// TODO document
export default class LayerToggleController {
	constructor(map, minzoom, maxzoom, layer){
		this.map = map;
		this.minzoom = minzoom;
		this.maxzoom = maxzoom;
		this.layer = layer
		this.zoomStatus = this.getStatus();
		this.prevZoomStatus = this.getStatus();

		this.setZoomStatus();
	}

	getStatus(){return (this.map.getZoom() >= this.maxzoom);}

	getMinZoom(){return this.minzoom;}
	getMaxZoom(){return this.maxzoom;}

	getZoomStatus(){return this.zoomStatus;}
	setZoomStatus(){
		this.prevZoomStatus = this.zoomStatus;
		this.zoomStatus = this.getStatus();
	}

	updateLayer(){
		this.setZoomStatus()

		if(this.prevZoomStatus != this.zoomStatus){
			if(this.zoomStatus){this.layer.show()}
			else(this.layer.remove())
		}
	}

	forceUpdateLayer(){
		this.setZoomStatus()
		if(this.zoomStatus){this.layer.show()}
		else(this.layer.remove())
	}
}