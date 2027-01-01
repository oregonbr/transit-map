-- By Levi Interian Uc

BEGIN;

CREATE EXTENSION postgis;

CREATE TABLE agency (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code VARCHAR(10),
    title VARCHAR(100),
    title_short VARCHAR(20),
    country VARCHAR(2),
    region VARCHAR(3),
    timezone_id INTEGER,
    color VARCHAR(7),
    color_text VARCHAR(7),
    mdb VARCHAR(15),
    tl VARCHAR(100),
    comments TEXT        
);

CREATE UNIQUE INDEX agency_code ON agency(code);
CREATE INDEX country_region_idx ON agency(country, region);
CREATE INDEX agency_timezone ON agency(timezone_id);

CREATE TABLE timezone (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(63),
    weekday VARCHAR(15),
    day INTEGER
);

-- add fk
ALTER TABLE agency ADD CONSTRAINT fk_agency_timezone
FOREIGN KEY (timezone_id) REFERENCES timezone(id);
CREATE UNIQUE INDEX timezone_name_idx ON timezone(name);

CREATE TYPE vehicle_service_type AS ENUM ('bus', 'lrv', 'rail', 'streetcar', 'ferry');
CREATE TYPE vehicle_fuel AS ENUM ('diesel', 'diesel-electric', 'electric', 'coal', 'cng', 'trolley');
CREATE TYPE vehicle_service_status AS ENUM ('in-service', 'contingency', 'retired', 'new', 'on-order', 'storage', 'referb', 'out-of-service');

CREATE TABLE vehicle (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    agency_id BIGINT REFERENCES agency(id),
    label VARCHAR(32), -- aka vehicle id
    manufacturer VARCHAR(64),
    model VARCHAR(64),
    length INT,
    year INT,
    series VARCHAR(15),
    color_scheme VARCHAR(32),
    fuel vehicle_fuel,
    service_type vehicle_service_type,
    year_retired INT,
    service_status vehicle_service_status,
    notes TEXT
);

CREATE INDEX v_man_mod_idx ON vehicle (manufacturer, model);
CREATE UNIQUE INDEX v_name_idx ON vehicle (agency_id, vehicle_name);
CREATE INDEX v_series_idx ON vehicle (agency_id, series);


-- static entities
CREATE TABLE static_feed (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    url VARCHAR(255) NOT NULL,
    mdb VARCHAR(16),
    tl VARCHAR(64),
    update BOOLEAN, -- do auto update?
    last_updated BIGINT DEFAULT 0,
    comments TEXT
);

CREATE TABLE static_agency (
    static_feed_id BIGINT REFERENCES static_feed(id),
    id VARCHAR(255),
    name VARCHAR(255),
    timezone_id INTEGER REFERENCES timezone(id),
    url VARCHAR(255),

    PRIMARY KEY(static_feed_id, id)
);

CREATE TABLE service (
    static_feed_id BIGINT REFERENCES static_feed(id) ON DELETE CASCADE,
    id VARCHAR(255),
    last_updated BIGINT,
    PRIMARY KEY(static_feed_id, id)
);

CREATE TABLE calendar (
    static_feed_id BIGINT,
    service_id VARCHAR(255),
    monday BOOLEAN,
    tuesday BOOLEAN,
    wednesday BOOLEAN,
    thursday BOOLEAN,
    friday BOOLEAN,
    saturday BOOLEAN,
    sunday BOOLEAN,
    start_date INTEGER,
    end_date INTEGER,

    PRIMARY KEY(static_feed_id, service_id),
    CONSTRAINT calendar_service_fk 
        FOREIGN KEY (static_feed_id, service_id)
        REFERENCES service(static_feed_id, id)
        ON DELETE CASCADE
);

-- unsure if nessesary
-- CREATE INDEX m_idx ON calendar(monday);
-- CREATE INDEX tu_idx ON calendar(tuesday);
-- CREATE INDEX w_idx ON calendar(wednesday);
-- CREATE INDEX th_idx ON calendar(thursday);
-- CREATE INDEX f_idx ON calendar(friday);
-- CREATE INDEX sa_idx ON calendar(saturday);
-- CREATE INDEX su_idx ON calendar(sunday);

CREATE TABLE calendar_date (
    static_feed_id BIGINT,
    service_id VARCHAR(255),
    date int,
    exception_type smallint,
    PRIMARY KEY(static_feed_id, service_id, date),
    CONSTRAINT calendar_date_service_fk 
        FOREIGN KEY (static_feed_id, service_id)
        REFERENCES service (static_feed_id, id)
        ON DELETE CASCADE
);

CREATE INDEX date_exp_idx ON calendar_date(date, exception_type);
CREATE INDEX cal_dates_idx ON calendar_date(static_feed_id, service_id);

