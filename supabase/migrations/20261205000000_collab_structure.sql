-- Structured collab posts: every new collab says what kind it is, on which platform, the partner size,
-- the partner's gender and when. Additive only: old posts keep working with these columns empty.
alter table collab_posts
  add column if not exists collab_type text
    check (collab_type in ('ig_collab', 'shoutout_swap', 'shoot_together', 'guest', 'giveaway', 'trend', 'helper')),
  add column if not exists platform text
    check (platform in ('instagram', 'youtube', 'both')),
  add column if not exists partner_size text
    check (partner_size in ('0_1k', '1k_5k', '5k_10k', '10k_25k', '25k_50k', '50k_1l', '1l_5l', '5l_plus', 'similar', 'any')),
  add column if not exists timing text
    check (timing in ('this_week', 'this_month', 'flexible')),
  add column if not exists partner_gender text
    check (partner_gender in ('any', 'female', 'male'));

create index if not exists collab_posts_type_idx on collab_posts (collab_type, created_at desc) where status = 'open';
