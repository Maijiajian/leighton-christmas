-- ============================================================================
-- Leighton's Christmas Tree · Supabase 数据库完整建库脚本
-- ============================================================================
-- 使用方法：
--   1. 打开 Supabase 控制台 → SQL Editor → New query
--   2. 粘贴本文件全部内容并点击 Run（可重复执行，不会破坏已有数据）
--   3. 详细步骤见项目根目录 README.md
--
-- 安全说明：
--   * 所有表均启用 Row Level Security（RLS）。
--   * private_messages 表不开放任何匿名读策略，只有 profiles.role = 'admin'
--     的管理员（authenticated）可以读取、更新、删除；访客寄信后拿到随机
--     回信查询码（lookup_code），只能凭它调用 get_letter_reply() 读到
--     自己那一封的标题 / 正文 / 植树人回信，无法列出或读取其他信件。
--   * 匿名访客的所有写入都经过 SECURITY DEFINER RPC 函数校验，无法伪造隐藏字段。
--   * 前台只使用 Supabase anon key；service_role key 绝不能写进前端。
-- ============================================================================

create extension if not exists pgcrypto;

-- ============================================================================
-- 1. 数据表
-- ============================================================================

-- ---------- profiles：用户信息（管理员身份） ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Friend',
  role text not null default 'guest' check (role in ('admin', 'guest')),
  created_at timestamptz not null default now()
);

-- ---------- ornaments：圣诞挂饰 ----------
create table if not exists public.ornaments (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in (
    'star', 'bell', 'gingerbread', 'stocking', 'snowman', 'bear',
    'reindeer', 'gift', 'crystal', 'candy', 'photo', 'drawing'
  )),
  nickname text not null check (char_length(btrim(nickname)) between 1 and 24),
  blessing text not null check (char_length(btrim(blessing)) between 1 and 240),
  visibility text not null default 'public' check (visibility in ('public', 'private')),
  slot integer not null check (slot >= 0),
  photo_url text,
  drawing_url text,
  media_path text,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);

-- 兼容旧库：解除挂饰位置上限（slot 索引可以随着挂饰增多继续向上增长）
alter table public.ornaments drop constraint if exists ornaments_slot_check;
alter table public.ornaments add constraint ornaments_slot_check check (slot >= 0);

create unique index if not exists ornaments_slot_unique
  on public.ornaments (slot) where hidden = false;
create index if not exists ornaments_slot_idx on public.ornaments (slot);
create index if not exists ornaments_created_idx on public.ornaments (created_at desc);

-- ---------- messages：公开留言墙 ----------
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  nickname text not null check (char_length(btrim(nickname)) between 1 and 24),
  title text check (title is null or char_length(title) <= 80),
  content text not null check (char_length(btrim(content)) between 1 and 1200),
  ornament_id uuid references public.ornaments(id) on delete set null,
  photo_url text,
  source text not null default 'wall' check (source in ('wall', 'ornament', 'letter')),
  reply text check (reply is null or char_length(reply) <= 800),
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists messages_created_idx on public.messages (created_at desc);

