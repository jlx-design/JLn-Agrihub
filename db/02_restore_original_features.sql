-- Restores features from the original Base44 JLn AgriHub: category photos, seller ratings and reviews,
-- admin-editable translations and delivery time slots. Applied on 2026-12-06.
insert into public.categories (id, kind, icon, sort) values ('legumes','product','sprout',37), ('other_produce','product','package',65) on conflict do nothing;
alter table public.categories add column if not exists image_url text;
alter table public.sellers add column if not exists rating numeric(3,2) not null default 0, add column if not exists review_count int not null default 0;
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid not null unique references public.enquiries(id) on delete cascade,
  seller_id uuid not null references public.sellers(id) on delete cascade,
  author_id text not null default auth.user_id(),
  author_name text not null,
  rating int not null check (rating between 1 and 5),
  comment text check (char_length(comment) <= 1000),
  created_at timestamptz not null default now()
);
-- reviews_guard: only the buyer of a completed order can review that seller, once per order.
-- reviews_after: recomputes sellers.rating and sellers.review_count.
-- sellers_rating_lock: users cannot edit their own rating.
-- RLS: everyone can read reviews; buyers insert their own; admins delete.
create table public.translations (
  language text not null, key text not null, text text not null,
  updated_by text default auth.user_id(), updated_at timestamptz not null default now(),
  primary key (language, key)
);
-- RLS: everyone reads; only admins write. The app merges these over the built-in language files.
alter table public.enquiries add column if not exists delivery_slot text;
