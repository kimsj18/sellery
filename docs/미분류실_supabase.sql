-- 미분류실 프로토타입 (Supabase)
-- Supabase 대시보드 > SQL Editor에 통째로 붙여 넣고 Run을 한 번 누르면 돼요.
--
-- 표 구조는 미분류실_기본.sql(ERDCloud)과 같아요. 다른 점은 이것뿐이에요.
--   users           이메일·비밀번호는 Supabase Auth(auth.users)가 갖고, auth_id로 연결해요.
--   social_accounts 뺐어요. 소셜 로그인은 Supabase Auth가 해요.
--   device_tokens   뺐어요. 푸시는 나중이에요.
--   RLS             화면이 DB에 바로 붙기 때문에 "내 것만 보이게"를 DB에서 막아요.
--   보기(view)      재고, 서점에 남은 수량, 입금 대기를 계산해서 보여 줘요.
--
-- 지우기 규칙: 인쇄·작업실 멤버·페어 품목은 부모를 지우면 같이 지워져요.
-- 입고·정산·내보내기·페어 기록이 있는 책·굿즈·서점은 지울 수 없어요.


-- 1. 표 --------------------------------------------------------------------

create table public.users (
  user_id        bigint generated always as identity primary key,
  auth_id        uuid not null unique references auth.users (id) on delete cascade, -- Supabase 로그인 계정
  nickname       varchar(50) not null unique,  -- 커뮤니티에 보이는 이름
  publisher_name varchar(100),                 -- 출판사·레이블 이름
  created_at     timestamptz not null default now()
);

-- 지금 로그인한 사람의 user_id. 책·굿즈·서점을 만들 때 user_id를 안 보내도 이걸로 채워요.
create function public.app_user_id() returns bigint
language sql stable security definer set search_path = ''
as $$
  select u.user_id from public.users u where u.auth_id = auth.uid()
$$;

create table public.books (
  book_id      bigint generated always as identity primary key,
  user_id      bigint not null default public.app_user_id() references public.users (user_id), -- 펴낸 사람
  title        varchar(200) not null,
  author       varchar(100),
  isbn         varchar(13),                                -- 없으면 비워요
  price        int not null default 0 check (price >= 0),  -- 정가(원)
  published_on date,                                       -- 처음 펴낸 날
  memo         text,
  created_at   timestamptz not null default now()
);

create table public.printings (
  printing_id bigint generated always as identity primary key,
  book_id     bigint not null references public.books (book_id) on delete cascade,
  edition     int not null default 1 check (edition > 0),      -- 판
  printing_no int not null default 1 check (printing_no > 0),  -- 쇄. 1이면 초쇄, 2 이상이면 재쇄
  trim_size   varchar(30),                                     -- 판형. 예: A5, 128×188
  quantity    int not null check (quantity > 0),               -- 인쇄 부수
  cost        int check (cost >= 0),                           -- 인쇄 비용(원)
  printed_on  date,
  memo        text,                                            -- 인쇄소, 종이 등
  unique (book_id, edition, printing_no)
);

create table public.goods (
  goods_id   bigint generated always as identity primary key,
  user_id    bigint not null default public.app_user_id() references public.users (user_id), -- 만든 사람
  name       varchar(200) not null,                         -- 예: 엽서, 스티커
  price      int not null default 0 check (price >= 0),     -- 판매가(원)
  quantity   int not null default 0 check (quantity >= 0),  -- 만든 수량. 더 만들면 더해요
  cost       int check (cost >= 0),                         -- 제작 비용 합계(원)
  memo       text,
  created_at timestamptz not null default now()
);

create table public.shops (
  shop_id     bigint generated always as identity primary key,
  user_id     bigint not null default public.app_user_id() references public.users (user_id), -- 등록한 사람
  name        varchar(100) not null,
  deal_type   varchar(10) not null default 'CONSIGN' check (deal_type in ('CONSIGN', 'CASH')), -- 기본 거래 방식. 위탁, 현매
  supply_rate numeric(5,2) check (supply_rate between 0 and 100),  -- 기본 공급률(%). 예: 65.00
  phone       varchar(30),
  memo        text,                                                -- 담당자, 정산일, 입고 조건 등
  created_at  timestamptz not null default now(),
  unique (user_id, name)
);

