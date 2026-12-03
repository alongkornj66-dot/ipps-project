-- 001: content imported from the old site, the files of each item, administrators and their sessions.
-- Migrations only go forward and are never edited after they ran: a change is a new numbered file.

create table sections (
  slug text primary key,
  th text not null,
  en text not null default '',
  page text not null default '',
  sort integer not null default 0
);

create table categories (
  slug text primary key,
  section text not null references sections(slug),
  th text not null,
  en text not null default '',
  url text not null default '',
  sort integer not null default 0
);

-- One row per entry of the old items.json. Fields the pages use but nobody edits stay as JSON:
-- extra = the rest of the list entry (ar, page, pageOf, orig, …), detail = the rest of the full entry (oldKey, images, …).
create table items (
  id text primary key,
  section text not null,
  cat text not null references categories(slug),
  title text not null,
  author text not null default '',
  date text not null default '',            -- yyyy-mm-dd (Christian era), may be empty for old books
  excerpt text not null default '',
  thumb text not null default '',
  html text not null default '',
  status text not null default 'published' check (status in ('published', 'draft')),
  seq real not null default 0,              -- order of the list (old site order; new items go where their date belongs)
  g text,                                   -- the same article in two categories shares g; r = which copy is shown first
  r integer,
  extra text not null default '{}',
  detail text not null default '{}',
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  created_by integer,
  updated_by integer
);
create index items_cat_status on items(cat, status);
create index items_seq on items(seq);
create index items_date on items(date);

-- Every save keeps the version before it, so nothing an editor changes is lost
create table item_revisions (
  id integer primary key,
  item_id text not null,
  saved_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  saved_by integer,
  snapshot text not null                    -- the whole item (with its files) as JSON, as it was before the save
);
create index item_revisions_item on item_revisions(item_id, id);

-- REQ-FILE-01/02: files of an item; gated = members only (default on)
create table attachments (
  id integer primary key,
  item_id text not null references items(id) on delete cascade,
  sort integer not null default 0,
  name text not null,
  url text not null,
  type text not null default '',
  local integer not null default 1,
  pages integer,
  size integer,
  info integer not null default 0,          -- a leaflet about a book, not the whole book
  gated integer not null default 1
);
create index attachments_item on attachments(item_id, sort);

create table issues (
  id text primary key,                      -- e.g. 2563-12
  seq integer not null default 0,
  data text not null                        -- the issue as in the old issues.json
);

create table links (
  id integer primary key,
  sort integer not null default 0,
  title text not null,
  url text not null,
  host text not null default ''
);

create table videos (
  id integer primary key,
  sort integer not null default 0,
  youtube_id text not null default '',
  title text not null,
  thumb text not null default '',
  file text not null default ''             -- our own MP4 (plays instead of YouTube)
);

create table pages (
  slug text primary key,                    -- about, about-en, contact-old
  title text not null default '',
  html text not null default '',
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_by integer
);

-- Administrators (admin = Super Admin, editor = content only). Members come in a later migration.
create table users (
  id integer primary key,
  email text not null unique collate nocase,
  pass_hash text not null,
  first_name text not null default '',
  last_name text not null default '',
  role text not null check (role in ('member', 'editor', 'admin')),
  status text not null default 'active' check (status in ('pending', 'active', 'suspended')),
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  last_login_at text
);

create table sessions (
  token_hash text primary key,              -- only a hash of the cookie value is stored
  user_id integer not null references users(id) on delete cascade,
  kind text not null check (kind in ('admin', 'member')),
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  expires_at text not null,
  ip text not null default '',
  ua text not null default ''
);
create index sessions_user on sessions(user_id);

create table uploads (
  id integer primary key,
  path text not null unique,
  original_name text not null default '',
  mime text not null default '',
  size integer not null default 0,
  kind text not null default '',            -- image, document, video
  uploaded_by integer,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

create table audit_log (
  id integer primary key,
  at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  user_id integer,
  action text not null,                     -- e.g. item.update, item.delete, admin.create
  target text not null default '',
  detail text not null default ''
);
create index audit_log_at on audit_log(at);
