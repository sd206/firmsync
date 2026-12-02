-- Tester feedback (2026-11-22): the builder let people create $0 drafts with
-- no lines. A new draft must now have at least one line.
--
-- create_invoice_draft gains p_manual_lines (jsonb array of
-- {description, quantity, unit_price}), so a fees-only invoice is created in
-- one call. Manual lines follow save_manual_line's rules: description
-- trimmed, quantity and price rounded to 2 dp first, amount =
-- round(quantity * unit_price, 2); the column checks reject a blank
-- description or a quantity of 0. Time lines are numbered first and manual
-- lines follow in the order given (invoice_generate_time_lines renumbers).
--
-- Errors (the whole call rolls back, so no invoice row is left):
--   INVOICE_DRAFT_EMPTY     no time lines and no manual lines
--   INVOICE_LINES_INVALID   p_manual_lines is not a JSON array of objects
--   INVOICE_TOO_MANY_LINES  more than 20 manual lines
--
-- A parameter can't be added with create or replace, so the six-argument
-- function is dropped and recreated; the default keeps six-argument callers
-- working.

drop function public.create_invoice_draft(uuid, uuid, date, date, uuid, uuid[]);

create function public.create_invoice_draft(
  p_firm uuid,
  p_client uuid,
  p_start date,
  p_end date,
  p_template uuid,
  p_consultants uuid[],
  p_manual_lines jsonb default '[]'::jsonb
)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_firm public.firms%rowtype;
  v_lines jsonb := coalesce(p_manual_lines, '[]'::jsonb);
  v_id uuid;
  v_line jsonb;
  v_n integer := 0;
  v_qty numeric;
  v_price numeric;
begin
  if not public.has_role(p_firm, '{admin,manager}'::public.firm_role[]) then
    raise exception 'permission denied' using errcode = '42501';
  end if;

  -- Two steps: SQL doesn't promise to short-circuit OR, and
  -- jsonb_array_elements raises on a non-array.
  if jsonb_typeof(v_lines) <> 'array' then
    raise exception 'INVOICE_LINES_INVALID' using errcode = 'P0001';
  end if;
  if exists (select 1 from jsonb_array_elements(v_lines) e where jsonb_typeof(e) <> 'object') then
    raise exception 'INVOICE_LINES_INVALID' using errcode = 'P0001';
  end if;
  if jsonb_array_length(v_lines) > 20 then
    raise exception 'INVOICE_TOO_MANY_LINES' using errcode = 'P0001';
  end if;

  select * into v_firm from public.firms f where f.id = p_firm;

  insert into public.invoices
    (firm_id, client_id, template_id, period_start, period_end,
     issue_date, due_date, currency, tax_percent, consultant_filter)
  values
    (p_firm, p_client, p_template, p_start, p_end,
     current_date, current_date + v_firm.default_payment_terms_days,
     v_firm.currency, v_firm.default_tax_percent, p_consultants)
  returning id into v_id;

  for v_line in select e from jsonb_array_elements(v_lines) e loop
    v_n := v_n + 1;
    v_qty := round((v_line ->> 'quantity')::numeric, 2);
    v_price := round((v_line ->> 'unit_price')::numeric, 2);
    insert into public.invoice_lines
      (firm_id, invoice_id, kind, description, quantity, unit_price, amount, sort_order)
    values
      (p_firm, v_id, 'manual', coalesce(btrim(v_line ->> 'description'), ''),
       v_qty, v_price, round(v_qty * v_price, 2), v_n);
  end loop;

  perform public.invoice_generate_time_lines(v_id, p_consultants);

  if not exists (
    select 1 from public.invoice_lines l where l.firm_id = p_firm and l.invoice_id = v_id
  ) then
    raise exception 'INVOICE_DRAFT_EMPTY' using errcode = 'P0001';
  end if;

  perform public.invoice_recalc(v_id);
  return v_id;
end;
$$;

revoke execute on function public.create_invoice_draft(uuid, uuid, date, date, uuid, uuid[], jsonb)
  from public, anon;
grant execute on function public.create_invoice_draft(uuid, uuid, date, date, uuid, uuid[], jsonb)
  to authenticated;