create table public.deliveries (
  delivery_id   bigint generated always as identity primary key,
  shop_id       bigint not null references public.shops (shop_id),
  book_id       bigint references public.books (book_id),   -- 책을 보내면 채워요
  goods_id      bigint references public.goods (goods_id),  -- 굿즈를 보내면 채워요
  delivery_type varchar(10) not null default 'IN' check (delivery_type in ('IN', 'RETURN')), -- 입고, 반품
  deal_type     varchar(10) not null check (deal_type in ('CONSIGN', 'CASH')),               -- 기본값은 서점 설정
  delivered_on  date not null,                              -- 보낸 날·돌려받은 날
  quantity      int not null check (quantity > 0),          -- 반품도 양수로 적어요
  supply_rate   numeric(5,2) check (supply_rate between 0 and 100), -- 이번에 적용한 공급률(%)
  paid_on       date,                                       -- 현매 입금일. 비어 있으면 입금 대기
  memo          text,
  created_at    timestamptz not null default now(),
  constraint deliveries_one_item check ((book_id is null) <> (goods_id is null))
);

create table public.settlements (
  settlement_id bigint generated always as identity primary key,
  shop_id       bigint not null references public.shops (shop_id),
  book_id       bigint references public.books (book_id),
  goods_id      bigint references public.goods (goods_id),
  period_start  date not null,
  period_end    date not null,
  sold_quantity int not null check (sold_quantity >= 0),  -- 서점에서 팔린 수량
  amount        int not null check (amount >= 0),         -- 정산 금액(원). 서점 정산서 기준
  paid_on       date,                                     -- 입금일. 비어 있으면 입금 대기
  memo          text,
  created_at    timestamptz not null default now(),
  constraint settlements_one_item check ((book_id is null) <> (goods_id is null)),
  constraint settlements_period check (period_start <= period_end)
);

create table public.stock_outs (
  stock_out_id bigint generated always as identity primary key,
  book_id      bigint references public.books (book_id),
  goods_id     bigint references public.goods (goods_id),
  out_type     varchar(10) not null default 'GIFT' check (out_type in ('SALE', 'GIFT', 'LOSS', 'ETC')), -- 직접 판매, 증정, 파손·분실, 기타
  out_on       date not null,
  quantity     int not null check (quantity > 0),               -- 양수로 적어요
  unit_price   int not null default 0 check (unit_price >= 0),  -- 직접 판매가(원). 증정·파손은 0
  channel      varchar(100),                                    -- 판매 경로. 예: 온라인 스토어, 텀블벅, 지인
  recipient    varchar(100),                                    -- 받은 사람·곳
  memo         text,
  created_at   timestamptz not null default now(),
  constraint stock_outs_one_item check ((book_id is null) <> (goods_id is null))
);

create table public.studios (
  studio_id  bigint generated always as identity primary key,
  name       varchar(100) not null,  -- 페어 부스 이름으로도 써요
  memo       text,
  created_at timestamptz not null default now()
);

create table public.studio_members (
  studio_member_id bigint generated always as identity primary key,
  studio_id        bigint not null references public.studios (studio_id) on delete cascade,
  user_id          bigint not null references public.users (user_id),
  role             varchar(10) not null default 'MEMBER' check (role in ('OWNER', 'MEMBER')), -- OWNER: 멤버 관리
  joined_at        timestamptz not null default now(),
  unique (studio_id, user_id)
);

create table public.fairs (
  fair_id     bigint generated always as identity primary key,
  user_id     bigint references public.users (user_id),      -- 혼자 나가면 채워요
  studio_id   bigint references public.studios (studio_id),  -- 작업실로 나가면 채워요
  name        varchar(100) not null,
  start_on    date not null,
  end_on      date,                                          -- 하루짜리면 비워요
  place       varchar(200),
  cost_amount int not null default 0 check (cost_amount >= 0), -- 비용 합계(원). 참가비·부스비·교통비 등
  memo        text,
  created_at  timestamptz not null default now(),
  constraint fairs_one_owner check ((user_id is null) <> (studio_id is null)),
  constraint fairs_period check (end_on is null or start_on <= end_on)
);

