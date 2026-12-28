-- 興附亂鬥 × 興附校園
-- 在 Supabase SQL Editor 貼上整份後按 Run（可重複執行，不會動到玩家現有的金幣、勝場和造型）。

-- ============================================================
-- 一、故事模式金幣（第一次過關 30，之後每次 5）
-- ============================================================
create table if not exists public.xfb_story (
  user_id  uuid not null references public.xfb_profiles(id) on delete cascade,
  ch       text not null,
  clears   int  not null default 0,
  first_at timestamptz not null default now(),
  last_at  timestamptz not null default now(),
  primary key (user_id, ch)
);
create table if not exists public.xfb_story_run (
  user_id    uuid primary key references public.xfb_profiles(id) on delete cascade,
  ch         text not null,
  started_at timestamptz not null default now()
);
-- 開啟 RLS 且不給任何政策：玩家不能直接讀寫，只能透過下面兩個函式
alter table public.xfb_story     enable row level security;
alter table public.xfb_story_run enable row level security;
revoke all on public.xfb_story, public.xfb_story_run from anon, authenticated;

-- 章節順序
create or replace function public.xfb_story_no(p_ch text)
returns int language sql immutable as $$
  select array_position(array['guoshi','junbao','yingzhu','cangge','guangshun','shishi','xiaojie','zhizhi','chelsea','xiaohui','finale'], p_ch)
$$;

