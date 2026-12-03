-- Phase 2 of the back office: members on the server (REQ-AUTH-01…03, REQ-MEM-01), files that need a member login
-- checked by the server (REQ-FILE-02, NFR-SEC-03), download history (REQ-DL-03), the inbox (REQ-ADM-01) and a log
-- of the e-mails the site sends. Members are rows of users with role = 'member'.

-- what a member fills in when registering (REQ-AUTH-01; the extra fields are still to be confirmed by the client)
alter table users add column org text not null default '';
alter table users add column occupation text not null default '';
alter table users add column phone text not null default '';
alter table users add column province text not null default '';
alter table users add column wants_news integer not null default 0;   -- "รับข่าวสารทางอีเมล"
alter table users add column verified_at text;                       -- e-mail confirmed (members only)
create index users_role on users(role, status, created_at);

-- one-time links sent by e-mail: confirm the address (verify) or set a new password (reset).
-- Only a hash of the token is kept, like the session cookies.
create table user_tokens (
  token_hash text primary key,
  user_id integer not null references users(id) on delete cascade,
  kind text not null check (kind in ('verify', 'reset')),
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  expires_at text not null,
  used_at text
);
create index user_tokens_user on user_tokens(user_id, kind);

-- Every file visitors can download, and whether it needs a member login. One row per file (the same PDF can be
-- attached to several articles; the switch is for the file). Filled from attachments and newsletter PDFs on start.
create table files (
  url text primary key,                     -- uploads/... (as used in the pages)
  gated integer not null default 1 check (gated in (0, 1)),
  updated_at text,
  updated_by integer references users(id) on delete set null
);

-- REQ-DL-03: one row per download. user_id is empty for a guest (open files) or after the member was deleted,
-- so totals in the reports stay right.
create table downloads (
  id integer primary key,
  at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  user_id integer references users(id) on delete set null,
  url text not null,
  item_id text,
  title text not null default '',
  ip text not null default ''
);
create index downloads_at on downloads(at);
create index downloads_user on downloads(user_id, at);
create index downloads_url on downloads(url);

-- REQ-ADM-01: messages from the contact form, and answers of the satisfaction survey
create table messages (
  id integer primary key,
  kind text not null check (kind in ('contact', 'survey')),
  at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  name text not null default '',
  email text not null default '',
  phone text not null default '',
  subject text not null default '',
  body text not null default '',
  data text not null default '{}',          -- survey scores etc.
  status text not null default 'new' check (status in ('new', 'read', 'done')),
  user_id integer references users(id) on delete set null,
  ip text not null default ''
);
create index messages_kind on messages(kind, status, at);

-- e-mails the site sent (or kept in server/data/outbox while no mail server is set)
create table emails (
  id integer primary key,
  at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  to_addr text not null,
  subject text not null,
  kind text not null default '',
  status text not null check (status in ('sent', 'saved', 'failed')),
  error text not null default ''
);
create index emails_at on emails(at);