create table public.fair_books (
  fair_book_id     bigint generated always as identity primary key,
  fair_id          bigint not null references public.fairs (fair_id) on delete cascade,
  book_id          bigint not null references public.books (book_id),  -- 누구 책인지는 books.user_id로 알아요
  brought_quantity int not null default 0 check (brought_quantity >= 0),
  sold_quantity    int not null default 0 check (sold_quantity >= 0),
  unit_price       int not null check (unit_price >= 0),  -- 페어 판매가. 기본은 정가
  unique (fair_id, book_id)
);

create table public.fair_goods (
  fair_goods_id    bigint generated always as identity primary key,
  fair_id          bigint not null references public.fairs (fair_id) on delete cascade,
  goods_id         bigint not null references public.goods (goods_id),
  brought_quantity int not null default 0 check (brought_quantity >= 0),
  sold_quantity    int not null default 0 check (sold_quantity >= 0),
  unit_price       int not null check (unit_price >= 0),  -- 페어 판매가. 기본은 굿즈 판매가
  unique (fair_id, goods_id)
);

-- 연결 칸 색인 (PostgreSQL은 외래키에 색인을 자동으로 안 만들어요)
create index on public.books (user_id);
create index on public.goods (user_id);
create index on public.deliveries (shop_id);
create index on public.deliveries (book_id);
create index on public.deliveries (goods_id);
create index on public.settlements (shop_id);
create index on public.settlements (book_id);
create index on public.settlements (goods_id);
create index on public.stock_outs (book_id);
create index on public.stock_outs (goods_id);
create index on public.studio_members (user_id);
create index on public.fairs (user_id);
create index on public.fairs (studio_id);
create index on public.fair_books (book_id);
create index on public.fair_goods (goods_id);


-- 2. 권한 확인 함수 ---------------------------------------------------------
-- RLS 정책 안에서 써요. security definer라서 정책이 서로를 부르며 무한 반복되지 않아요.

create function public.my_studio_ids() returns setof bigint
language sql stable security definer set search_path = ''
as $$
  select m.studio_id from public.studio_members m where m.user_id = public.app_user_id()
$$;

-- 나와 같은 작업실에 있는 사람들(나 포함)
create function public.my_studio_mate_ids() returns setof bigint
language sql stable security definer set search_path = ''
as $$
  select m2.user_id
  from public.studio_members m1
  join public.studio_members m2 on m2.studio_id = m1.studio_id
  where m1.user_id = public.app_user_id()
$$;

create function public.is_studio_owner(p_studio_id bigint) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.studio_members m
    where m.studio_id = p_studio_id and m.user_id = public.app_user_id() and m.role = 'OWNER'
  )
$$;

create function public.owns_book(p_book_id bigint) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.books b where b.book_id = p_book_id and b.user_id = public.app_user_id())
$$;

create function public.owns_goods(p_goods_id bigint) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.goods g where g.goods_id = p_goods_id and g.user_id = public.app_user_id())
$$;

create function public.owns_shop(p_shop_id bigint) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.shops s where s.shop_id = p_shop_id and s.user_id = public.app_user_id())
$$;

create function public.can_see_fair(p_fair_id bigint) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.fairs f
    where f.fair_id = p_fair_id
      and (f.user_id = public.app_user_id() or f.studio_id in (select public.my_studio_ids()))
  )
$$;

-- 이 페어에 이 사람의 책·굿즈를 넣어도 되는지.
-- 혼자 나간 페어는 내 것만, 같이 나간 페어는 그 작업실 멤버 것만 넣을 수 있어요.
create function public.fair_accepts_owner(p_fair_id bigint, p_owner_id bigint) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.fairs f
    where f.fair_id = p_fair_id
      and (
        (f.user_id = public.app_user_id() and f.user_id = p_owner_id)
        or (
          f.studio_id in (select public.my_studio_ids())
          and exists (
            select 1 from public.studio_members m
            where m.studio_id = f.studio_id and m.user_id = p_owner_id
          )
        )
      )
  )
$$;


-- 3. RLS (누가 무엇을 보고 고칠 수 있나) ------------------------------------

