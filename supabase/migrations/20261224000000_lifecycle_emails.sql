-- SQL 42: welcome email, one profile reminder and the weekly Creator Industry email (24 Dec 2026).
-- Additive and safe: two new columns on existing tables. Deletes nothing, changes no existing rows,
-- sends nothing. Safe to run more than once.

-- A new on/off switch in My profile → Emails: "Peerpop updates" (the welcome email, one profile
-- reminder and the weekly Creator Industry email). On for everyone until they turn it off.
alter table email_settings add column if not exists updates boolean not null default true;

-- campaign_sends already logs every campaign email once per member (sent / failed, Resend id, click,
-- came back). These record when Resend saw it opened, its latest delivery news, and if the member
-- turned these emails off from that email's own link.
alter table campaign_sends add column if not exists opened_at timestamptz;
alter table campaign_sends add column if not exists unsubscribed_at timestamptz;
create index if not exists campaign_sends_campaign_sent on campaign_sends (campaign, sent_at);
create index if not exists campaign_sends_user_sent on campaign_sends (user_id, sent_at);
