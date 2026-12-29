-- What stands where a level stood goes by tenths over here: a tenth of a strength is one of power (docs/FRONTLINE.md, "Power, and what it takes to have
-- some"). It follows from what somebody wears; it is kept for the lists of people who are not here, and for the start screen.
alter table characters alter column level type real;
alter table feedback alter column level type real;