alter table public.users          enable row level security;
alter table public.books          enable row level security;
alter table public.printings      enable row level security;
alter table public.goods          enable row level security;
alter table public.shops          enable row level security;
alter table public.deliveries     enable row level security;
alter table public.settlements    enable row level security;
alter table public.stock_outs     enable row level security;
alter table public.studios        enable row level security;
alter table public.studio_members enable row level security;
alter table public.fairs          enable row level security;
alter table public.fair_books     enable row level security;
alter table public.fair_goods     enable row level security;

-- 가입자: 닉네임·출판사 이름은 다른 가입자도 봐요(작업실 멤버 찾기). 고치는 건 나만. 만드는 건 가입할 때 자동.
create policy users_select on public.users for select to authenticated
  using (true);
create policy users_update on public.users for update to authenticated
  using (auth_id = (select auth.uid()))
  with check (auth_id = (select auth.uid()));

-- 책·굿즈: 내 것만 고쳐요. 같은 작업실 멤버는 볼 수만 있어요(같이 나간 페어에 넣으려고).
create policy books_own on public.books for all to authenticated
  using (user_id = (select public.app_user_id()))
  with check (user_id = (select public.app_user_id()));
create policy books_mates on public.books for select to authenticated
  using (user_id in (select public.my_studio_mate_ids()));

create policy goods_own on public.goods for all to authenticated
  using (user_id = (select public.app_user_id()))
  with check (user_id = (select public.app_user_id()));
create policy goods_mates on public.goods for select to authenticated
  using (user_id in (select public.my_studio_mate_ids()));

create policy printings_own on public.printings for all to authenticated
  using (public.owns_book(book_id))
  with check (public.owns_book(book_id));

-- 서점·입고·정산·내보내기: 나만 봐요. 입고·정산은 내 서점에 내 책·굿즈만 적을 수 있어요.
create policy shops_own on public.shops for all to authenticated
  using (user_id = (select public.app_user_id()))
  with check (user_id = (select public.app_user_id()));

create policy deliveries_own on public.deliveries for all to authenticated
  using (public.owns_shop(shop_id))
  with check (public.owns_shop(shop_id) and (public.owns_book(book_id) or public.owns_goods(goods_id)));

create policy settlements_own on public.settlements for all to authenticated
  using (public.owns_shop(shop_id))
  with check (public.owns_shop(shop_id) and (public.owns_book(book_id) or public.owns_goods(goods_id)));

create policy stock_outs_own on public.stock_outs for all to authenticated
  using (public.owns_book(book_id) or public.owns_goods(goods_id))
  with check (public.owns_book(book_id) or public.owns_goods(goods_id));

-- 작업실: 멤버만 봐요. 만들기는 create_studio()로 해요. 이름 고치기, 지우기, 멤버 넣고 빼기는 OWNER만.
create policy studios_select on public.studios for select to authenticated
  using (studio_id in (select public.my_studio_ids()));
create policy studios_update on public.studios for update to authenticated
  using (public.is_studio_owner(studio_id))
  with check (public.is_studio_owner(studio_id));
create policy studios_delete on public.studios for delete to authenticated
  using (public.is_studio_owner(studio_id));

create policy studio_members_select on public.studio_members for select to authenticated
  using (studio_id in (select public.my_studio_ids()));
create policy studio_members_insert on public.studio_members for insert to authenticated
  with check (public.is_studio_owner(studio_id));
create policy studio_members_update on public.studio_members for update to authenticated
  using (public.is_studio_owner(studio_id))
  with check (public.is_studio_owner(studio_id));
create policy studio_members_delete on public.studio_members for delete to authenticated
  using (public.is_studio_owner(studio_id) or user_id = (select public.app_user_id())); -- 내가 나가기도 돼요

-- 페어: 혼자 나간 페어는 나만, 같이 나간 페어는 작업실 멤버 모두가 보고 고쳐요.
create policy fairs_access on public.fairs for all to authenticated
  using (user_id = (select public.app_user_id()) or studio_id in (select public.my_studio_ids()))
  with check (user_id = (select public.app_user_id()) or studio_id in (select public.my_studio_ids()));

-- 페어 품목: 그 페어를 볼 수 있으면 봐요. 내 책·굿즈 줄은 작업실을 나가도 계속 보여요(재고 계산 때문에).
create policy fair_books_access on public.fair_books for all to authenticated
  using (public.can_see_fair(fair_id) or public.owns_book(book_id))
  with check (public.fair_accepts_owner(fair_id, (select b.user_id from public.books b where b.book_id = fair_books.book_id)));

