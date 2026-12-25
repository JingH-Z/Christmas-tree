create sequence public.tree_rev;
create table public.leaves(
 id uuid primary key, author text not null, nick text, lines jsonb, color int,
 created timestamptz default now(), pos bigint, rev bigint unique, gone boolean default false
);
alter table public.leaves enable row level security;
revoke all on public.leaves from public, anon, authenticated;
grant select on public.leaves to anon, authenticated;
create policy view_tree on public.leaves for select using(true);
create function public.hang(k text, item uuid, n text, words jsonb, tint int, expected bigint)
returns public.leaves language plpgsql security definer set search_path = pg_catalog as $$
declare
 a text := encode(sha256(convert_to(k,'UTF8')),'hex');
 r public.leaves;
 v bigint;
begin
 if k is null or k !~ '^[a-f0-9]{64}$' or expected is null then raise exception 'invalid'; end if;
 perform pg_advisory_xact_lock(262512);
 select * into r from public.leaves where id=item;
 if found then
   if r.author<>a then raise exception 'denied'; end if;
   if (r.gone and words is null) or (not r.gone and r.lines=words and r.color=tint and r.nick=n) then return r; end if;
   if r.gone or expected<>r.rev then raise exception 'changed'; end if;
 elsif expected<>0 or words is null then raise exception 'missing';
 end if;
 v:=nextval('public.tree_rev');
 if words is null then
   update public.leaves set gone=true,nick=null,lines=null,color=null,rev=v where id=item returning * into r;
 else
   if n is null or length(trim(n)) not between 1 and 16 or length(n)>16 or tint is null or tint not between 0 and 4
    or jsonb_array_length(words)<>13 or exists (
      select from jsonb_array_elements(words) with ordinality t(x,i)
      where jsonb_typeof(x)<>'string' or length(x#>>'{}')<>case when i<=10 then i else 4 end or (x#>>'{}') !~ '[^[:space:]]'
    ) then raise exception 'invalid'; end if;
   insert into public.leaves(id,author,nick,lines,color,pos,rev) values(item,a,n,words,tint,v,v)
   on conflict(id) do update set nick=n,lines=words,color=tint,rev=v returning * into r;
 end if;
 return r;
end $$;
revoke all on function public.hang from public;
grant execute on function public.hang to anon, authenticated;
alter publication supabase_realtime add table public.leaves;
