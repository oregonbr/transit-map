BEGIN;

CREATE TABLE agency (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code VARCHAR(10),
    title VARCHAR(100),
    title_short VARCHAR(10),
    country VARCHAR(2),
    region VARCHAR(3),
    timezone_id INTEGER,
    color VARCHAR(7),
    color_text VARCHAR(7),
    mdb VARCHAR(15),
    tl VARCHAR(100),
    comments TEXT        
);

CREATE TABLE timezone (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(63),
    weekday VARCHAR(15),
    day INTEGER
);

-- add fk
ALTER TABLE agency ADD CONSTRAINT fk_agency_timezone
FOREIGN KEY (timezone_id) REFERENCES time;

CREATE TABLE vehicle_info (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    agency_id BIGINT REFERENCES agency(id),
    vehicle_id VARCHAR(32),
    manufacturer VARCHAR(64),
    model VARCHAR(64),
    length INT,
    year INT,
    series VARCHAR(15),
    color_scheme VARCHAR(15),
    fuel VARCHAR(2),
    service_type VARCHAR(3),
    year_retired INT,
    notes TEXT
);

CREATE INDEX vinfo_agency_idx ON vehicle_info (agency_id, vehicle_id);


-- static entities
CREATE TABLE static_feed (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    url VARCHAR(255) NOT NULL,
    mdb VARCHAR(16),
    tl VARCHAR(16),
    update BOOLEAN, -- do auto update?
    last_updated BIGINT DEFAULT 0,
    comments TEXT
);

CREATE TABLE static_agency (
    static_feed_id BIGINT PRIMARY KEY REFERENCES static_feed(id),
    id VARCHAR(255) PRIMARY KEY,
    name VARCHAR(255),
    timezone VARCHAR(63),
    url VARCHAR(255)
);

CREATE TABLE service (
    static_feed_id BIGINT PRIMARY KEY REFERENCES static_feed(id),
    id VARCHAR(255) PRIMARY KEY,
    last_updated BIGINT,
);

CREATE TABLE calendar (
    static_feed_id BIGINT PRIMARY KEY,
    service_id VARCHAR(255) PRIMARY KEY,
    monday BOOLEAN,
    tuesday BOOLEAN,
    wednesday BOOLEAN,
    thursday BOOLEAN,
    friday BOOLEAN,
    saturday BOOLEAN,
    sunday BOOLEAN,
    start_date INTEGER,
    end_date INTEGER,

    CONSTRAINT calendar_service_fk 
        FOREIGN KEY (static_feed_id, service_id)
        REFERENCES calendar (static_feed_id, service_id)
        ON DELETE CASCADE
);

CREATE TABLE calendar_date (
    static_feed_id BIGINT PRIMARY KEY,
    service_id VARCHAR(255) PRIMARY KEY,
    date int,
    exception_type tinyint,
    CONSTRAINT calendar_date_service_fk 
        FOREIGN KEY (static_feed_id, service_id)
        REFERENCES calendar (static_feed_id, service_id)
        ON DELETE CASCADE
);

CREATE TABLE upcomming_service_id (
    static_feed_id BIGINT,
    days_from_today INTEGER,
    service_id VARCHAR(255),
    day INTEGER,

    CONSTRAINT upcomming_service_fk 
        FOREIGN KEY (static_feed_id, service_id)
        REFERENCES calendar (static_feed_id, service_id)
        ON DELETE CASCADE
);

CREATE INDEX upcomming_serv_ids_idx 
    ON upcoming_service_id (static_feed_id, days_from_today, service_id);

CREATE TABLE route (
    static_feed_id BIGINT PRIMARY KEY REFERENCES static_feed(id),
    id VARCHAR(255) PRIMARY KEY,
    static_agency_id VARCHAR(255),
    short_name VARCHAR(255),
    long_name VARCHAR(255),
    type int,
    color varchar(7) DEFAULT '#000000',
    color_text VARCHAR(7) DEFAULT '#FFFFFF'

    CONSTRAINT routes_static_agency_fk
        FOREIGN KEY (static_feed_id, static_agency_id)
        REFERENCES static_agency(static_feed_id, id)
);

