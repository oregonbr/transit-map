export default function createMap(maplibregl){

    return new maplibregl.Map({
        container: 'map', // container id
        style: 'https://tiles.openfreemap.org/styles/positron', // style URL
        // style: {
        //     version: 8,
        //     sources: {
        //     "raster-tiles": {
        //         type: "raster",
        //         tiles: [
        //         "https://mt0.google.com/vt/lyrs=s&x={x}&y={y}&z={z}",
        //         "https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}",
        //         "https://mt2.google.com/vt/lyrs=s&x={x}&y={y}&z={z}",
        //         "https://mt3.google.com/vt/lyrs=s&x={x}&y={y}&z={z}",
        //         ],
        //         tileSize: 256,
        //     },
        //     },
        //     layers: [{ id: "raster-layer", type: "raster", source: "raster-tiles" }],
        // },
        center: [-99.3259763,39.755925], // starting position [lng, lat]
        zoom: 4, // starting zoom
        maplibreLogo: false,
        doubleClickZoom: false
    });
}