-- ---------- private_messages：私人信箱（仅管理员可读） ----------
-- 植树人可以在后台给每封信写一封回信；访客凭寄信时拿到的「回信查询码」(
-- lookup_code) 通过 get_letter_reply() 只读取自己那一封的回信。
create table if not exists public.private_messages (
  id uuid primary key default gen_random_uuid(),
  nickname text not null check (char_length(btrim(nickname)) between 1 and 24),
  contact text check (contact is null or char_length(contact) <= 120),
  title text not null check (char_length(btrim(title)) between 1 and 80),
  content text not null check (char_length(btrim(content)) between 1 and 2000),
  image_path text,
  visibility text not null default 'private' check (visibility in ('private', 'anonymous')),
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- 兼容旧库：植树人回信内容 / 回信时间 / 回信查询码
alter table public.private_messages
  add column if not exists reply text check (reply is null or char_length(reply) <= 800);
alter table public.private_messages add column if not exists replied_at timestamptz;
alter table public.private_messages add column if not exists lookup_code text;

update public.private_messages
   set lookup_code = upper(substr(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 1, 12))
 where lookup_code is null or btrim(lookup_code) = '';

alter table public.private_messages
  alter column lookup_code set default upper(substr(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 1, 12));
alter table public.private_messages alter column lookup_code set not null;

create index if not exists private_messages_created_idx on public.private_messages (created_at desc);
create unique index if not exists private_messages_lookup_code_key on public.private_messages (lookup_code);

-- ---------- photos：上传照片（拍立得） ----------
create table if not exists public.photos (
  id uuid primary key default gen_random_uuid(),
  nickname text not null check (char_length(btrim(nickname)) between 1 and 24),
  caption text not null default '' check (char_length(caption) <= 240),
  image_url text not null,
  storage_path text not null,
  ornament_id uuid references public.ornaments(id) on delete cascade,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists photos_created_idx on public.photos (created_at desc);

-- ---------- drawings：手绘挂饰 ----------
create table if not exists public.drawings (
  id uuid primary key default gen_random_uuid(),
  nickname text not null check (char_length(btrim(nickname)) between 1 and 24),
  title text not null default '' check (char_length(title) <= 240),
  image_url text not null,
  storage_path text not null,
  ornament_id uuid references public.ornaments(id) on delete cascade,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists drawings_created_idx on public.drawings (created_at desc);

-- ---------- gifts：树底礼物盒 ----------
create table if not exists public.gifts (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 80),
  description text not null default '' check (char_length(description) <= 240),
  content_type text not null default 'text' check (content_type in ('text', 'letter', 'image', 'music', 'link')),
  content text not null default '',
  image_url text,
  link_url text,
  unlock_at timestamptz,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- ---------- likes：留言点赞 ----------
create table if not exists public.likes (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.messages(id) on delete cascade,
  visitor_id uuid not null,
  created_at timestamptz not null default now(),
  unique (message_id, visitor_id)
);

create index if not exists likes_message_idx on public.likes (message_id);

-- ---------- site_settings：网站设置 ----------
create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null,
  is_public boolean not null default true,
  updated_at timestamptz not null default now()
);

-- ---------- site_secrets：仅服务端 RPC 可访问的密钥表（如访问密码哈希） ----------
create table if not exists public.site_secrets (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

-- ---------- visits：访问统计 ----------
create table if not exists public.visits (
  id uuid primary key default gen_random_uuid(),
  visitor_id uuid not null,
  path text not null default '/',
  user_agent text,
  referrer text,
  created_at timestamptz not null default now()
);

create index if not exists visits_created_idx on public.visits (created_at desc);
create index if not exists visits_visitor_idx on public.visits (visitor_id);

-- ---------- api_rate_limits：公开接口限流（防刷接口 / 暴力猜密码） ----------
-- 不对 anon / authenticated 开放任何权限，只在 SECURITY DEFINER 函数内部读写。
create table if not exists public.api_rate_limits (
  action text not null,
  client_key text not null,
  window_start timestamptz not null default now(),
  hits integer not null default 0,
  primary key (action, client_key)
);

-- ============================================================================
-- 2. 辅助函数：管理员判断 / 新用户触发
-- ============================================================================

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(coalesce(new.email, 'friend'), '@', 1)),
    'guest'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- 接口限流：按来源 IP 在时间窗口内限制调用次数 ----------
-- 超过限制时抛出 rate_limited，前端会提示「操作有点频繁啦」。
create or replace function public.enforce_rate_limit(
  p_action text,
  p_limit integer,
  p_window_seconds integer
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_headers jsonb;
  v_ip text;
  v_window interval := make_interval(secs => greatest(coalesce(p_window_seconds, 60), 1));
  v_row public.api_rate_limits%rowtype;
begin
  begin
    v_headers := nullif(current_setting('request.headers', true), '')::jsonb;
  exception when others then
    v_headers := null;
  end;

  v_ip := btrim(split_part(coalesce(v_headers ->> 'x-forwarded-for', ''), ',', 1));
  if v_ip = '' then
    v_ip := btrim(coalesce(v_headers ->> 'cf-connecting-ip', ''));
  end if;
  if v_ip = '' then
    v_ip := 'unknown';
  end if;

  insert into public.api_rate_limits as r (action, client_key, window_start, hits)
  values (p_action, left(v_ip, 100), now(), 1)
  on conflict (action, client_key) do update
    set hits = case when r.window_start <= now() - v_window then 1 else r.hits + 1 end,
        window_start = case when r.window_start <= now() - v_window then now() else r.window_start end
  returning * into v_row;

  -- 偶尔顺手清理一天前的旧记录，避免表无限增长
  if random() < 0.01 then
    delete from public.api_rate_limits where window_start < now() - interval '1 day';
  end if;

  if v_row.hits > greatest(coalesce(p_limit, 1), 1) then
    raise exception using errcode = 'P0001', message = 'rate_limited';
  end if;
end;
$$;

-- ============================================================================
-- 3. 行级安全策略（RLS）
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.ornaments enable row level security;
alter table public.messages enable row level security;
alter table public.private_messages enable row level security;
alter table public.photos enable row level security;
alter table public.drawings enable row level security;
alter table public.gifts enable row level security;
alter table public.likes enable row level security;
alter table public.site_settings enable row level security;
alter table public.site_secrets enable row level security;
alter table public.visits enable row level security;
alter table public.api_rate_limits enable row level security;

-- profiles
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin" on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_update_own_or_admin" on public.profiles;
create policy "profiles_update_own_or_admin" on public.profiles
  for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- ornaments：公开挂饰可读；创建只能经过 create_ornament RPC；管理员可管理全部
drop policy if exists "ornaments_public_select" on public.ornaments;
create policy "ornaments_public_select" on public.ornaments
  for select to anon, authenticated
  using (visibility = 'public' and hidden = false);

drop policy if exists "ornaments_admin_all" on public.ornaments;
create policy "ornaments_admin_all" on public.ornaments
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- messages：公开留言墙已关闭。移除匿名可读策略，仅保留管理员管理旧数据的权限。
drop policy if exists "messages_public_select" on public.messages;

drop policy if exists "messages_admin_all" on public.messages;
create policy "messages_admin_all" on public.messages
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- private_messages：只有管理员可读、改、删。匿名访客没有任何 SELECT 策略，
-- 即使拿到 anon key 直接请求接口也读不到任何私信。
drop policy if exists "private_messages_admin_all" on public.private_messages;
create policy "private_messages_admin_all" on public.private_messages
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- photos
drop policy if exists "photos_public_select" on public.photos;
create policy "photos_public_select" on public.photos
  for select to anon, authenticated
  using (hidden = false);

drop policy if exists "photos_admin_all" on public.photos;
create policy "photos_admin_all" on public.photos
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- drawings
drop policy if exists "drawings_public_select" on public.drawings;
create policy "drawings_public_select" on public.drawings
  for select to anon, authenticated
  using (hidden = false);

drop policy if exists "drawings_admin_all" on public.drawings;
create policy "drawings_admin_all" on public.drawings
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- gifts：基础表仅管理员可读；公开数据通过 get_public_gifts() 脱敏返回
drop policy if exists "gifts_admin_all" on public.gifts;
create policy "gifts_admin_all" on public.gifts
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- likes：公开留言墙已关闭，不再向匿名访客开放点赞记录
drop policy if exists "likes_public_select" on public.likes;

drop policy if exists "likes_admin_all" on public.likes;
create policy "likes_admin_all" on public.likes
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- site_settings：公开设置可读；仅管理员可改
drop policy if exists "site_settings_public_select" on public.site_settings;
create policy "site_settings_public_select" on public.site_settings
  for select to anon, authenticated
  using (is_public = true);

drop policy if exists "site_settings_admin_all" on public.site_settings;
create policy "site_settings_admin_all" on public.site_settings
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- site_secrets：不创建任何策略，RLS 开启后匿名/普通用户都无法读写（只有 SECURITY DEFINER 函数可访问）

-- api_rate_limits：同样不创建任何策略，并且回收了表级权限，只有 SECURITY DEFINER 函数可访问

-- visits：仅管理员可读，写入仅经 record_visit RPC
drop policy if exists "visits_admin_select" on public.visits;
create policy "visits_admin_select" on public.visits
  for select to authenticated
  using (public.is_admin());

-- ============================================================================
-- 4. 视图
-- ============================================================================

-- public_ornaments：公开挂饰视图。
-- 该视图以定义者权限运行，专门用于把私密挂饰脱敏为「秘密挂饰」：
-- 不泄露昵称、祝福语、照片与手绘内容。
create or replace view public.public_ornaments as
select
  o.id,
  case when o.visibility = 'public' then o.type else 'secret' end as type,
  case when o.visibility = 'public' then o.nickname else null end as nickname,
  case when o.visibility = 'public' then o.blessing else null end as blessing,
  o.visibility,
  o.slot,
  case when o.visibility = 'public' then o.photo_url else null end as photo_url,
  case when o.visibility = 'public' then o.drawing_url else null end as drawing_url,
  o.created_at
from public.ornaments o
where o.hidden = false;

alter view public.public_ornaments set (security_barrier = true);

comment on view public.public_ornaments is
  '公开挂饰视图：私密挂饰被脱敏为 secret，仅暴露位置与创建时间';

-- 公开留言墙已关闭：移除旧版公开留言视图，避免任何匿名读取路径
drop view if exists public.message_wall;

grant select on public.public_ornaments to anon, authenticated;

-- ============================================================================
-- 5. RPC 函数（对匿名访客开放的写入入口）
-- ============================================================================

-- ---------- 公开统计 ----------
create or replace function public.get_public_stats()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'lights',
      (select count(*) from public.ornaments where hidden = false),
    'ornaments',
      (select count(*) from public.ornaments where hidden = false and visibility = 'public'),
    'photos',
      (select count(*) from public.photos p
        join public.ornaments o on o.id = p.ornament_id
        where p.hidden = false and o.hidden = false and o.visibility = 'public'),
    'drawings',
      (select count(*) from public.drawings d
        join public.ornaments o on o.id = d.ornament_id
        where d.hidden = false and o.hidden = false and o.visibility = 'public'),
    'visits', (select count(*) from public.visits),
    'unique_visitors', (select count(distinct visitor_id) from public.visits)
  );
$$;

-- ---------- 礼物盒（按解锁时间脱敏） ----------
create or replace function public.get_public_gifts()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(jsonb_agg(item order by item ->> 'sort_order', item ->> 'created_at'), '[]'::jsonb)
  from (
    select jsonb_build_object(
      'id', g.id,
      'title', g.title,
      'description', g.description,
      'content_type', g.content_type,
      'content', case when (g.unlock_at is null or g.unlock_at <= now()) then g.content else '' end,
      'image_url', case when (g.unlock_at is null or g.unlock_at <= now()) then g.image_url else null end,
      'link_url', case when (g.unlock_at is null or g.unlock_at <= now()) then g.link_url else null end,
      'unlock_at', g.unlock_at,
      'is_active', g.is_active,
      'sort_order', g.sort_order,
      'is_unlocked', (g.unlock_at is null or g.unlock_at <= now()),
      'created_at', g.created_at
    ) as item
    from public.gifts g
    where g.is_active = true
  ) s;
$$;

-- ---------- 创建挂饰（原子写入挂饰 / 照片 / 手绘 / 留言） ----------
create or replace function public.create_ornament(
  p_type text,
  p_nickname text,
  p_blessing text,
  p_visibility text,
  p_slot integer,
  p_photo_url text default null,
  p_drawing_url text default null,
  p_media_path text default null,
  p_media_kind text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_nickname text;
  v_blessing text;
  v_photo text;
  v_drawing text;
  v_media_path text;
begin
  perform public.enforce_rate_limit('create_ornament', 20, 600);

  if p_type not in (
    'star', 'bell', 'gingerbread', 'stocking', 'snowman', 'bear',
    'reindeer', 'gift', 'crystal', 'candy', 'photo', 'drawing'
  ) then
    raise exception using errcode = '22023', message = 'invalid ornament type';
  end if;

  v_nickname := btrim(coalesce(p_nickname, ''));
  if char_length(v_nickname) < 1 or char_length(v_nickname) > 24 then
    raise exception using errcode = '22023', message = 'invalid nickname';
  end if;

  v_blessing := btrim(coalesce(p_blessing, ''));
  if char_length(v_blessing) < 1 or char_length(v_blessing) > 240 then
    raise exception using errcode = '22023', message = 'invalid blessing';
  end if;

  if p_visibility not in ('public', 'private') then
    raise exception using errcode = '22023', message = 'invalid visibility';
  end if;

  if p_slot is null or p_slot < 0 or p_slot > 999999 then
    raise exception using errcode = '22023', message = 'invalid slot';
  end if;

  v_photo := nullif(btrim(coalesce(p_photo_url, '')), '');
  v_drawing := nullif(btrim(coalesce(p_drawing_url, '')), '');
  v_media_path := nullif(btrim(coalesce(p_media_path, '')), '');

  -- 只接受本网站 Storage 公开桶里的图片地址，防止挂上任意外链 / 追踪像素
  if v_photo is not null
     and (char_length(v_photo) > 500
          or v_photo !~* '^https://[a-z0-9-]+\.supabase\.co/storage/v1/object/public/public-media/') then
    raise exception using errcode = '22023', message = 'invalid photo url';
  end if;
  if v_drawing is not null
     and (char_length(v_drawing) > 500
          or v_drawing !~* '^https://[a-z0-9-]+\.supabase\.co/storage/v1/object/public/public-media/') then
    raise exception using errcode = '22023', message = 'invalid drawing url';
  end if;
  if v_media_path is not null
     and (char_length(v_media_path) > 200 or v_media_path !~ '^(photos|drawings|gifts)/[A-Za-z0-9._-]+$') then
    raise exception using errcode = '22023', message = 'invalid media path';
  end if;
  if p_type = 'photo' and v_photo is null then
    raise exception using errcode = '22023', message = 'photo url required';
  end if;
  if p_type = 'drawing' and v_drawing is null then
    raise exception using errcode = '22023', message = 'drawing url required';
  end if;

  insert into public.ornaments (
    type, nickname, blessing, visibility, slot, photo_url, drawing_url, media_path
  ) values (
    p_type, v_nickname, v_blessing, p_visibility, p_slot, v_photo, v_drawing, v_media_path
  )
  returning id into v_id;

  if p_type = 'photo' and v_photo is not null then
    insert into public.photos (nickname, caption, image_url, storage_path, ornament_id)
    values (v_nickname, v_blessing, v_photo, coalesce(v_media_path, v_photo), v_id);
  end if;

  if p_type = 'drawing' and v_drawing is not null then
    insert into public.drawings (nickname, title, image_url, storage_path, ornament_id)
    values (v_nickname, v_blessing, v_drawing, coalesce(v_media_path, v_drawing), v_id);
  end if;

  -- 公开留言墙已关闭：挂饰祝福只随挂饰展示，不再写入 messages

  return v_id;
end;
$$;

-- ---------- 寄信（仅支持私密 / 匿名，写入 private_messages；公开留言已禁用） ----------
-- 返回 { id, lookup_code }：访客保存 lookup_code，植树人回信后可凭它查询回信。
-- 返回值从旧版 uuid 变为 jsonb，需先 drop 再创建。
drop function if exists public.send_letter(text, text, text, text, text, text);

create or replace function public.send_letter(
  p_nickname text,
  p_contact text,
  p_title text,
  p_content text,
  p_visibility text,
  p_image_ref text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_code text;
  v_nickname text;
  v_contact text;
  v_title text;
  v_content text;
  v_image text;
begin
  perform public.enforce_rate_limit('send_letter', 8, 600);

  v_image := nullif(btrim(coalesce(p_image_ref, '')), '');
  v_title := btrim(coalesce(p_title, ''));
  v_content := btrim(coalesce(p_content, ''));

  if char_length(v_title) < 1 or char_length(v_title) > 80 then
    raise exception using errcode = '22023', message = 'invalid title';
  end if;
  if char_length(v_content) < 1 or char_length(v_content) > 1200 then
    raise exception using errcode = '22023', message = 'invalid content';
  end if;

  if p_visibility = 'public' then
    raise exception using errcode = '42501', message = 'public messages are disabled';
  end if;

  if p_visibility not in ('private', 'anonymous') then
    raise exception using errcode = '22023', message = 'invalid visibility';
  end if;

  if p_visibility = 'anonymous' then
    v_nickname := '匿名的朋友';
    v_contact := null;
  else
    v_nickname := btrim(coalesce(p_nickname, ''));
    if char_length(v_nickname) < 1 or char_length(v_nickname) > 24 then
      raise exception using errcode = '22023', message = 'invalid nickname';
    end if;
    v_contact := nullif(btrim(coalesce(p_contact, '')), '');
    if v_contact is not null and char_length(v_contact) > 120 then
      raise exception using errcode = '22023', message = 'invalid contact';
    end if;
  end if;

  if v_image is not null and char_length(v_image) > 400 then
    raise exception using errcode = '22023', message = 'invalid image path';
  end if;

  v_code := upper(substr(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 1, 12));

  insert into public.private_messages (nickname, contact, title, content, image_path, visibility, lookup_code)
  values (v_nickname, v_contact, v_title, v_content, v_image, p_visibility, v_code)
  returning id into v_id;

  return jsonb_build_object('id', v_id, 'lookup_code', v_code);
end;
$$;

-- ---------- 查询植树人回信（凭回信查询码，只能读到自己那一封的标题 / 正文 / 回信） ----------
create or replace function public.get_letter_reply(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text;
  v_letter public.private_messages%rowtype;
begin
  perform public.enforce_rate_limit('get_letter_reply', 40, 600);

  v_code := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  if char_length(v_code) < 8 then
    return null;
  end if;

  select * into v_letter
  from public.private_messages
  where lookup_code = v_code;

  if not found then
    return null;
  end if;

  return jsonb_build_object(
    'title', v_letter.title,
    'content', v_letter.content,
    'created_at', v_letter.created_at,
    'reply', v_letter.reply,
    'replied_at', v_letter.replied_at
  );
end;
$$;

-- ---------- 留言点赞（已下线） ----------
-- 公开留言墙已关闭：移除旧版点赞 RPC，避免任何匿名写入路径。
drop function if exists public.toggle_message_like(uuid, uuid);

-- ---------- 访问统计 ----------
create or replace function public.record_visit(
  p_visitor_id uuid,
  p_path text default '/',
  p_referrer text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_headers jsonb;
  v_ua text;
begin
  perform public.enforce_rate_limit('record_visit', 240, 600);

  if p_visitor_id is null then
    raise exception using errcode = '22023', message = 'invalid visitor';
  end if;

  begin
    v_headers := nullif(current_setting('request.headers', true), '')::jsonb;
  exception when others then
    v_headers := null;
  end;

  v_ua := left(coalesce(v_headers ->> 'user-agent', ''), 300);

  insert into public.visits (visitor_id, path, user_agent, referrer)
  values (
    p_visitor_id,
    left(coalesce(p_path, '/'), 200),
    nullif(v_ua, ''),
    left(coalesce(p_referrer, ''), 300)
  );
end;
$$;

-- ============================================================================
-- 6. 访问密码（服务端验证）
-- ============================================================================

create or replace function public.verify_site_password(p_password text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_enabled boolean;
  v_hash text;
begin
  -- 限流：同一 IP 10 分钟内最多尝试 12 次，防止暴力猜访问密码
  perform public.enforce_rate_limit('verify_password', 12, 600);

  select coalesce((value #>> '{}')::boolean, false)
    into v_enabled
    from public.site_settings
    where key = 'access_password_enabled';

  if coalesce(v_enabled, false) = false then
    return true;
  end if;

  select value into v_hash from public.site_secrets where key = 'site_password_hash';
  if v_hash is null then
    return true;
  end if;

  return coalesce(crypt(coalesce(p_password, ''), v_hash) = v_hash, false);
end;
$$;

create or replace function public.admin_set_site_password(p_password text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_password text;
begin
  if not public.is_admin() then
    raise exception using errcode = '42501', message = 'forbidden';
  end if;

  v_password := coalesce(p_password, '');

  if v_password = '' then
    delete from public.site_secrets where key = 'site_password_hash';
    insert into public.site_settings (key, value, is_public, updated_at)
    values ('access_password_enabled', 'false'::jsonb, true, now())
    on conflict (key) do update set value = 'false'::jsonb, updated_at = now();
    return;
  end if;

  if char_length(v_password) < 4 or char_length(v_password) > 64 then
    raise exception using errcode = '22023', message = 'password must be 4-64 characters';
  end if;

  insert into public.site_secrets (key, value, updated_at)
  values ('site_password_hash', crypt(v_password, gen_salt('bf', 10)), now())
  on conflict (key) do update set value = excluded.value, updated_at = now();

  insert into public.site_settings (key, value, is_public, updated_at)
  values ('access_password_enabled', 'true'::jsonb, true, now())
  on conflict (key) do update set value = 'true'::jsonb, updated_at = now();
end;
$$;

-- ============================================================================
-- 7. 表级访问权限（GRANT）
-- ============================================================================
-- 新版 Supabase 项目不再自动把 public 下所有表的权限授予 anon / authenticated，
-- 必须在这里显式授权；具体能读写哪些行仍由第 3 节的 RLS 策略决定。

grant usage on schema public to anon, authenticated;

-- 站点设置：公开设置任何人可读，仅管理员可写（RLS: is_admin）
grant select on public.site_settings to anon, authenticated;
grant insert, update, delete on public.site_settings to authenticated;

-- 挂饰：匿名只读公开且未隐藏的挂饰，管理员可读写全部
grant select on public.ornaments to anon, authenticated;
grant insert, update, delete on public.ornaments to authenticated;

-- 照片 / 手绘：不对匿名开放底层表，管理员可读写（公开展示通过 public_ornaments 视图脱敏）
grant select, insert, update, delete on public.photos to authenticated;
grant select, insert, update, delete on public.drawings to authenticated;

-- 礼物盒：基础表仅管理员可读写，访客通过 get_public_gifts() 读取
grant select, insert, update, delete on public.gifts to authenticated;

-- 私人信件：仅管理员可读改删（RLS: is_admin）
grant select, update, delete on public.private_messages to authenticated;

-- 管理员身份信息
grant select, update on public.profiles to authenticated;

-- 访问统计：仅管理员可读，写入仅通过 record_visit() RPC
grant select on public.visits to authenticated;

-- 接口限流表：不对外暴露（只有 SECURITY DEFINER 限流函数内部可读写）
revoke all on public.api_rate_limits from anon, authenticated;

-- 旧版留言 / 点赞表（已下线，仅保留历史数据供管理员查看）
grant select on public.messages to authenticated;
grant select on public.likes to authenticated;

-- 公开视图
grant select on public.public_ornaments to anon, authenticated;

-- ============================================================================
-- 8. 函数执行权限
-- ============================================================================

revoke all on function public.handle_new_user() from public;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

revoke all on function public.get_public_stats() from public;
grant execute on function public.get_public_stats() to anon, authenticated;

revoke all on function public.get_public_gifts() from public;
grant execute on function public.get_public_gifts() to anon, authenticated;

revoke all on function public.create_ornament(text, text, text, text, integer, text, text, text, text) from public;
grant execute on function public.create_ornament(text, text, text, text, integer, text, text, text, text) to anon, authenticated;

revoke all on function public.send_letter(text, text, text, text, text, text) from public;
grant execute on function public.send_letter(text, text, text, text, text, text) to anon, authenticated;

revoke all on function public.get_letter_reply(text) from public;
grant execute on function public.get_letter_reply(text) to anon, authenticated;

revoke all on function public.record_visit(uuid, text, text) from public;
grant execute on function public.record_visit(uuid, text, text) to anon, authenticated;

revoke all on function public.verify_site_password(text) from public;
grant execute on function public.verify_site_password(text) to anon, authenticated;

revoke all on function public.admin_set_site_password(text) from public;
grant execute on function public.admin_set_site_password(text) to authenticated;

-- 限流函数只给 SECURITY DEFINER 函数内部调用，不对外暴露
revoke all on function public.enforce_rate_limit(text, integer, integer) from public, anon, authenticated;

-- ============================================================================
-- 9. 默认站点设置与礼物盒内容（仅在不存在时写入，不会覆盖你的修改）
-- ============================================================================

insert into public.site_settings (key, value, is_public)
values
  ('site_name', to_jsonb('Leighton''s Christmas Tree'::text), true),
  ('site_name_zh', to_jsonb('Leighton'::text), true),
  ('theme', to_jsonb('A Christmas Tree for Everyone'::text), true),
  ('tagline', to_jsonb('Leave a little light, share a little love.'::text), true),
  ('greeting', to_jsonb(E'在这个特别的冬夜，\n留下一份属于我们的圣诞回忆吧。'::text), true),
  ('intro_enabled', 'true'::jsonb, true),
  ('music_url', to_jsonb(''::text), true),
  ('access_password_enabled', 'false'::jsonb, true)
on conflict (key) do nothing;

insert into public.gifts (title, description, content_type, content, unlock_at, is_active, sort_order)
select v.title, v.description, v.content_type, v.content, v.unlock_at, v.is_active, v.sort_order
from (
  values
    (
      '第一份礼物 · 冬夜来信',
      '给每一个在冬夜停下脚步的你',
      'letter',
      '亲爱的朋友：

谢谢你来到这棵圣诞树前。

也许我们很久没见，也许我们素未谋面，但当你把一枚挂饰挂上树枝、把一句祝福留在这里的时候，这个冬夜就多了一点光。

愿你今年所有的努力都有回响，所有的心愿都被温柔接住。

圣诞快乐。

—— Leighton',
      null::timestamptz,
      true,
      1
    ),
    (
      '第二份礼物 · 一首小诗',
      '雪落在松针上，也落在我们的肩上',
      'letter',
      '《给冬夜》

雪落在松针上，
灯亮在归途旁。
你把祝福轻轻挂上，
整棵树便有了光。

愿你被世界温柔以待，
愿你想念的人恰好在身旁。',
      null::timestamptz,
      true,
      2
    ),
    (
      '第三份礼物 · 平安夜的惊喜',
      '这份礼物会在平安夜零点悄悄解锁',
      'text',
      '平安夜的钟声敲响时，记得抬头看看星星。

谢谢你一直记得这棵树。愿新的一年，你眼里有光，心中有爱，脚下有路。',
      '2026-12-25 00:00:00+08'::timestamptz,
      true,
      3
    ),
    (
      '第四份礼物 · 给未来的你',
      '等下一个冬天再打开也可以',
      'letter',
      '写给未来的你：

如果此刻你正站在一年后的冬天，请替我抱抱现在的自己。

这棵树会一直在这里，替你收藏那些曾认真许下的愿望。愿你归来时，仍觉得人间值得。',
      null::timestamptz,
      true,
      4
    )
) as v(title, description, content_type, content, unlock_at, is_active, sort_order)
where not exists (select 1 from public.gifts);

-- ============================================================================
-- 10. Storage 存储桶与访问策略
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('public-media', 'public-media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('private-letters', 'private-letters', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- public-media：任何人可上传、可读取；仅管理员可删除
drop policy if exists "public_media_insert" on storage.objects;
create policy "public_media_insert" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'public-media');

drop policy if exists "public_media_select" on storage.objects;
create policy "public_media_select" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'public-media');

drop policy if exists "public_media_admin_delete" on storage.objects;
create policy "public_media_admin_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'public-media' and public.is_admin());

-- private-letters：任何人可上传，只有管理员可读取、可删除
drop policy if exists "private_letters_insert" on storage.objects;
create policy "private_letters_insert" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'private-letters');

drop policy if exists "private_letters_admin_select" on storage.objects;
create policy "private_letters_admin_select" on storage.objects
  for select to authenticated
  using (bucket_id = 'private-letters' and public.is_admin());

drop policy if exists "private_letters_admin_delete" on storage.objects;
create policy "private_letters_admin_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'private-letters' and public.is_admin());

-- ============================================================================
-- 11. Realtime 实时更新
-- ============================================================================

do $$
declare
  t text;
begin
  foreach t in array array['ornaments', 'private_messages', 'site_settings', 'gifts']
  loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when others then
      -- 表已在 publication 中，忽略
      null;
    end;
  end loop;
end;
$$;

-- ============================================================================
-- 12. 管理员账号设置（重要：请手动执行）
-- ============================================================================
-- 1) 先在 Supabase 控制台 Authentication → Users → Add user 创建你的管理员邮箱与密码
-- 2) 然后把下面语句中的邮箱替换成你的邮箱并执行，将该账号提升为管理员：
--
--   update public.profiles
--   set role = 'admin'
--   where id = (select id from auth.users where email = 'your-email@example.com');
--
-- 3) 之后即可用该邮箱和密码登录 https://你的域名/admin
-- ============================================================================
