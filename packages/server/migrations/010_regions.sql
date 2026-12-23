-- Work from the boards of the regions: it is done, and can be done again after a while.

alter table character_tales drop constraint character_tales_status_check;
alter table character_tales add constraint character_tales_status_check check (status in ('active', 'done', 'resting'));
alter table character_tales drop constraint character_tales_shape;
alter table character_tales
  -- When it is posted again. Only for what is resting.
  add column again_at timestamptz,
  add constraint character_tales_shape check ((status = 'active') = (parts is not null) and (status = 'resting') = (again_at is not null));