-- 開打：登記這一場
create or replace function public.xfb_story_start(p_ch text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if public.xfb_story_no(p_ch) is null then raise exception 'bad chapter'; end if;
  insert into public.xfb_story_run (user_id, ch, started_at) values (auth.uid(), p_ch, now())
  on conflict (user_id) do update set ch = excluded.ch, started_at = excluded.started_at;
end $$;

-- 過關：一場只能領一次，回傳這次拿到多少、是不是第一次、目前金幣
create or replace function public.xfb_story_clear(p_ch text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_no   int  := public.xfb_story_no(p_ch);
  v_run  public.xfb_story_run;
  v_n    int;
  v_got  int;
  v_coin int;
begin
  if v_user is null then raise exception 'not signed in'; end if;
  if v_no is null then raise exception 'bad chapter'; end if;

  -- 必須先開打過這一章，而且至少打了 15 秒
  delete from public.xfb_story_run where user_id = v_user and ch = p_ch returning * into v_run;
  if not found then raise exception 'no run'; end if;
  if v_run.started_at > now() - interval '15 seconds' then raise exception 'too fast'; end if;
  if v_run.started_at < now() - interval '2 hours' then raise exception 'run expired'; end if;

  -- 前一章要先過關（舊玩家看原本的解鎖紀錄）
  if v_no > 1 and not exists (select 1 from public.xfb_story s where s.user_id = v_user and public.xfb_story_no(s.ch) = v_no - 1)
     and not exists (select 1 from public.xfb_profiles p, unnest(p.unlocks) u where p.id = v_user and public.xfb_story_no(u) = v_no - 1) then
    raise exception 'chapter locked';
  end if;

  insert into public.xfb_story as s (user_id, ch, clears) values (v_user, p_ch, 1)
  on conflict (user_id, ch) do update set clears = s.clears + 1, last_at = now()
  returning clears into v_n;

  v_got := case when v_n = 1 then 30 else 5 end;
  update public.xfb_profiles set coins = coins + v_got where id = v_user returning coins into v_coin;
  return jsonb_build_object('got', v_got, 'first', v_n = 1, 'clears', v_n, 'coins', v_coin);
end $$;

revoke all on function public.xfb_story_start(text), public.xfb_story_clear(text) from public, anon;
grant execute on function public.xfb_story_start(text), public.xfb_story_clear(text) to authenticated;

-- 打輸：這一章還沒第一次過關的人，每場拿 5 金幣（過關後打輸就沒有）
create or replace function public.xfb_story_fail(p_ch text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_user uuid := auth.uid(); v_no int := public.xfb_story_no(p_ch); v_run public.xfb_story_run; v_un text[]; v_coin int; v_got int := 0;
begin
  if v_user is null then raise exception 'not signed in'; end if;
  if v_no is null then raise exception 'bad chapter'; end if;
  select unlocks, coins into v_un, v_coin from public.xfb_profiles where id = v_user for update;
  delete from public.xfb_story_run where user_id = v_user and ch = p_ch returning * into v_run;
  if not found then raise exception 'no run'; end if;
  if v_run.started_at > now() - interval '15 seconds' then raise exception 'too fast'; end if;
  if v_run.started_at < now() - interval '2 hours' then raise exception 'run expired'; end if;
  if v_no > 1 and not exists (select 1 from public.xfb_story s where s.user_id = v_user and public.xfb_story_no(s.ch) = v_no - 1)
     and not exists (select 1 from unnest(v_un) u where public.xfb_story_no(u) = v_no - 1) then raise exception 'chapter locked'; end if;
  if not (p_ch = any(coalesce(v_un, '{}'))) and not exists (select 1 from public.xfb_story s where s.user_id = v_user and s.ch = p_ch) then
    v_got := 5;
    update public.xfb_profiles set coins = coins + 5 where id = v_user returning coins into v_coin;
  end if;
  return jsonb_build_object('got', v_got, 'coins', v_coin);
end $$;
revoke all on function public.xfb_story_fail(text) from public, anon;
grant execute on function public.xfb_story_fail(text) to authenticated;

-- ============================================================
-- 二、興附校園（小鎮）
-- 價格、時間、骰子、午夜小販庫存全部由伺服器決定；手機只回報「做了什麼」
-- ============================================================
create table if not exists public.xfb_town (
  user_id uuid primary key references public.xfb_profiles(id) on delete cascade,
  s       jsonb not null,                      -- 小鎮狀態
  rooms   jsonb not null default '{}'::jsonb,  -- 房間佈置
  bid     text,                                -- 上一批動作的編號（斷線重送時不會重複扣款）
  res     jsonb,
  updated_at timestamptz not null default now()
);
create table if not exists public.xfb_town_item (
  id text primary key, price int not null, th text not null, who text, room text, pct int not null default 0
);
alter table public.xfb_town      enable row level security;
alter table public.xfb_town_item enable row level security;
revoke all on public.xfb_town, public.xfb_town_item from anon, authenticated;

insert into public.xfb_town_item (id, price, th, who, room, pct) values
  ('school1',30,'school',null,null,0),
  ('school2',40,'school',null,null,0),
  ('school3',50,'school',null,null,0),
  ('school4',40,'school',null,null,0),
  ('school5',30,'school',null,null,0),
  ('school6',30,'school',null,null,0),
  ('star1',120,'star',null,null,0),
  ('star2',140,'star',null,null,0),
  ('star3',190,'star',null,null,0),
  ('star4',140,'star',null,null,0),
  ('star5',100,'star',null,null,0),
  ('star6',110,'star',null,null,0),
  ('fire1',90,'fire',null,null,0),
  ('fire2',110,'fire',null,null,0),
  ('fire3',140,'fire',null,null,0),
  ('fire4',100,'fire',null,null,0),
  ('fire5',80,'fire',null,null,0),
  ('fire6',80,'fire',null,null,0),
  ('holy1',90,'holy',null,null,0),
  ('holy2',110,'holy',null,null,0),
  ('holy3',140,'holy',null,null,0),
  ('holy4',100,'holy',null,null,0),
  ('holy5',80,'holy',null,null,0),
  ('holy6',80,'holy',null,null,0),
  ('ocean1',90,'ocean',null,null,0),
  ('ocean2',110,'ocean',null,null,0),
  ('ocean3',140,'ocean',null,null,0),
  ('ocean4',100,'ocean',null,null,0),
  ('ocean5',80,'ocean',null,null,0),
  ('ocean6',80,'ocean',null,null,0),
  ('forest1',90,'forest',null,null,0),
  ('forest2',110,'forest',null,null,0),
  ('forest3',140,'forest',null,null,0),
  ('forest4',100,'forest',null,null,0),
  ('forest5',80,'forest',null,null,0),
  ('forest6',80,'forest',null,null,0),
  ('sweet1',90,'sweet',null,null,0),
  ('sweet2',110,'sweet',null,null,0),
  ('sweet3',140,'sweet',null,null,0),
  ('sweet4',100,'sweet',null,null,0),
  ('sweet5',80,'sweet',null,null,0),
  ('sweet6',80,'sweet',null,null,0),
  ('ice1',90,'ice',null,null,0),
  ('ice2',110,'ice',null,null,0),
  ('ice3',140,'ice',null,null,0),
  ('ice4',100,'ice',null,null,0),
  ('ice5',80,'ice',null,null,0),
  ('ice6',80,'ice',null,null,0),
  ('fog1',90,'fog',null,null,0),
  ('fog2',110,'fog',null,null,0),
  ('fog3',140,'fog',null,null,0),
  ('fog4',100,'fog',null,null,0),
  ('fog5',80,'fog',null,null,0),
  ('fog6',80,'fog',null,null,0),
  ('game1',90,'game',null,null,0),
  ('game2',110,'game',null,null,0),
  ('game3',140,'game',null,null,0),
  ('game4',100,'game',null,null,0),
  ('game5',80,'game',null,null,0),
  ('game6',80,'game',null,null,0),
  ('school7',40,'school',null,null,0),
  ('school8',50,'school',null,null,0),
  ('star7',320,'star',null,null,0),
  ('star8',240,'star',null,null,0),
  ('fire7',240,'fire',null,null,0),
  ('fire8',170,'fire',null,null,0),
  ('holy7',250,'holy',null,null,0),
  ('holy8',150,'holy',null,null,0),
  ('ocean7',240,'ocean',null,null,0),
  ('ocean8',250,'ocean',null,null,0),
  ('forest7',230,'forest',null,null,0),
  ('forest8',150,'forest',null,null,0),
  ('sweet7',250,'sweet',null,null,0),
  ('sweet8',190,'sweet',null,null,0),
  ('ice7',250,'ice',null,null,0),
  ('ice8',120,'ice',null,null,0),
  ('fog7',220,'fog',null,null,0),
  ('fog8',130,'fog',null,null,0),
  ('game7',230,'game',null,null,0),
  ('game8',220,'game',null,null,0),
  ('t_mao1',170,'tch','maoniang',null,0),
  ('t_mao2',100,'tch','maoniang',null,0),
  ('t_guo1',170,'tch','guoshi',null,0),
  ('t_guo2',110,'tch','guoshi',null,0),
  ('t_jun1',110,'tch','junbao',null,0),
  ('t_jun2',120,'tch','junbao',null,0),
  ('t_yin1',180,'tch','yingzhu',null,0),
  ('t_yin2',130,'tch','yingzhu',null,0),
  ('t_can1',190,'tch','cangge',null,0),
  ('t_can2',80,'tch','cangge',null,0),
  ('t_gua1',160,'tch','guangshun',null,0),
  ('t_gua2',120,'tch','guangshun',null,0),
  ('t_shi1',110,'tch','shishi',null,0),
  ('t_shi2',80,'tch','shishi',null,0),
  ('t_xia1',90,'tch','xiaojie',null,0),
  ('t_xia2',190,'tch','xiaojie',null,0),
  ('t_zhi1',260,'tch','zhizhi',null,0),
  ('t_zhi2',80,'tch','zhizhi',null,0),
  ('t_che1',200,'tch','chelsea',null,0),
  ('t_che2',80,'tch','chelsea',null,0),
  ('t_hui1',150,'tch','xiaohui',null,0),
  ('t_hui2',70,'tch','xiaohui',null,0),
  ('t_qi1',140,'tch','xiaoqi',null,0),
  ('t_qi2',80,'tch','xiaoqi',null,0),
  ('t_che3',110,'tch','chengcheng',null,0),
  ('t_che4',120,'tch','chengcheng',null,0),
  ('t_tim1',170,'tch','tim',null,0),
  ('t_tim2',80,'tch','tim',null,0),
  ('t_sha1',190,'tch','shadow',null,0),
  ('t_sha2',150,'tch','shadow',null,0),
  ('e_map1',60,'eff',null,'map',15),
  ('e_map2',110,'eff',null,'map',20),
  ('e_map3',200,'eff',null,'map',35),
  ('e_shop1',60,'eff',null,'shop',15),
  ('e_shop2',110,'eff',null,'shop',20),
  ('e_shop3',200,'eff',null,'shop',35),
  ('e_lib1',60,'eff',null,'lib',15),
  ('e_lib2',110,'eff',null,'lib',20),
  ('e_lib3',200,'eff',null,'lib',35),
  ('e_radio1',60,'eff',null,'radio',15),
  ('e_radio2',110,'eff',null,'radio',20),
  ('e_radio3',200,'eff',null,'radio',35),
  ('e_mkt1',60,'eff',null,'mkt',15),
  ('e_mkt2',110,'eff',null,'mkt',20),
  ('e_mkt3',200,'eff',null,'mkt',35),
  ('e_lab1',60,'eff',null,'lab',15),
  ('e_lab2',110,'eff',null,'lab',20),
  ('e_lab3',200,'eff',null,'lab',35),
  ('e_music1',60,'eff',null,'music',15),
  ('e_music2',110,'eff',null,'music',20),
  ('e_music3',200,'eff',null,'music',35),
  ('e_cafe1',60,'eff',null,'cafe',15),
  ('e_cafe2',110,'eff',null,'cafe',20),
  ('e_cafe3',200,'eff',null,'cafe',35),
  ('e_nurse1',60,'eff',null,'nurse',15),
  ('e_nurse2',110,'eff',null,'nurse',20),
  ('e_nurse3',200,'eff',null,'nurse',35),
  ('e_gym1',60,'eff',null,'gym',15),
  ('e_gym2',110,'eff',null,'gym',20),
  ('e_gym3',200,'eff',null,'gym',35),
  ('e_coop1',60,'eff',null,'coop',15),
  ('e_coop2',110,'eff',null,'coop',20),
  ('e_coop3',200,'eff',null,'coop',35),
  ('school_w',90,'paint','#w',null,0),
  ('school_f',80,'paint','#f',null,0),
  ('star_w',120,'star','#w',null,0),
  ('star_f',100,'star','#f',null,0),
  ('fire_w',90,'paint','#w',null,0),
  ('fire_f',80,'paint','#f',null,0),
  ('holy_w',90,'paint','#w',null,0),
  ('holy_f',80,'paint','#f',null,0),
  ('ocean_w',90,'paint','#w',null,0),
  ('ocean_f',80,'paint','#f',null,0),
  ('forest_w',90,'paint','#w',null,0),
  ('forest_f',80,'paint','#f',null,0),
  ('sweet_w',90,'paint','#w',null,0),
  ('sweet_f',80,'paint','#f',null,0),
  ('ice_w',90,'paint','#w',null,0),
  ('ice_f',80,'paint','#f',null,0),
  ('fog_w',90,'paint','#w',null,0),
  ('fog_f',80,'paint','#f',null,0),
  ('game_w',90,'paint','#w',null,0),
  ('game_f',80,'paint','#f',null,0)
on conflict (id) do update set price = excluded.price, th = excluded.th, who = excluded.who, room = excluded.room, pct = excluded.pct;

create or replace function public.xfb_town_cfg() returns jsonb language sql immutable as $$ select '{"cost":{"farm":[0,150,400],"map":[80,200,480],"shop":[100,240,560],"lib":[120,260,600],"radio":[140,300,680],"gym":[160,340,760],"coop":[160,340,760],"mkt":[200,420,900],"lab":[220,460,980],"music":[220,460,980],"cafe":[250,520,1080],"track":[260,540,1120],"nurse":[280,580,1200],"roof":[600]},"who":{"farm":"xiaoqi","map":"guoshi","shop":"junbao","lib":"yingzhu","radio":"cangge","gym":"guangshun","coop":"chengcheng","mkt":"shishi","lab":"xiaojie","music":"zhizhi","cafe":"chelsea","track":"tim","nurse":"xiaohui","roof":"shadow"},"work":{"farm":"maoniang","map":"guoshi","shop":"junbao","lib":"yingzhu","radio":"cangge","gym":"guangshun","coop":"chengcheng","mkt":"shishi","lab":"xiaojie","music":"zhizhi","cafe":"chelsea","track":"tim","nurse":"xiaohui"},"indoor":{"map":1,"shop":1,"lib":1,"radio":1,"mkt":1,"lab":1,"music":1,"cafe":1,"nurse":1,"roof":1,"gym":1,"coop":1,"d_guoshi":1,"d_junbao":1,"d_yingzhu":1,"d_cangge":1,"d_guangshun":1,"d_shishi":1,"d_xiaojie":1,"d_zhizhi":1,"d_chelsea":1,"d_xiaohui":1,"d_xiaoqi":1,"d_chengcheng":1,"d_tim":1,"d_maoniang":1,"d_shadow":1},"crop":{"cab":[600000,1,0],"tom":[1800000,3,2],"yam":[7200000,8,2],"pum":[14400000,14,3]},"seed":{"sr":[1800000,16,10],"ss":[3600000,33,20],"sg":[7200000,64,40],"sw":[14400000,120,75],"sp":[21600000,195,120],"sd":[36000000,325,200]},"rec":{"xiaoqi":300,"chengcheng":450,"tim":600},"ch":{"maoniang":0,"guoshi":1,"junbao":2,"yingzhu":3,"cangge":4,"guangshun":5,"shishi":6,"xiaojie":7,"zhizhi":8,"chelsea":9,"xiaohui":10,"shadow":11},"jt":[900000,3600000,10800000],"jp":[2,5,12],"need":[0,3,6]}'::jsonb $$;

-- 故事進度：從第一章開始連續過關到第幾章
create or replace function public.xfb_town_ch(p_unlocks text[]) returns int language plpgsql immutable set search_path = public as $$
declare k text; n int := 0;
begin
  foreach k in array array['guoshi','junbao','yingzhu','cangge','guangshun','shishi','xiaojie','zhizhi','chelsea','xiaohui','finale'] loop
    exit when not (k = any(coalesce(p_unlocks, '{}')));
    n := n + 1;
  end loop;
  return n;
end $$;

create or replace function public.xfb_town_has(s jsonb, p_ch int, p_who text) returns boolean language sql immutable set search_path = public as $$
  select case when xfb_town_cfg()->'rec' ? p_who then coalesce(s->'rec' ? p_who, false)
              else p_ch >= coalesce((xfb_town_cfg()->'ch'->>p_who)::int, 99) end
$$;

create or replace function public.xfb_town_lv(s jsonb, p_id text) returns int language sql immutable as $$
  select coalesce((s->'lv'->>p_id)::int, 0)
$$;

-- 一格作物要長多久（毫秒）
create or replace function public.xfb_town_grow(s jsonb, p_crop text) returns numeric language sql immutable set search_path = public as $$
  select coalesce(xfb_town_cfg()->'crop'->p_crop->>0, xfb_town_cfg()->'seed'->p_crop->>0)::numeric * (1 - .1 * xfb_town_lv(s, 'lab'))
$$;

-- 把時間推進到 p_t：作物長大、工作前進
create or replace function public.xfb_town_adv(s jsonb, p_t bigint) returns jsonb language plpgsql immutable set search_path = public as $$
declare t0 bigint := (s->>'t')::bigint; bo bigint := coalesce((s->>'boost')::bigint, 0); eff numeric; dt numeric; i int; p jsonb; k text; j jsonb; g numeric;
begin
  if p_t <= t0 then return s; end if;
  dt := p_t - t0; eff := dt + greatest(0, least(p_t, bo) - t0);
  for i in 0 .. jsonb_array_length(s->'plots') - 1 loop
    p := s->'plots'->i;
    if jsonb_typeof(p) = 'array' and (p->>1)::numeric < 1 then
      g := least(1, (p->>1)::numeric + eff / xfb_town_grow(s, p->>0));
      s := jsonb_set(s, array['plots', i::text, '1'], to_jsonb(round(g, 10)));
    end if;
  end loop;
  for k, j in select * from jsonb_each(s->'job') loop
    if (j->>'t')::numeric < (j->>'d')::numeric then
      s := jsonb_set(s, array['job', k, 't'], to_jsonb(least((j->>'d')::numeric, (j->>'t')::numeric + dt)));
    end if;
  end loop;
  return jsonb_set(s, '{t}', to_jsonb(p_t));
end $$;

-- 午夜小販補貨：每樣判定 5 次，越貴越難補到
create or replace function public.xfb_town_roll(p_v numeric, p_k numeric) returns int language sql volatile as $$
  select count(*)::int from generate_series(1, 5) where random() < least(.6, p_k / p_v)
$$;
create or replace function public.xfb_town_stock(s jsonb, p_t bigint) returns jsonb language plpgsql volatile set search_path = public as $$
declare n bigint := p_t / 1200000; o jsonb := '{}'; k text; v jsonb; r record; c int; tot int := 0;
begin
  if p_t % 1200000 < 600000 or coalesce((s->'vend'->>'i')::bigint, -1) = n then return s; end if;
  for k, v in select * from jsonb_each(xfb_town_cfg()->'seed') loop
    c := xfb_town_roll((v->>1)::numeric + (v->>2)::numeric, 5.5); tot := tot + c; o := o || jsonb_build_object(k, c);
  end loop;
  if tot = 0 then o := o || '{"sr":1}'; end if;
  for r in select * from xfb_town_item where th = 'star' loop
    c := case when r.who in ('#w','#f') then case when s->'paint' ? r.id then 0 else least(1, xfb_town_roll(r.price, 21)) end
              else xfb_town_roll(r.price, 21) end;
    o := o || jsonb_build_object(r.id, c);
  end loop;
  return s || jsonb_build_object('vend', jsonb_build_object('i', n, 's', o));
end $$;

-- 檢查並整理一間房間的佈置；不合格回傳 null
create or replace function public.xfb_town_room(s jsonb, p_rooms jsonb, p_id text, r jsonb) returns jsonb language plpgsql stable set search_path = public as $$
declare it jsonb;
begin
  if jsonb_typeof(r->'it') is distinct from 'array' or jsonb_array_length(r->'it') > 60 then return null; end if;
  if (r->>'w') is null or (r->>'f') is null
     or not (r->>'w' = 'plain' or s->'paint' ? ((r->>'w') || '_w')) or not (r->>'f' = 'plain' or s->'paint' ? ((r->>'f') || '_f')) then return null; end if;
  if exists (select 1 from jsonb_array_elements(r->'it') e where jsonb_typeof(e->'x') is distinct from 'number' or jsonb_typeof(e->'y') is distinct from 'number'
      or (e->>'x')::numeric not between -200 and 1000 or (e->>'y')::numeric not between -200 and 600
      or (e->>'id') is null or not (e->>'id' ~ '^b_[a-z0-9]{1,12}$' or exists (select 1 from xfb_town_item i where i.id = e->>'id'))) then return null; end if;
  -- 擺出來的數量不能超過買過的數量
  if exists (
    select 1 from (
      select e->>'id' id, count(*) n from (
        select jsonb_array_elements(r->'it') e
        union all
        select jsonb_array_elements(q.value->'it') from jsonb_each(p_rooms) q where q.key <> p_id) z
      where e->>'id' not like 'b\_%' group by 1) c
    where c.n > coalesce((s->'inv'->>c.id)::int, 0)
      and c.id in (select e->>'id' from jsonb_array_elements(r->'it') e)) then return null; end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', e->>'id', 'x', round((e->>'x')::numeric, 1), 'y', round((e->>'y')::numeric, 1),
           'f', case when e->>'f' = '-1' then -1 else 1 end) order by o), '[]'::jsonb)
    into it from jsonb_array_elements(r->'it') with ordinality q(e, o);
  return jsonb_build_object('w', r->>'w', 'f', r->>'f', 'it', it);
