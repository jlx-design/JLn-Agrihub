-- JLn AgriHub database schema (Neon Postgres + Neon Auth + Data API)
-- Statements are separated by lines containing only: --;;

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
--;;
create table public.profiles (
  id text primary key default auth.user_id(),
  full_name text not null check (char_length(full_name) between 2 and 80),
  phone text check (phone is null or phone ~ '^[0-9+ ()-]{7,20}$'),
  role text not null default 'buyer' check (role in ('buyer','farmer','supplier','admin')),
  account_status text not null default 'active' check (account_status in ('active','suspended')),
  region text check (char_length(region) <= 60),
  business_name text check (char_length(business_name) <= 100),
  buyer_type text check (buyer_type in ('individual','retailer','restaurant','wholesaler','processor','other')),
  delivery_address text check (char_length(delivery_address) <= 300),
  language text not null default 'en' check (language in ('en','ak','fat','gaa','ee','dag','ha')),
  avatar_url text,
  notify_enquiries boolean not null default true,
  notify_messages boolean not null default true,
  notify_listings boolean not null default true,
  notify_account boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
--;;
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();
--;;
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.user_id() and role = 'admin' and account_status = 'active')
$$;
--;;
create or replace function public.current_role_name() returns text language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.user_id() and account_status = 'active'
$$;
--;;
-- Founder bootstrap: the platform owner's account becomes admin when it creates its profile.
create table public.admin_bootstrap (email text primary key);
--;;
insert into public.admin_bootstrap (email) values ('jnyoape@gmail.com');
--;;
create or replace function public.profiles_guard() returns trigger language plpgsql security definer set search_path = public as $$
declare v_email text;
begin
  if tg_op = 'INSERT' then
    select u.email into v_email from neon_auth."user" u where u.id::text = auth.user_id();
    if v_email is not null and exists (select 1 from public.admin_bootstrap b where lower(b.email) = lower(v_email)) then
      new.id := auth.user_id(); new.account_status := 'active'; new.role := 'admin';
      return new;
    end if;
  end if;
  if public.is_admin() then return new; end if;
  if tg_op = 'INSERT' then
    new.id := auth.user_id();
    new.account_status := 'active';
    if new.role = 'admin' then raise exception 'Not allowed to create an admin account'; end if;
  else
    if new.id <> old.id then raise exception 'Not allowed'; end if;
    if new.account_status <> old.account_status then raise exception 'Only an administrator can change account status'; end if;
    if new.role <> old.role and (new.role = 'admin' or old.role = 'admin') then
      raise exception 'Only an administrator can change admin roles';
    end if;
  end if;
  return new;
