-- 06/12/2026 · Classe ABC e perfis descontinuados (aba "abc" do link do cliente) · primeira empresa: Guaporé Vidros (gb)
create table if not exists public.abc_itens(
  empresa_id text not null, cod text not null, base text, material text,
  est numeric, peso_barra numeric, foto text, ord int,
  classe text check (classe in ('A','B','C')), descont boolean not null default false,
  por text, atualizado timestamptz default now(), primary key(empresa_id,cod));
create table if not exists public.abc_cfg(empresa_id text primary key, base_em date, base_nome text, por text, atualizado timestamptz default now());
-- desenho 2D de cada perfil (base = código sem a cor), achado no banco de equivalências: img = caminho em equivalencias/ sem .webp
create table if not exists public.abc_desenhos(empresa_id text not null, base text not null, img text not null, via text, primary key(empresa_id,base));
alter table public.abc_desenhos enable row level security;
alter table public.abc_itens enable row level security;
alter table public.abc_cfg enable row level security;

create or replace function public.abc_quem(p_token text, p_emp text, out emp text, out nome text)
 language plpgsql security definer set search_path to 'public' as $f$
declare p emp_pessoas;
begin
  if p_token is not null and p_token<>'' then
    select e.* into p from emp_sessoes s join emp_pessoas e on e.id=s.pessoa_id
     where s.token=p_token and s.ativo and e.ativo and s.ultimo > now() - interval '30 days';
    if p.id is null then raise exception 'sessão expirada'; end if;
    if not (p.papel='gestor' or 'abc' = any(coalesce(p.abas, emp_abas_padrao(p.papel)))) then raise exception 'sem permissão'; end if;
    emp:=p.empresa_id; nome:=p.nome;
  elsif trein_is_admin() then emp:=p_emp; nome:='FC Consultoria';
  else raise exception 'sem permissão'; end if;
  if emp is null then raise exception 'empresa não informada'; end if;
end $f$;

create or replace function public.abc_ler(p_token text, p_emp text default null) returns jsonb
 language plpgsql stable security definer set search_path to 'public' as $f$
declare q record;
begin
  select * into q from abc_quem(p_token,p_emp);
  return jsonb_build_object(
    'cfg', (select to_jsonb(c) from abc_cfg c where c.empresa_id=q.emp),
    'itens', coalesce((select jsonb_agg((to_jsonb(i) - 'empresa_id') || jsonb_build_object('img', case when d.img is not null then 'equivalencias/'||d.img||'.webp' end, 'via', d.via)
        order by i.ord nulls last, i.cod) from abc_itens i left join abc_desenhos d on d.empresa_id=i.empresa_id and d.base=i.base where i.empresa_id=q.emp),'[]'::jsonb));
end $f$;

-- marca classe, descontinuado e imagem colada: p_itens = [{cod, classe?, descont?, foto?}]
create or replace function public.abc_marcar(p_token text, p_emp text default null, p_itens jsonb default '[]') returns jsonb
 language plpgsql security definer set search_path to 'public' as $f$
declare q record; x jsonb; n int:=0;
begin
  select * into q from abc_quem(p_token,p_emp);
  for x in select * from jsonb_array_elements(coalesce(p_itens,'[]')) loop
    update abc_itens t set
      classe=case when x ? 'classe' then nullif(x->>'classe','') else t.classe end,
      descont=case when x ? 'descont' then coalesce((x->>'descont')::boolean,false) else t.descont end,
      foto=case when x ? 'foto' then nullif(x->>'foto','') else t.foto end,
      atualizado=now(), por=q.nome
    where t.empresa_id=q.emp and t.cod=x->>'cod';
    if found then n:=n+1; end if;
  end loop;
  return jsonb_build_object('ok',true,'itens',n);
end $f$;

-- nova planilha de estoque: atualiza estoque/descrição/peso, inclui código novo; código fora da planilha fica com estoque 0.
-- classe, descontinuado e desenho continuam.
create or replace function public.abc_importar(p_token text, p_emp text default null, p_nome text default null, p_itens jsonb default '[]') returns jsonb
 language plpgsql security definer set search_path to 'public' as $f$
declare q record; x jsonb; n int:=0; novos int:=0; mx int; ins boolean;
begin
  select * into q from abc_quem(p_token,p_emp);
  if jsonb_array_length(coalesce(p_itens,'[]'))=0 then raise exception 'planilha vazia'; end if;
  select coalesce(max(ord),0) into mx from abc_itens where empresa_id=q.emp;
  update abc_itens set est=0 where empresa_id=q.emp and cod not in (select x2->>'cod' from jsonb_array_elements(p_itens) x2);
  for x in select * from jsonb_array_elements(p_itens) loop
    if coalesce(trim(x->>'cod'),'')='' then continue; end if;
    insert into abc_itens(empresa_id,cod,base,material,est,peso_barra,ord,por)
      values(q.emp,trim(x->>'cod'),substring(upper(x->>'material') from '^\s*([A-Z0-9]+(?:-[A-Z0-9]+)?)'),x->>'material',(x->>'est')::numeric,nullif(x->>'peso_barra','')::numeric,mx+novos+1,q.nome)
      on conflict (empresa_id,cod) do update set material=excluded.material, base=excluded.base, est=excluded.est,
        peso_barra=coalesce(excluded.peso_barra,abc_itens.peso_barra), atualizado=now(), por=q.nome
      returning (xmax=0) into ins;
    if ins then novos:=novos+1; end if;
    n:=n+1;
  end loop;
  insert into abc_cfg(empresa_id,base_em,base_nome,por) values(q.emp,current_date,p_nome,q.nome)
    on conflict (empresa_id) do update set base_em=current_date, base_nome=p_nome, por=q.nome, atualizado=now();
  return jsonb_build_object('ok',true,'itens',n,'novos',novos);
end $f$;

grant execute on function public.abc_ler(text,text), public.abc_marcar(text,text,jsonb), public.abc_importar(text,text,text,jsonb) to anon, authenticated;
revoke execute on function public.abc_quem(text,text) from public, anon, authenticated;

-- libera a aba para o Compras da Guaporé Vidros e para a empresa (o gestor vê pelas abas da empresa)
update public.emp_pessoas set abas = array_append(abas,'abc') where empresa_id='gb' and papel='compras' and ativo and abas is not null and not ('abc'=any(abas));
update public.rotina_docs set data = jsonb_set(data,'{abasLib}', (data->'abasLib') || '["abc"]'::jsonb)
 where col='consultoria' and id='gb' and jsonb_typeof(data->'abasLib')='array' and not (data->'abasLib' ? 'abc');
-- os dados da empresa (itens e desenhos) não ficam neste arquivo: entram pelo banco ou pelo botão "Atualizar estoque" da aba.
