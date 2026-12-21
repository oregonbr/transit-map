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
FOREIGN KEY (timezone_id) REFERENCES time