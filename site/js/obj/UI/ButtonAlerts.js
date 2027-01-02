import { alertsUI , uiOverlay, alertsDatabase} from "../../globals.js";
export default class AlertsButton {
    onAdd(map) {
        this._map = map;

        this._container = document.createElement('div');
        this._container.className = 'maplibregl-ctrl maplibregl-ctrl-group';

        const button = document.createElement('button');
        button.type = 'button';
        button.title = 'Agency Alerts';
        button.classList.add('mapUIbuttonIcon')
        button.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -960 960 960" ><path d="M171.08-709.23H417 171.08ZM240-440h-80 480-400Zm-59.23 340q-12.77 0-21.38-8.62-8.62-8.61-8.62-21.38v-78.92q-21.92-15.23-36.35-43.04Q100-279.77 100-307.69V-680q0-76.69 78.27-108.34Q256.54-820 445.23-820q-9.15 13.77-16.15 28.58-7 14.81-12.08 30.8-114.69 2-172.31 14.31-57.61 12.31-73.61 37.08h235.38q-1.84 15-1.84 30t2.23 30H160V-500h321.77q16.23 18.23 35.5 33.54 19.27 15.31 42.19 26.46H160v120q0 33 23.5 56.5T240-240h320q33 0 56.5-23.5T640-320v-94.54q15 2.23 30 2.23t30-1.84v106.46q0 27.92-14.42 55.73-14.43 27.81-36.35 43.04V-130q0 12.77-8.62 21.38Q632-100 619.23-100h-24.62q-12.76 0-21.38-8.62-8.61-8.61-8.61-21.38v-50H235.38v50q0 12.77-8.61 21.38-8.62 8.62-21.38 8.62h-24.62Zm491.54-400q-74.93 0-127.46-52.54-52.54-52.54-52.54-127.46 0-74.31 52.23-127.15Q596.77-860 672.31-860q74.92 0 127.46 52.54 52.54 52.54 52.54 127.46 0 74.92-52.73 127.46Q746.84-500 672.31-500Zm-17.7-147.69H690v-140h-35.39v140Zm17.7 76.92q8 0 13.42-5.62 5.42-5.61 5.81-13.23 0-8-5.62-13.8-5.61-5.81-13.61-5.81-8 0-13.62 5.61-5.61 5.62-5.61 13.62 0 8 5.61 13.61 5.62 5.62 13.62 5.62Zm-375.2 267.88q15.2-15.19 15.2-37.11t-15.2-37.11q-15.19-15.2-37.11-15.2t-37.11 15.2q-15.2 15.19-15.2 37.11t15.2 37.11q15.19 15.2 37.11 15.2t37.11-15.2Zm280 0q15.2-15.19 15.2-37.11t-15.2-37.11q-15.19-15.2-37.11-15.2t-37.11 15.2q-15.2 15.19-15.2 37.11t15.2 37.11q15.19 15.2 37.11 15.2t37.11-15.2Z"/></svg>`;

        button.addEventListener('click', () => {
            if(uiOverlay.getId() == alertsUI.getId()){
                uiOverlay.close()
            } else {
                uiOverlay.setContent(alertsUI, "medium", true)
                //alertsUI.updateContent();
            }
            if (uiOverlay.onDisplay()) alertsDatabase.update();
        });

        this._container.appendChild(button);

        return this._container;
    }

    onRemove() {
        this._container.remove();
    }
}