CREATE TABLE upcomming_service (
    static_feed_id BIGINT,
    days_from_today INTEGER,
    service_id VARCHAR(255),
    day INTEGER,

    CONSTRAINT upcomming_service_fk 
        FOREIGN KEY (static_feed_id, service_id)
        REFERENCES service (static_feed_id, id)
        ON DELETE CASCADE
);

CREATE UNIQUE INDEX upcomming_serv_ids_idx 
    ON upcomming_service (static_feed_id, days_from_today, service_id);

CREATE TABLE route (
    static_feed_id BIGINT REFERENCES static_feed(id),
    id VARCHAR(255),
    static_agency_id VARCHAR(255),
    short_name VARCHAR(255),
    long_name VARCHAR(255),
    type int,
    color varchar(7) DEFAULT '#000000',
    color_text VARCHAR(7) DEFAULT '#FFFFFF',

    PRIMARY KEY(static_feed_id, id),

    CONSTRAINT routes_static_agency_fk
        FOREIGN KEY (static_feed_id, static_agency_id)
        REFERENCES static_agency(static_feed_id, id)
);

CREATE TABLE route_mod (
    static_feed_id BIGINT,
    route_id VARCHAR(255),
    short_name VARCHAR(255) DEFAULT NULL,
    long_name VARCHAR(255) DEFAULT NULL,
    type int DEFAULT NULL,
    color varchar(7) DEFAULT NULL,
    color_text VARCHAR(7) DEFAULT NULL,
    
    PRIMARY KEY(static_feed_id, route_id),

    CONSTRAINT route_mod_fk
        FOREIGN KEY (static_feed_id, route_id)
        REFERENCES route(static_feed_id, id)
        ON DELETE CASCADE
);

CREATE TABLE route_direction (
    static_feed_id BIGINT,
    route_id VARCHAR(255),
    id INTEGER,
    name VARCHAR(255),

    PRIMARY KEY(static_feed_id, route_id, id),

    CONSTRAINT route_dir_fk
        FOREIGN KEY (static_feed_id, route_id)
        REFERENCES route(static_feed_id, id)
        ON DELETE CASCADE
);

CREATE TABLE shape (
    static_feed_id BIGINT REFERENCES static_feed(id) ON DELETE CASCADE,
    id VARCHAR(255),
    geom geometry(LineString, 4326),
    static_agency_id VARCHAR(255),

    PRIMARY KEY(static_feed_id, id),

    CONSTRAINT shapes_static_agency_fk
        FOREIGN KEY (static_feed_id, static_agency_id)
        REFERENCES static_agency(static_feed_id, id)
);

CREATE INDEX shape_geography_idx ON shape USING GIST ((geom::geography));

CREATE TABLE stop (
    static_feed_id BIGINT REFERENCES static_feed(id) ON DELETE CASCADE,
    id VARCHAR(255),
    geom geometry(Point, 4326),
    name VARCHAR(255),
    code VARCHAR(255),
    parent VARCHAR(255) DEFAULT NULL,
    timezone VARCHAR(63),

    PRIMARY KEY(static_feed_id, id)
);

CREATE INDEX stop_geom_idx ON stop USING GIST ((geom::geography));

CREATE TABLE trip (
    static_feed_id BIGINT REFERENCES static_feed(id),
    id VARCHAR(255),
    route_id VARCHAR(255),
    headsign VARCHAR(255),
    start_time INTEGER,
    end_time INTEGER,
    service_id VARCHAR(255),
    shape_id VARCHAR(255),
    block_id VARCHAR(255),
    last_updated BIGINT,

    PRIMARY KEY(static_feed_id, id),
    CONSTRAINT trip_ssi_fk
        FOREIGN KEY (static_feed_id, service_id)
        REFERENCES service(static_feed_id, id) ON DELETE CASCADE,

    CONSTRAINT trip_static_fk
        FOREIGN KEY (static_feed_id, route_id)
        REFERENCES route(static_feed_id, id),

    CONSTRAINT trip_shape_fk
        FOREIGN KEY (static_feed_id, shape_id)
        REFERENCES shape(static_feed_id, id)
);

CREATE INDEX trip_idx ON trip(static_feed_id, service_id, route_id);
CREATE INDEX trip_idx2 ON trip(static_feed_id, route_id);
CREATE INDEX trip_block_search ON trip(static_feed_id, block_id, service_id);

CREATE TABLE trip_stop (
    static_feed_id BIGINT,
    trip_id VARCHAR(255),
    sequence INTEGER,
    stop_id VARCHAR(255),
    arrival_time INTEGER,
    departure_time INTEGER,
    stop_headsign VARCHAR(255),

    PRIMARY KEY(static_feed_id, trip_id, sequence),
    CONSTRAINT trip_stop_trips_fk
        FOREIGN KEY (static_feed_id, trip_id)
        REFERENCES trip(static_feed_id, id) ON DELETE CASCADE,

    CONSTRAINT trip_stop_id_fk
        FOREIGN KEY (static_feed_id, stop_id)
        REFERENCES stop(static_feed_id, id)
);