CREATE TABLE route_mod (
    static_feed_id BIGINT PRIMARY KEY,
    route_id VARCHAR(255) PRIMARY KEY,
    short_name VARCHAR(255) DEFAULT NULL,
    long_name VARCHAR(255) DEFAULT NULL,
    type int DEFAULT NULL,
    color varchar(7) DEFAULT NULL,
    color_text VARCHAR(7) DEFAULT NULL

    CONSTRAINT route_mod_fk
        FOREIGN KEY (static_feed_id, route_id)
        REFERENCES route(static_feed_id, id)
);

CREATE TABLE route_direction (
    static_feed_id BIGINT PRIMARY KEY,
    route_id VARCHAR(255) PRIMARY KEY,
    id INTEGER PRIMARY KEY,
    name VARCHAR(255),

    CONSTRAINT route_dir_fk
        FOREIGN KEY (static_feed_id, route_id)
        REFERENCES route(static_feed_id, id)
);

CREATE TABLE shapes (
    static_feed_id BIGINT PRIMARY KEY REFERENCES static_feed(id),
    id VARCHAR(255) PRIMARY KEY,
    geom geometry(LineString, 4326),
    static_agency_id VARCHAR(255),

    CONSTRAINT shapes_static_agency_fk
        FOREIGN KEY (static_feed_id, static_agency_id)
        REFERENCES static_agency(static_feed_id, id)
);

CREATE TABLE stop (
    static_feed_id BIGINT PRIMARY KEY REFERENCES static_feed(id),
    id VARCHAR(255) PRIMARY KEY,
    geom geometry(Point, 4326),
    name VARCHAR(255)
    code VARCHAR(255),
    parent VARCHAR(255) DEFAULT NULL,
    timezone VARCHAR(63)
);

CREATE TABLE trip (
    static_feed_id BIGINT PRIMARY KEY REFERENCES static_feed(id),
    id VARCHAR(255) PRIMARY KEY,
    route_id VARCHAR(255),
    headsign VARCHAR(255),
    start_time INTEGER,
    end_time INTEGER,
    service_id VARCHAR(255),
    shape_id VARCHAR(255),
    block_id VARCHAR(255),
    last_updated BIGINT,

    CONSTRAINT trip_ssi_fk
        FOREIGN KEY (static_feed_id, service_id)
        REFERENCES service(static_feed_id, id),

    CONSTRAINT trip_static_fk
        FOREIGN KEY (static_feed_id, route_id)
        REFERENCES route(static_feed_id, id),

    CONSTRAINT trip_shape_fk
        FOREIGN KEY (static_feed_id, shape_id)
        REFERENCES route(static_feed_id, shape_id)
);

CREATE INDEX trip_idx ON trip(static_feed_id, service_id, route_id);
CREATE INDEX trip_idx2 ON trip(static_feed_id, route_id);
CREATE INDEX trip_idx3 ON trip(static_feed_id, block_id);
CREATE INDEX trip_idx4 ON trip(static_feed_id, service_id, block_id);

CREATE TABLE trip_stop (
    static_feed_id BIGINT PRIMARY KEY REFERENCES static_feed(id),
    trip_id VARCHAR(255) PRIMARY KEY,
    sequence INTEGER PRIMARY KEY,
    stop_id VARCHAR(255),
    arrival_time time,
    departure_time time,
    stop_headsign VARCHAR(255),

    CONSTRAINT trip_stop_trips_fk
        FOREIGN KEY (static_feed_id, trip_id)
        REFERENCES trip(static_feed_id, id),

    CONSTRAINT trip_stop_id_fk
        FOREIGN KEY (static_feed_id, stop_id)
        REFERENCES stop(static_feed_id, id)
);

-- real feed stuff

CREATE TABLE real_feed (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    vehicles VARCHAR(255),
    trips VARCHAR(255),
    alerts VARCHAR(255), 
    other VARCHAR(255) DEFAULT NULL,
    parent_static_id INTEGER,
    parent_static_agency_id VARCHAR(255),
    update BOOLEAN DEFAULT FALSE,
    display BOOLEAN DEFAULT FALSE,
    format VARCHAR(15)
    display_type VARCHAR(15),
    vehicle_id_setup VARCHAR(15),

    CONSTRAINT real_static_fk
        FOREIGN KEY (static_feed_id, parent_static_agency_id)
        REFERENCES static_agency(static_feed_id, id)
);