create policy fair_goods_access on public.fair_goods for all to authenticated
  using (public.can_see_fair(fair_id) or public.owns_goods(goods_id))
  with check (public.fair_accepts_owner(fair_id, (select g.user_id from public.goods g where g.goods_id = fair_goods.goods_id)));


-- 4. 계산해서 보여 주는 보기(view) ------------------------------------------
-- security_invoker라서 보는 사람의 RLS가 그대로 적용돼요.

-- 책 재고 = 인쇄 부수 합계 − 서점 입고 + 반품 − 페어 판매 − 내보내기
create view public.v_book_stock with (security_invoker = true) as
select t.*, t.printed - t.shop_in + t.shop_return - t.fair_sold - t.stock_out as stock
from (
  select
    b.book_id,
    b.title,
    coalesce((select sum(p.quantity) from public.printings p where p.book_id = b.book_id), 0) as printed,
    coalesce((select sum(d.quantity) from public.deliveries d where d.book_id = b.book_id and d.delivery_type = 'IN'), 0) as shop_in,
    coalesce((select sum(d.quantity) from public.deliveries d where d.book_id = b.book_id and d.delivery_type = 'RETURN'), 0) as shop_return,
    coalesce((select sum(f.sold_quantity) from public.fair_books f where f.book_id = b.book_id), 0) as fair_sold,
    coalesce((select sum(s.quantity) from public.stock_outs s where s.book_id = b.book_id), 0) as stock_out
  from public.books b
  where b.user_id = public.app_user_id()
) t;

-- 굿즈 재고 = 만든 수량 − 서점 입고 + 반품 − 페어 판매 − 내보내기
create view public.v_goods_stock with (security_invoker = true) as
select t.*, t.made - t.shop_in + t.shop_return - t.fair_sold - t.stock_out as stock
from (
  select
    g.goods_id,
    g.name,
    g.quantity as made,
    coalesce((select sum(d.quantity) from public.deliveries d where d.goods_id = g.goods_id and d.delivery_type = 'IN'), 0) as shop_in,
    coalesce((select sum(d.quantity) from public.deliveries d where d.goods_id = g.goods_id and d.delivery_type = 'RETURN'), 0) as shop_return,
    coalesce((select sum(f.sold_quantity) from public.fair_goods f where f.goods_id = g.goods_id), 0) as fair_sold,
    coalesce((select sum(s.quantity) from public.stock_outs s where s.goods_id = g.goods_id), 0) as stock_out
  from public.goods g
  where g.user_id = public.app_user_id()
) t;

-- 서점 × 품목별 수량. 서점에 남은 위탁 수량 = 위탁 입고 − 반품 − 정산 판매 수량
create view public.v_shop_stock with (security_invoker = true) as
select
  x.shop_id,
  sh.name as shop_name,
  x.book_id,
  x.goods_id,
  coalesce(b.title, g.name) as item_name,
  sum(x.consign_in) as consign_in,
  sum(x.cash_in) as cash_in,
  sum(x.returned) as returned,
  sum(x.settled) as settled,
  sum(x.consign_in) - sum(x.returned) - sum(x.settled) as remaining
from (
  select shop_id, book_id, goods_id,
    case when delivery_type = 'IN' and deal_type = 'CONSIGN' then quantity else 0 end as consign_in,
    case when delivery_type = 'IN' and deal_type = 'CASH' then quantity else 0 end as cash_in,
    case when delivery_type = 'RETURN' then quantity else 0 end as returned,
    0 as settled
  from public.deliveries
  union all
  select shop_id, book_id, goods_id, 0, 0, 0, sold_quantity
  from public.settlements
) x
join public.shops sh on sh.shop_id = x.shop_id
left join public.books b on b.book_id = x.book_id
left join public.goods g on g.goods_id = x.goods_id
group by x.shop_id, sh.name, x.book_id, x.goods_id, b.title, g.name;