end $$;
--;;
create trigger profiles_guard before insert or update on public.profiles for each row execute function public.profiles_guard();
--;;
alter table public.profiles enable row level security;
--;;
create policy profiles_select on public.profiles for select to authenticated using (id = auth.user_id() or public.is_admin());
--;;
create policy profiles_insert on public.profiles for insert to authenticated with check (id = auth.user_id());
--;;
create policy profiles_update on public.profiles for update to authenticated using (id = auth.user_id() or public.is_admin()) with check (id = auth.user_id() or public.is_admin());
--;;
create view public.public_profiles as select id, full_name, role, avatar_url, region from public.profiles;
--;;
-- Sellers: farmers and suppliers / service providers
create table public.sellers (
  id uuid primary key default gen_random_uuid(),
  user_id text not null unique default auth.user_id() references public.profiles(id) on delete cascade,
  seller_type text not null default 'farmer' check (seller_type in ('farmer','supplier')),
  name text not null check (char_length(name) between 2 and 100),
  bio text check (char_length(bio) <= 2000),
  farm_types text[] not null default '{}',
  services text[] not null default '{}',
  region text not null check (char_length(region) between 2 and 60),
  district text check (char_length(district) <= 60),
  location_label text check (char_length(location_label) <= 120),
  latitude double precision check (latitude between -90 and 90),
  longitude double precision check (longitude between -180 and 180),
  farm_size text check (char_length(farm_size) <= 40),
  contact_phone text check (contact_phone is null or contact_phone ~ '^[0-9+ ()-]{7,20}$'),
  photo_url text,
  cover_url text,
  verification_status text not null default 'unverified' check (verification_status in ('unverified','pending','verified','rejected')),
  verification_note text check (char_length(verification_note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
--;;
create trigger sellers_touch before update on public.sellers for each row execute function public.touch_updated_at();
--;;
create or replace function public.sellers_guard() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() then return new; end if;
  if tg_op = 'INSERT' then
    new.user_id := auth.user_id();
    new.verification_status := 'unverified';
    new.verification_note := null;
  else
    if new.user_id <> old.user_id then raise exception 'Not allowed'; end if;
    if new.verification_status <> old.verification_status then
      if not (new.verification_status = 'pending' and old.verification_status in ('unverified','rejected')) then
        raise exception 'Only an administrator can change verification';
      end if;
    end if;
    if new.verification_note is distinct from old.verification_note then new.verification_note := old.verification_note; end if;
  end if;
  return new;
end $$;
--;;
create trigger sellers_guard before insert or update on public.sellers for each row execute function public.sellers_guard();
--;;
alter table public.sellers enable row level security;
--;;
create policy sellers_select on public.sellers for select to anonymous, authenticated using (true);
--;;
create policy sellers_insert on public.sellers for insert to authenticated with check (user_id = auth.user_id());
--;;
create policy sellers_update on public.sellers for update to authenticated using (user_id = auth.user_id() or public.is_admin()) with check (user_id = auth.user_id() or public.is_admin());
--;;
create policy sellers_delete on public.sellers for delete to authenticated using (user_id = auth.user_id() or public.is_admin());
--;;
create table public.categories (
  id text primary key check (id ~ '^[a-z_]{2,40}$'),
  kind text not null default 'product' check (kind in ('product','service')),
  icon text not null default 'sprout',
  sort int not null default 100,
  active boolean not null default true
);
--;;
alter table public.categories enable row level security;
--;;
create policy categories_select on public.categories for select to anonymous, authenticated using (true);
--;;
create policy categories_admin on public.categories for all to authenticated using (public.is_admin()) with check (public.is_admin());
--;;
insert into public.categories (id, kind, icon, sort) values
  ('grains','product','wheat',10), ('vegetables','product','carrot',20), ('fruits','product','apple',30),
  ('tubers','product','sprout',35), ('livestock','product','beef',40), ('poultry','product','egg',50),
  ('fish','product','fish',55), ('processed','product','package',60), ('seeds','product','sprout',70),
  ('fertilizers','product','flask',80), ('tools','product','wrench',90),
  ('farm_services','service','tractor',100), ('transport','service','truck',110);
--;;
create table public.products (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.sellers(id) on delete cascade,
  user_id text not null default auth.user_id(),
  kind text not null default 'product' check (kind in ('product','service')),
  name text not null check (char_length(name) between 2 and 120),
  description text check (char_length(description) <= 4000),
  category text not null references public.categories(id),
  price numeric(12,2) not null check (price >= 0),
  unit text not null default 'kg' check (char_length(unit) between 1 and 30),
  min_order numeric(12,2) not null default 1 check (min_order > 0),
  quantity_available numeric(12,2) not null default 0 check (quantity_available >= 0),
  region text,
  images text[] not null default '{}' check (cardinality(images) <= 6),
  status text not null default 'active' check (status in ('active','paused','sold_out')),
  moderation text not null default 'approved' check (moderation in ('approved','hidden')),
  moderation_note text check (char_length(moderation_note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
--;;
create index products_category_idx on public.products (category);
--;;
create index products_seller_idx on public.products (seller_id);
--;;
create trigger products_touch before update on public.products for each row execute function public.touch_updated_at();
--;;
create or replace function public.products_guard() returns trigger language plpgsql security definer set search_path = public as $$
declare s public.sellers%rowtype;
begin
  select * into s from public.sellers where id = new.seller_id;
  if not found then raise exception 'Seller profile not found'; end if;
  if new.region is null or new.region = '' then new.region := s.region; end if;
  if public.is_admin() then return new; end if;
  if s.user_id <> auth.user_id() then raise exception 'You can only list products for your own seller profile'; end if;
  new.user_id := auth.user_id();
  if tg_op = 'INSERT' then
    new.moderation := 'approved'; new.moderation_note := null;
  else
    if new.moderation <> old.moderation or new.moderation_note is distinct from old.moderation_note then
      raise exception 'Only an administrator can moderate listings';
    end if;
  end if;
  if new.quantity_available = 0 and new.kind = 'product' and new.status = 'active' then new.status := 'sold_out'; end if;
  return new;
end $$;
--;;
create trigger products_guard before insert or update on public.products for each row execute function public.products_guard();
--;;
alter table public.products enable row level security;
--;;
create policy products_select_public on public.products for select to anonymous using (moderation = 'approved');
--;;
create policy products_select on public.products for select to authenticated using (moderation = 'approved' or user_id = auth.user_id() or public.is_admin());
--;;
create policy products_insert on public.products for insert to authenticated with check (user_id = auth.user_id());
--;;
create policy products_update on public.products for update to authenticated using (user_id = auth.user_id() or public.is_admin()) with check (user_id = auth.user_id() or public.is_admin());
--;;
create policy products_delete on public.products for delete to authenticated using (user_id = auth.user_id() or public.is_admin());
--;;
create table public.favorites (
  user_id text not null default auth.user_id(),
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);
--;;
alter table public.favorites enable row level security;
--;;
create policy favorites_own on public.favorites for all to authenticated using (user_id = auth.user_id()) with check (user_id = auth.user_id());
--;;
-- Notifications (written only by server-side functions)
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  kind text not null check (kind in ('enquiry_new','enquiry_status','message','listing','account')),
  data jsonb not null default '{}',
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
--;;
create index notifications_user_idx on public.notifications (user_id, created_at desc);
--;;
alter table public.notifications enable row level security;
--;;
create policy notifications_select on public.notifications for select to authenticated using (user_id = auth.user_id());
--;;
create policy notifications_update on public.notifications for update to authenticated using (user_id = auth.user_id()) with check (user_id = auth.user_id());
--;;
create policy notifications_delete on public.notifications for delete to authenticated using (user_id = auth.user_id());
--;;
create or replace function public.notify(p_user text, p_kind text, p_data jsonb, p_link text) returns void language plpgsql security definer set search_path = public as $$
declare p public.profiles%rowtype;
begin
  if p_user is null then return; end if;
  select * into p from public.profiles where id = p_user;
  if not found then return; end if;
  if p_kind in ('enquiry_new','enquiry_status') and not p.notify_enquiries then return; end if;
  if p_kind = 'message' and not p.notify_messages then return; end if;
  if p_kind = 'listing' and not p.notify_listings then return; end if;
  if p_kind = 'account' and not p.notify_account then return; end if;
  insert into public.notifications (user_id, kind, data, link) values (p_user, p_kind, coalesce(p_data, '{}'), p_link);
end $$;
--;;
revoke execute on function public.notify(text, text, jsonb, text) from public, anonymous, authenticated;
--;;
create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id text,
  action text not null,
  target_type text not null,
  target_id text,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
--;;
alter table public.audit_log enable row level security;
--;;
create policy audit_select on public.audit_log for select to authenticated using (public.is_admin());
--;;
create or replace function public.audit(p_action text, p_type text, p_id text, p_details jsonb) returns void language sql security definer set search_path = public as $$
  insert into public.audit_log (actor_id, action, target_type, target_id, details) values (auth.user_id(), p_action, p_type, p_id, coalesce(p_details, '{}'));
$$;
--;;
revoke execute on function public.audit(text, text, text, jsonb) from public, anonymous, authenticated;
--;;
-- Order enquiries (no payments)
create table public.enquiries (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique default upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8)),
  product_id uuid references public.products(id) on delete set null,
  seller_id uuid not null references public.sellers(id),
  seller_user_id text not null,
  buyer_id text not null default auth.user_id(),
  product_name text not null,
  unit text not null,
  unit_price numeric(12,2) not null,
  quantity numeric(12,2) not null check (quantity > 0),
  buyer_name text not null check (char_length(buyer_name) between 2 and 80),
  buyer_phone text not null check (buyer_phone ~ '^[0-9+ ()-]{7,20}$'),
  delivery_method text not null default 'pickup' check (delivery_method in ('pickup','delivery')),
  delivery_address text check (char_length(delivery_address) <= 300),
  preferred_date date,
  note text check (char_length(note) <= 1000),
  status text not null default 'pending' check (status in ('pending','accepted','rejected','negotiating','confirmed','processing','ready_for_collection','dispatched','completed','cancelled')),
  agreed_price numeric(12,2) check (agreed_price >= 0),
  seller_note text check (char_length(seller_note) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (delivery_method = 'pickup' or char_length(coalesce(delivery_address, '')) >= 5)
);
--;;
create index enquiries_buyer_idx on public.enquiries (buyer_id, created_at desc);
--;;
create index enquiries_seller_idx on public.enquiries (seller_user_id, created_at desc);
--;;
create trigger enquiries_touch before update on public.enquiries for each row execute function public.touch_updated_at();
--;;
create table public.enquiry_events (
  id bigint generated always as identity primary key,
  enquiry_id uuid not null references public.enquiries(id) on delete cascade,
  actor_id text,
  actor_role text,
  from_status text,
  to_status text not null,
  note text,
  created_at timestamptz not null default now()
);
--;;
create or replace function public.enquiries_guard() returns trigger language plpgsql security definer set search_path = public as $$
declare pr public.products%rowtype; s public.sellers%rowtype; me text := auth.user_id(); adm boolean := public.is_admin();
begin
  if tg_op = 'INSERT' then
    select * into pr from public.products where id = new.product_id;
    if not found or pr.moderation <> 'approved' or pr.status <> 'active' then raise exception 'This listing is not available for enquiries'; end if;
    select * into s from public.sellers where id = pr.seller_id;
    if s.user_id = me then raise exception 'You cannot send an enquiry for your own listing'; end if;
    if pr.kind = 'product' and new.quantity > pr.quantity_available then raise exception 'Requested quantity is more than what is available'; end if;
    if new.quantity < pr.min_order then raise exception 'Requested quantity is below the minimum order'; end if;
    new.buyer_id := me; new.seller_id := s.id; new.seller_user_id := s.user_id;
    new.product_name := pr.name; new.unit := pr.unit; new.unit_price := pr.price;
    new.status := 'pending'; new.agreed_price := null; new.seller_note := null;
    return new;
  end if;
  if adm then return new; end if;
  if new.buyer_id <> old.buyer_id or new.seller_id <> old.seller_id or new.seller_user_id <> old.seller_user_id
     or new.product_id is distinct from old.product_id or new.product_name <> old.product_name or new.unit_price <> old.unit_price
     or new.unit <> old.unit or new.ref <> old.ref or new.created_at <> old.created_at then
    raise exception 'These order details cannot be changed';
  end if;
  if me = old.buyer_id then
    if new.agreed_price is distinct from old.agreed_price or new.seller_note is distinct from old.seller_note then
      raise exception 'Only the seller can set the agreed price or seller note';
    end if;
    if (new.quantity, new.delivery_method, new.delivery_address, new.preferred_date, new.note, new.buyer_name, new.buyer_phone)
       is distinct from (old.quantity, old.delivery_method, old.delivery_address, old.preferred_date, old.note, old.buyer_name, old.buyer_phone)
       and old.status not in ('pending','negotiating') then
      raise exception 'Order details can only be edited while pending or negotiating';
    end if;
    if new.status <> old.status and not (
      (new.status = 'confirmed' and old.status in ('accepted','negotiating')) or
      (new.status = 'cancelled' and old.status in ('pending','accepted','negotiating','confirmed'))
    ) then raise exception 'You cannot move this order to that status'; end if;
  elsif me = old.seller_user_id then
    if (new.quantity, new.delivery_method, new.delivery_address, new.preferred_date, new.note, new.buyer_name, new.buyer_phone)
       is distinct from (old.quantity, old.delivery_method, old.delivery_address, old.preferred_date, old.note, old.buyer_name, old.buyer_phone) then
      raise exception 'Only the buyer can change these details';
    end if;
    if new.status <> old.status and not (
      (old.status = 'pending' and new.status in ('accepted','rejected','negotiating')) or
      (old.status = 'negotiating' and new.status in ('accepted','rejected')) or
      (old.status = 'accepted' and new.status in ('negotiating','cancelled')) or
      (old.status = 'confirmed' and new.status in ('processing','cancelled')) or
      (old.status = 'processing' and new.status in ('ready_for_collection','dispatched','cancelled')) or
      (old.status in ('ready_for_collection','dispatched') and new.status = 'completed')
    ) then raise exception 'You cannot move this order to that status'; end if;
  else
    raise exception 'Not allowed';
  end if;
  return new;
end $$;
--;;
create trigger enquiries_guard before insert or update on public.enquiries for each row execute function public.enquiries_guard();
--;;
create or replace function public.enquiries_after() returns trigger language plpgsql security definer set search_path = public as $$
declare who text; other text;
begin
  if tg_op = 'INSERT' then
    insert into public.enquiry_events (enquiry_id, actor_id, actor_role, from_status, to_status, note) values (new.id, auth.user_id(), 'buyer', null, 'pending', new.note);
    perform public.notify(new.seller_user_id, 'enquiry_new', jsonb_build_object('ref', new.ref, 'product', new.product_name, 'quantity', new.quantity, 'unit', new.unit), '/orders/' || new.id);
    return new;
  end if;
  if new.status <> old.status then
    who := case when auth.user_id() = new.buyer_id then 'buyer' when auth.user_id() = new.seller_user_id then 'seller' else 'admin' end;
    insert into public.enquiry_events (enquiry_id, actor_id, actor_role, from_status, to_status, note)
      values (new.id, auth.user_id(), who, old.status, new.status, case when who = 'seller' then new.seller_note else null end);
    other := case when who = 'buyer' then new.seller_user_id else new.buyer_id end;
    perform public.notify(other, 'enquiry_status', jsonb_build_object('ref', new.ref, 'product', new.product_name, 'status', new.status), '/orders/' || new.id);
    if who = 'admin' then
      perform public.notify(new.seller_user_id, 'enquiry_status', jsonb_build_object('ref', new.ref, 'product', new.product_name, 'status', new.status), '/orders/' || new.id);
      perform public.audit('enquiry_status', 'enquiry', new.id::text, jsonb_build_object('from', old.status, 'to', new.status));
    end if;
    if new.status = 'completed' and new.product_id is not null then
      update public.products set quantity_available = greatest(0, quantity_available - new.quantity)
        where id = new.product_id and kind = 'product';
    end if;
  end if;
  return new;
end $$;
--;;
create trigger enquiries_after after insert or update on public.enquiries for each row execute function public.enquiries_after();
--;;
alter table public.enquiries enable row level security;
--;;
create policy enquiries_select on public.enquiries for select to authenticated using (buyer_id = auth.user_id() or seller_user_id = auth.user_id() or public.is_admin());
--;;
create policy enquiries_insert on public.enquiries for insert to authenticated with check (buyer_id = auth.user_id());
--;;
create policy enquiries_update on public.enquiries for update to authenticated using (buyer_id = auth.user_id() or seller_user_id = auth.user_id() or public.is_admin()) with check (buyer_id = auth.user_id() or seller_user_id = auth.user_id() or public.is_admin());
--;;
create policy enquiries_delete on public.enquiries for delete to authenticated using (public.is_admin());
--;;
alter table public.enquiry_events enable row level security;
--;;
create policy enquiry_events_select on public.enquiry_events for select to authenticated using (
  exists (select 1 from public.enquiries e where e.id = enquiry_id and (e.buyer_id = auth.user_id() or e.seller_user_id = auth.user_id() or public.is_admin()))
);
--;;
-- Messages between users
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id text not null default auth.user_id(),
  recipient_id text not null,
  enquiry_id uuid references public.enquiries(id) on delete set null,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
--;;
create index messages_pair_idx on public.messages (sender_id, recipient_id, created_at);
--;;
create index messages_recipient_idx on public.messages (recipient_id, created_at desc);
--;;
create or replace function public.messages_guard() returns trigger language plpgsql security definer set search_path = public as $$
declare me text := auth.user_id();
begin
  if tg_op = 'INSERT' then
    new.sender_id := me; new.read_at := null;
    if new.recipient_id = me then raise exception 'You cannot message yourself'; end if;
    if not exists (select 1 from public.profiles where id = new.recipient_id and account_status = 'active') then raise exception 'Recipient not found'; end if;
    if not (
      public.is_admin()
      or exists (select 1 from public.profiles where id = new.recipient_id and role = 'admin')
      or exists (select 1 from public.sellers where user_id = new.recipient_id)
      or exists (select 1 from public.sellers where user_id = me)
      or exists (select 1 from public.messages m where m.sender_id = new.recipient_id and m.recipient_id = me)
    ) then raise exception 'You can only message sellers or people who have messaged you'; end if;
    return new;
  end if;
  if me = old.recipient_id and new.body = old.body and new.sender_id = old.sender_id and new.recipient_id = old.recipient_id then
    return new;
  end if;
  raise exception 'Messages cannot be edited';
end $$;
--;;
create trigger messages_guard before insert or update on public.messages for each row execute function public.messages_guard();
--;;
create or replace function public.messages_after() returns trigger language plpgsql security definer set search_path = public as $$
declare n text;
begin
  select full_name into n from public.profiles where id = new.sender_id;
  if not exists (select 1 from public.notifications where user_id = new.recipient_id and kind = 'message' and read_at is null and data->>'from' = new.sender_id) then
    perform public.notify(new.recipient_id, 'message', jsonb_build_object('from', new.sender_id, 'name', n), '/messages/' || new.sender_id);
  end if;
  return new;
end $$;
--;;
create trigger messages_after after insert on public.messages for each row execute function public.messages_after();
--;;
alter table public.messages enable row level security;
--;;
create policy messages_select on public.messages for select to authenticated using (sender_id = auth.user_id() or recipient_id = auth.user_id());
--;;
create policy messages_insert on public.messages for insert to authenticated with check (sender_id = auth.user_id());
--;;
create policy messages_update on public.messages for update to authenticated using (recipient_id = auth.user_id()) with check (recipient_id = auth.user_id());
--;;
-- Farm records (private to the farmer)
create table public.crops (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default auth.user_id(),
  name text not null check (char_length(name) between 1 and 80),
  variety text check (char_length(variety) <= 80),
  field_name text check (char_length(field_name) <= 80),
  area numeric(10,2) check (area >= 0),
  area_unit text not null default 'acres' check (area_unit in ('acres','hectares','plots')),
  planted_on date,
  expected_harvest date,
  status text not null default 'growing' check (status in ('planned','growing','harvested','failed')),
  notes text check (char_length(notes) <= 2000),
  created_at timestamptz not null default now()
);
--;;
create table public.harvests (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default auth.user_id(),
  crop_id uuid references public.crops(id) on delete set null,
  crop_name text not null check (char_length(crop_name) between 1 and 80),
  harvested_on date not null default current_date,
  quantity numeric(12,2) not null check (quantity >= 0),
  unit text not null default 'kg' check (char_length(unit) between 1 and 30),
  quality text check (char_length(quality) <= 60),
  notes text check (char_length(notes) <= 1000),
  created_at timestamptz not null default now()
);
--;;
create table public.farm_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default auth.user_id(),
  crop_id uuid references public.crops(id) on delete set null,
  title text not null check (char_length(title) between 1 and 120),
  kind text not null default 'other' check (kind in ('planting','irrigation','fertilizer','pest_control','weeding','harvest','market','other')),
  due_date date not null default current_date,
  done boolean not null default false,
  notes text check (char_length(notes) <= 1000),
  created_at timestamptz not null default now()
);
--;;
alter table public.crops enable row level security;
--;;
alter table public.harvests enable row level security;
--;;
alter table public.farm_tasks enable row level security;
--;;
create policy crops_own on public.crops for all to authenticated using (user_id = auth.user_id()) with check (user_id = auth.user_id());
--;;
create policy harvests_own on public.harvests for all to authenticated using (user_id = auth.user_id()) with check (user_id = auth.user_id());
--;;
create policy farm_tasks_own on public.farm_tasks for all to authenticated using (user_id = auth.user_id()) with check (user_id = auth.user_id());
--;;
-- Agri Academy
create table public.articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,80}$'),
  category text not null check (category in ('farming_guides','crop_production','soil','pests','livestock','post_harvest','agribusiness','tutorials','news')),
  language text not null default 'en' check (language in ('en','ak','fat','gaa','ee','dag','ha')),
  title text not null check (char_length(title) between 3 and 160),
  summary text check (char_length(summary) <= 400),
  body text not null,
  cover_url text,
  read_minutes int not null default 4,
  published boolean not null default false,
  created_by text default auth.user_id(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
--;;
create trigger articles_touch before update on public.articles for each row execute function public.touch_updated_at();
--;;
alter table public.articles enable row level security;
--;;
create policy articles_select_public on public.articles for select to anonymous using (published);
--;;
create policy articles_select on public.articles for select to authenticated using (published or public.is_admin());
--;;
create policy articles_admin on public.articles for all to authenticated using (public.is_admin()) with check (public.is_admin());
--;;
-- Admin audit + user-facing notifications for moderation and verification
create or replace function public.admin_watch() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then return new; end if;
  if tg_table_name = 'sellers' and new.verification_status <> old.verification_status then
    perform public.audit('seller_verification', 'seller', new.id::text, jsonb_build_object('from', old.verification_status, 'to', new.verification_status, 'note', new.verification_note));
    perform public.notify(new.user_id, 'account', jsonb_build_object('event', 'verification', 'status', new.verification_status), '/profile');
  elsif tg_table_name = 'products' and new.moderation <> old.moderation then
    perform public.audit('listing_moderation', 'product', new.id::text, jsonb_build_object('from', old.moderation, 'to', new.moderation, 'note', new.moderation_note));
    perform public.notify(new.user_id, 'listing', jsonb_build_object('product', new.name, 'moderation', new.moderation), '/farm/listings');
  elsif tg_table_name = 'profiles' and (new.role <> old.role or new.account_status <> old.account_status) then
    perform public.audit('user_update', 'profile', new.id, jsonb_build_object('role', jsonb_build_array(old.role, new.role), 'status', jsonb_build_array(old.account_status, new.account_status)));
    if new.account_status <> old.account_status then
      perform public.notify(new.id, 'account', jsonb_build_object('event', 'status', 'status', new.account_status), '/profile');
    end if;
  end if;
  return new;
end $$;
--;;
create trigger sellers_admin_watch after update on public.sellers for each row execute function public.admin_watch();
--;;
create trigger products_admin_watch after update on public.products for each row execute function public.admin_watch();
--;;
create trigger profiles_admin_watch after update on public.profiles for each row execute function public.admin_watch();
--;;
-- Genuine platform numbers (only counts what is really in the database)
create or replace function public.public_stats() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'listings', (select count(*) from public.products where moderation = 'approved' and status = 'active'),
    'sellers', (select count(*) from public.sellers),
    'verified_sellers', (select count(*) from public.sellers where verification_status = 'verified'),
    'regions', (select count(distinct region) from public.sellers)
  )
$$;
--;;
create or replace function public.admin_overview() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Not allowed'; end if;
  return jsonb_build_object(
    'users', (select count(*) from public.profiles),
    'buyers', (select count(*) from public.profiles where role = 'buyer'),
    'farmers', (select count(*) from public.sellers where seller_type = 'farmer'),
    'suppliers', (select count(*) from public.sellers where seller_type = 'supplier'),
    'pending_verifications', (select count(*) from public.sellers where verification_status = 'pending'),
    'listings', (select count(*) from public.products),
    'hidden_listings', (select count(*) from public.products where moderation = 'hidden'),
    'enquiries', (select count(*) from public.enquiries),
    'open_enquiries', (select count(*) from public.enquiries where status not in ('completed','cancelled','rejected')),
    'completed_enquiries', (select count(*) from public.enquiries where status = 'completed'),
    'by_status', (select coalesce(jsonb_object_agg(status, c), '{}') from (select status, count(*) c from public.enquiries group by status) x)
  );
end $$;
--;;
grant usage on schema public to anonymous;
--;;
grant select on public.categories, public.sellers, public.products, public.articles to anonymous;
--;;
grant select on public.public_profiles to authenticated;
--;;
revoke all on public.admin_bootstrap from anonymous, authenticated;
--;;
revoke all on public.public_profiles from anonymous;
--;;
grant execute on function public.public_stats() to anonymous, authenticated;
--;;
grant execute on function public.admin_overview() to authenticated;
--;;
revoke insert, update, delete on public.enquiry_events, public.audit_log from authenticated;
--;;
revoke insert on public.notifications from authenticated
