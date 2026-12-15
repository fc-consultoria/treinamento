-- 15/12/2026 · Simulador de Compras: coluna "Parar de comprar" (migração simc_parar_de_comprar, já aplicada)
alter table public.simc_itens add column if not exists parar boolean not null default false;
-- simc_salvar passou a gravar o campo 'parar' de cada item.