-- 입금 대기: 입금일 없는 위탁 정산 + 입금일 없는 현매 입고(수량 × 정가 × 공급률)
-- 공급률이 입고에도 서점에도 없으면 amount가 비어 있어요.
create view public.v_unpaid with (security_invoker = true) as
select
  'SETTLEMENT' as kind,
  st.settlement_id as source_id,
  st.shop_id,
  sh.name as shop_name,
  st.book_id,
  st.goods_id,
  coalesce(b.title, g.name) as item_name,
  st.period_end as base_on,
  st.amount
from public.settlements st
join public.shops sh on sh.shop_id = st.shop_id
left join public.books b on b.book_id = st.book_id
left join public.goods g on g.goods_id = st.goods_id
where st.paid_on is null
union all
select
  'CASH',
  d.delivery_id,
  d.shop_id,
  sh.name,
  d.book_id,
  d.goods_id,
  coalesce(b.title, g.name),
  d.delivered_on,
  round(d.quantity * coalesce(b.price, g.price) * coalesce(d.supply_rate, sh.supply_rate) / 100)::int
from public.deliveries d
join public.shops sh on sh.shop_id = d.shop_id
left join public.books b on b.book_id = d.book_id
left join public.goods g on g.goods_id = d.goods_id
where d.delivery_type = 'IN' and d.deal_type = 'CASH' and d.paid_on is null;


-- 5. 가입, 작업실 만들기 ----------------------------------------------------

-- Supabase Auth로 가입하면 users 줄을 자동으로 만들어요.
-- 이메일 가입: options.data.nickname으로 보낸 닉네임을 넣어요. 이미 있으면 가입이 실패해요.
-- 소셜 가입(카카오·구글): 카카오 닉네임이나 구글 이름을 넣고, 겹치면 뒤에 _숫자 4자리를 붙여요.
--   이름이 없으면 임시 닉네임(user_xxxxxxxxxx)을 넣어요.
-- (마이그레이션 social_login_nickname, 2026-12-04)
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_meta   jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_chosen text  := nullif(trim(v_meta ->> 'nickname'), '');  -- 이메일 가입 화면에서 직접 정한 닉네임
  v_base   text;
  v_name   text;
begin
  if v_chosen is not null then
    insert into public.users (auth_id, nickname) values (new.id, v_chosen);
    return new;
  end if;

  v_base := left(coalesce(
    nullif(trim(v_meta ->> 'name'), ''),
    nullif(trim(v_meta ->> 'full_name'), ''),
    nullif(trim(v_meta ->> 'user_name'), ''),
    'user_' || left(replace(new.id::text, '-', ''), 10)
  ), 40);
  v_name := v_base;
  for i in 1..10 loop
    begin
      insert into public.users (auth_id, nickname) values (new.id, v_name);
      return new;
    exception when unique_violation then
      v_name := v_base || '_' || lpad(floor(random() * 10000)::int::text, 4, '0');
    end;
  end loop;
  raise exception '닉네임을 정하지 못했어요: %', v_base;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 작업실을 만들고 나를 OWNER로 넣어요. 화면에서는 supabase.rpc('create_studio', { p_name: '...' })
create function public.create_studio(p_name text, p_memo text default null) returns bigint
language plpgsql security definer set search_path = ''
as $$
declare
  v_user_id   bigint := public.app_user_id();
  v_studio_id bigint;
begin
  if v_user_id is null then
    raise exception '로그인이 필요해요';
  end if;
  insert into public.studios (name, memo) values (p_name, p_memo) returning studio_id into v_studio_id;
  insert into public.studio_members (studio_id, user_id, role) values (v_studio_id, v_user_id, 'OWNER');
  return v_studio_id;
end;
$$;


-- 6. 접근 권한 --------------------------------------------------------------
-- 로그인한 사람(authenticated)만 쓰고, 로그인 안 한 사람(anon)은 아무것도 못 봐요.

revoke all on all tables in schema public from anon;
grant select, insert, update, delete on all tables in schema public to authenticated;

revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;

-- 트리거 함수는 화면에서 부를 일이 없어서 API(rpc)로 안 보이게 닫아요.
-- (새 Supabase 프로젝트에 원래 있는 rls_auto_enable()도 위 grant로 열리니, 있으면 같이 닫아요.)
revoke execute on function public.handle_new_user() from authenticated;
do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke execute on function public.rls_auto_enable() from authenticated;
  end if;
end;
$$;
