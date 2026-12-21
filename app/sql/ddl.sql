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
)