end $$;

-- 主函式：一次送一批動作，回傳最新狀態
create or replace function public.xfb_town_act(p_ops jsonb default '[]', p_bid text default null, p_full boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  u uuid := auth.uid(); cfg jsonb := xfb_town_cfg();
  now_ms bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
  v_s jsonb; v_rooms jsonb; o_bid text; o_res jsonb; coin int; coin0 int; ch int; fresh boolean := false;
  op jsonb; a text; v_id text; t bigint; i int; n int; p numeric; l int; k int; w text; e numeric; day int;
  v jsonb; it xfb_town_item; errs jsonb := '[]'; dice jsonb := '[]'; r jsonb; ok boolean;
begin
  if u is null then raise exception 'not signed in'; end if;
  if jsonb_typeof(p_ops) <> 'array' or jsonb_array_length(p_ops) > 80 or pg_column_size(p_ops) > 60000 then raise exception 'bad ops'; end if;
  select coins, xfb_town_ch(unlocks) into coin, ch from xfb_profiles where xfb_profiles.id = u for update;
  if not found then raise exception 'no profile'; end if;
  coin0 := coin;
  select x.s, x.rooms, x.bid, x.res into v_s, v_rooms, o_bid, o_res from xfb_town x where x.user_id = u;
  if not found then
    -- 第一次進小鎮：送 60 金幣開鎮
    v_s := jsonb_build_object('t', now_ms, 'lv', '{"farm":1}'::jsonb, 'rec', '{}'::jsonb, 'job', '{}'::jsonb, 'plots', '[0,0,0,0]'::jsonb,
         'seed', '{}'::jsonb, 'inv', '{}'::jsonb, 'paint', '{}'::jsonb, 'boost', 0, 'notes', 0, 'nday', 0);
    v_rooms := '{}'; coin := coin + 60; fresh := true;
    insert into xfb_town (user_id, s) values (u, v_s);
  end if;

  if p_bid is not null and p_bid = o_bid then
    errs := coalesce(o_res->'err', '[]'); dice := coalesce(o_res->'dice', '[]');   -- 這批已經處理過
  else
  for op in select value from jsonb_array_elements(p_ops) loop
    a := op->>'a'; v_id := op->>'id'; ok := false;
    t := greatest((v_s->>'t')::bigint, now_ms - greatest(0, least(20000, coalesce((op->>'ago')::numeric, 0)))::bigint);
    v_s := xfb_town_stock(xfb_town_adv(v_s, t), t);

    if a = 'up' and cfg->'cost' ? v_id then                                   -- 建設、升級
      l := xfb_town_lv(v_s, v_id); p := (cfg->'cost'->v_id->>l)::int;
      if p is not null and (v_id = 'farm' or xfb_town_has(v_s, ch, cfg->'who'->>v_id)) and coin >= p then
        coin := coin - p; v_s := jsonb_set(v_s, array['lv', v_id], to_jsonb(l + 1)); ok := true;
        if v_id = 'map' then
          while jsonb_array_length(v_s->'plots') < 4 + 2 * (l + 1) loop v_s := jsonb_set(v_s, '{plots}', (v_s->'plots') || '[0]'::jsonb); end loop;
        end if;
      end if;

    elsif a = 'rec' and cfg->'rec' ? v_id then                                -- 招募
      p := (cfg->'rec'->>v_id)::int;
      if not (v_s->'rec' ? v_id) and coin >= p then coin := coin - p; v_s := jsonb_set(v_s, array['rec', v_id], '1'); ok := true; end if;

    elsif a = 'buy' then                                                    -- 家具行
      select * into it from xfb_town_item x where x.id = op->>'id' and x.th <> 'star';
      if found and coin >= it.price then
        if it.th = 'paint' then
          if not (v_s->'paint' ? v_id) then coin := coin - it.price; v_s := jsonb_set(v_s, array['paint', v_id], '1'); ok := true; end if;
        elsif it.who is null or xfb_town_has(v_s, ch, it.who) then
          n := coalesce((v_s->'inv'->>v_id)::int, 0);
          if n < 200 then coin := coin - it.price; v_s := jsonb_set(v_s, array['inv', v_id], to_jsonb(n + 1)); ok := true; end if;
        end if;
      end if;

    elsif a = 'vb' then                                                     -- 午夜小販
      n := coalesce((v_s->'vend'->'s'->>v_id)::int, 0);
      if t % 1200000 >= 600000 and (v_s->'vend'->>'i')::bigint = t / 1200000 and n > 0 then
        if cfg->'seed' ? v_id then
          p := (cfg->'seed'->v_id->>2)::int;
          if coin >= p then coin := coin - p; v_s := jsonb_set(v_s, array['seed', v_id], to_jsonb(coalesce((v_s->'seed'->>v_id)::int, 0) + 1)); ok := true; end if;
        else
          select * into it from xfb_town_item x where x.id = op->>'id' and x.th = 'star';
          if found and coin >= it.price then
            if it.who in ('#w','#f') then
              if not (v_s->'paint' ? v_id) then coin := coin - it.price; v_s := jsonb_set(v_s, array['paint', v_id], '1'); ok := true; end if;
            else coin := coin - it.price; v_s := jsonb_set(v_s, array['inv', v_id], to_jsonb(coalesce((v_s->'inv'->>v_id)::int, 0) + 1)); ok := true; end if;
          end if;
        end if;
        if ok then v_s := jsonb_set(v_s, array['vend', 's', v_id], to_jsonb(n - 1)); end if;
      end if;

    elsif a = 'pl' then                                                     -- 種下
      i := (op->>'i')::int; w := op->>'c';
      if i between 0 and jsonb_array_length(v_s->'plots') - 1 and jsonb_typeof(v_s->'plots'->i) <> 'array' then
        if cfg->'crop' ? w and xfb_town_lv(v_s, 'farm') >= (cfg->'crop'->w->>2)::int then ok := true;
        elsif cfg->'seed' ? w and coalesce((v_s->'seed'->>w)::int, 0) > 0 then
          v_s := jsonb_set(v_s, array['seed', w], to_jsonb((v_s->'seed'->>w)::int - 1)); ok := true;
        end if;
        if ok then v_s := jsonb_set(v_s, array['plots', i::text], jsonb_build_array(w, 0)); end if;
      end if;

    elsif a = 'hv' then                                                     -- 收成
      i := (op->>'i')::int;
      v := case when i between 0 and jsonb_array_length(v_s->'plots') - 1 then v_s->'plots'->i end;
      if jsonb_typeof(v) = 'array' and (v->>1)::numeric >= 1 - 3000 / xfb_town_grow(v_s, v->>0) then
        w := v->>0; ok := true;
        if cfg->'crop' ? w then
          p := (cfg->'crop'->w->>1)::int; l := xfb_town_lv(v_s, 'mkt');
          if l > 0 and w = (array['cab','tom','yam','pum'])[((t + 28800000) / 86400000 % 4)::int + 1] then p := ceil(p * (1 + .2 * l)); end if;
          l := xfb_town_lv(v_s, 'shop');
          if l > 0 and random() < 1.0 / 6 then dice := dice || jsonb_build_object('i', i, 'add', p * l); p := p * (1 + l); end if;
        else p := (cfg->'seed'->w->>1)::int; end if;
        coin := coin + p::int; v_s := jsonb_set(v_s, array['plots', i::text], '0');
      end if;

    elsif a = 'job' and cfg->'work' ? v_id then                               -- 派工作
      k := (op->>'k')::int; w := cfg->'work'->>v_id; l := xfb_town_lv(v_s, v_id);
      if k between 0 and 2 and l > 0 and xfb_town_has(v_s, ch, w) and not (v_s->'job' ? v_id) then
        r := coalesce(v_rooms->v_id->'it', '[]');
        if cfg->'indoor' ? v_id then
          select count(*) into n from jsonb_array_elements(r) x where x->>'id' not like 'b\_%';
          ok := n >= (cfg->'need'->>k)::int;
        else ok := l >= k + 1 or k = 0; end if;
        if ok then
          select coalesce(sum(q.pct), 0) into e from (
            select distinct m.id, case when m.room = op->>'id' then m.pct when m.who = w then 5 else 0 end pct
              from jsonb_array_elements(r) x join xfb_town_item m on m.id = x->>'id') q;
          v_s := jsonb_set(v_s, array['job', v_id], jsonb_build_object('k', k, 't', 0,
                 'd', (cfg->'jt'->>k)::numeric * (1 - .05 * xfb_town_lv(v_s, 'nurse')),
                 'p', round((cfg->'jp'->>k)::numeric * (100 + 10 * (l - 1) + e) / 100)));
        end if;
      end if;

    elsif a = 'get' then                                                    -- 領工資
      v := v_s->'job'->v_id;
      if v is not null and (v->>'t')::numeric >= (v->>'d')::numeric - 3000 then
        coin := coin + (v->>'p')::int; v_s := jsonb_set(v_s, '{job}', (v_s->'job') - v_id); ok := true;
      end if;

    elsif a = 'bc' then                                                     -- 蒼哥廣播
      l := xfb_town_lv(v_s, 'radio');
      if l > 0 and (v_s->>'boost')::bigint <= t then v_s := jsonb_set(v_s, '{boost}', to_jsonb(t + (array[5,10,20])[l] * 60000)); ok := true; end if;

    elsif a = 'note' then                                                   -- 讀紙條
      day := (t + 28800000) / 86400000; n := (v_s->>'nday')::int; if n / 10 <> day then n := day * 10; end if;
      if n % 10 < xfb_town_lv(v_s, 'lib') and (v_s->>'notes')::int < 9 then
        v_s := v_s || jsonb_build_object('nday', n + 1, 'notes', (v_s->>'notes')::int + 1); ok := true;
      end if;

    elsif a = 'rm' and cfg->'indoor' ? v_id then                              -- 儲存佈置
      if (v_id like 'd\_%' and xfb_town_has(v_s, ch, substr(v_id, 3))) or xfb_town_lv(v_s, v_id) > 0 then
        r := xfb_town_room(v_s, v_rooms, v_id, op->'r');
        if r is not null then v_rooms := v_rooms || jsonb_build_object(v_id, r); ok := true; end if;
      end if;
    end if;
    if not ok then errs := errs || to_jsonb(coalesce(a, '?')); end if;
  end loop;
  end if;

  v_s := xfb_town_stock(xfb_town_adv(v_s, now_ms), now_ms);
  update xfb_town x set s = v_s, rooms = v_rooms, bid = coalesce(p_bid, x.bid),
         res = case when p_bid is null then x.res else jsonb_build_object('err', errs, 'dice', dice) end, updated_at = now() where x.user_id = u;
  if coin <> coin0 then update xfb_profiles set coins = coin where xfb_profiles.id = u; end if;
  return jsonb_build_object('now', now_ms, 'coins', coin, 'ch', ch, 's', v_s, 'err', errs, 'dice', dice, 'fresh', fresh)
         || case when p_full or jsonb_array_length(errs) > 0 then jsonb_build_object('rooms', v_rooms) else '{}'::jsonb end;
end $$;

revoke all on function public.xfb_town_act(jsonb, text, boolean) from public, anon;
grant execute on function public.xfb_town_act(jsonb, text, boolean) to authenticated;
do $$ declare f record; begin   -- 內部小工具不開放給玩家直接呼叫
  for f in select oid::regprocedure sig from pg_proc where pronamespace = 'public'::regnamespace and proname like 'xfb\_town\_%' and proname <> 'xfb_town_act' loop
    execute 'revoke all on function ' || f.sig || ' from public, anon, authenticated';
  end loop; end $$;

-- ============================================================
-- 三、連線對戰贏一場 5 → 20 金幣；商店常駐商品價格 ×4（聖誕限定到 1/1 前維持原價）
-- ============================================================
do $$ declare d text := pg_get_functiondef('public.xfb_claim_match(uuid)'::regprocedure); begin
  if d like '%then 5 else 0%' then execute replace(d, 'then 5 else 0', 'then 20 else 0');
  elsif d not like '%then 20 else 0%' then raise exception 'xfb_claim_match 內容和預期不同，請先檢查'; end if;
end $$;

create or replace function public.xfb_item_price(p_item text)
returns integer language sql stable as $function$
select case
  when p_item in ('skin:xmas','skin:elf','fx:snow','title:聖誕老人','title:麋鹿魯道夫','ncol:xmas','emote:gift') then
    case when now() < timestamptz '2027-01-02 00:00:00+08' then
      case p_item when 'skin:xmas' then 200 when 'skin:elf' then 150 when 'fx:snow' then 200
        when 'title:聖誕老人' then 100 when 'title:麋鹿魯道夫' then 100 when 'ncol:xmas' then 150 when 'emote:gift' then 150 end
    end
  else case p_item when 'skin:gold' then 1200 when 'skin:ice' then 600 when 'skin:shadow' then 600 when 'skin:sakura' then 600 when 'fx:fire' then 800 when 'fx:bolt' then 800 when 'fx:petal' then 600 when 'fx:coin' then 1000 when 'title:地理大師' then 320 when 'title:Bao粉' then 320 when 'title:作文高手' then 320 when 'title:公民之光' then 320 when 'title:體育健將' then 320 when 'title:經濟學人' then 320 when 'title:貓奴' then 480 when 'title:興附傳說' then 800 when 'ncol:gold' then 400 when 'ncol:pink' then 400 when 'ncol:cyan' then 400 when 'ncol:red' then 400 when 'ncol:rainbow' then 1200 when 'emote:67' then 600 when 'emote:thumb' then 400 when 'emote:dance' then 600 when 'emote:taunt' then 600 end
end $function$;

select (select count(*) from public.xfb_town_item) as town_items,
       public.xfb_item_price('skin:gold') as gold, public.xfb_item_price('skin:xmas') as xmas,
       pg_get_functiondef('public.xfb_claim_match(uuid)'::regprocedure) like '%then 20 else 0%' as win20,
       (select count(*) || ' / ' || sum(coins) from public.xfb_profiles) as players_coins;