CREATE INDEX trip_stops_fk ON trip_stop(static_feed_id, stop_id, departure_time);

-- real feed stuff

CREATE TABLE real_feed (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    vehicles VARCHAR(255),
    trips VARCHAR(255),
    alerts VARCHAR(255), 
    other VARCHAR(255) DEFAULT NULL,
    parent_static_id BIGINT DEFAULT NULL,
    parent_static_agency_id VARCHAR(255) DEFAULT NULL,
    update BOOLEAN DEFAULT FALSE,
    display BOOLEAN DEFAULT FALSE,
    format VARCHAR(15),
    display_type VARCHAR(15),
    vehicle_id_setup VARCHAR(15),
    comments TEXT

    CONSTRAINT real_static_fk
        FOREIGN KEY (parent_static_id, parent_static_agency_id)
        REFERENCES static_agency(static_feed_id, id)
);

CREATE TABLE real_feed_auth (
    real_feed_id BIGINT PRIMARY KEY REFERENCES real_feed(id),
    token VARCHAR(255),
    auth_link VARCHAR(255),
    valid_auth_link VARCHAR(255),
    expires BIGINT
);

CREATE TABLE vehicle_position (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    real_feed_id BIGINT NOT NULL REFERENCES real_feed(id),
    vehicle_id VARCHAR(64) NOT NULL,
    trip_id VARCHAR(255),
    route_id VARCHAR(255),
    start_date INTEGER,
    speed real,
    bearing real,
    geom geometry(Point, 4326),
    site_vehicle_id BIGINT REFERENCES vehicle(id),
    last_updated BIGINT
);

CREATE UNIQUE INDEX vp_idx ON vehicle_position(real_feed_id, vehicle_id);
CREATE INDEX vehicle_position_geom_idx ON vehicle_position USING GIST (geom);

CREATE TABLE alert (
    real_feed_id BIGINT REFERENCES real_feed(id),
    id VARCHAR(255),
    header text,
    description text,
    severity_level INTEGER,
    url TEXT,
    cause INTEGER,
    effect INTEGER,
    active_start BIGINT,
    active_end BIGINT,
    timestamp BIGINT,
    PRIMARY KEY(real_feed_id, id)
);
CREATE TABLE alert_informed (
    real_feed_id BIGINT,
    alert_id VARCHAR(255),
    route_id VARCHAR(255),
    stop_id VARCHAR(255),
    timestamp BIGINT,

    CONSTRAINT alert_informed_fk
        FOREIGN KEY (real_feed_id, alert_id)
        REFERENCES alert(real_feed_id, id)
        ON DELETE CASCADE
);

CREATE UNIQUE INDEX alert_informed_fk 
    ON alert_informed(real_feed_id, alert_id, route_id, stop_id);

CREATE INDEX informed_stop ON alert_informed(real_feed_id, stop_id);
CREATE INDEX informed_route ON alert_informed(real_feed_id, route_id);

CREATE TABLE trip_update (
    real_feed_id BIGINT REFERENCES real_feed(id),
    trip_id VARCHAR(255),
    trip_tag VARCHAR(64) NOT NULL,
    sequence INTEGER NOT NULL DEFAULT -1,
    stop_id  VARCHAR(255) DEFAULT '',
    new_arrival_time BIGINT,
    new_departure_time BIGINT,
    arrival_delay int DEFAULT NULL,
    departure_delay INT DEFAULT NULL,
    last_updated BIGINT NOT NULL,
    PRIMARY KEY(real_feed_id, trip_id, trip_tag, sequence, stop_id)
);

CREATE INDEX trip_up_idx ON trip_update(real_feed_id, trip_id, new_departure_time);
CREATE INDEX trip_up_idx2 ON trip_update(real_feed_id, trip_id, new_arrival_time);

-- relations

CREATE TABLE static_site_agency (
    static_feed_id BIGINT,
    static_agency_id VARCHAR(255),
    site_agency_id BIGINT,

    PRIMARY KEY (static_feed_id, static_agency_id),

    CONSTRAINT ssa_fk
        FOREIGN KEY (static_feed_id, static_agency_id)
        REFERENCES static_agency(static_feed_id, id),
    CONSTRAINT ssa_fk2
        FOREIGN KEY (site_agency_id)
        REFERENCES agency(id)
);

CREATE TABLE map_location (
    code varchar(15) PRIMARY KEY,
    lng DOUBLE PRECISION NOT NULL,
    lat DOUBLE PRECISION NOT NULL,
    zoom INTEGER NOT NULL, 
    name VARCHAR(63) NOT NULL,
    tag VARCHAR(15) NOT NULL
);

CREATE INDEX ml_idx ON map_location("tag");

COMMIT;