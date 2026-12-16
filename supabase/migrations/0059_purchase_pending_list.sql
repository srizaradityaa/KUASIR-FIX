-- MS-6.1: daftar barang masuk pegawai yang menunggu persetujuan harga (BR-BMS-03).
create or replace function purchase_pending_list() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', p.id, 'supplier', s.nama, 'member', m.nama, 'occurred_at', p.occurred_at, 'discount', p.discount, 'shipping', p.shipping, 'total', p.total, 'photo_key', p.photo_key,
    'items', (select jsonb_agg(jsonb_build_object('id', pi.id, 'product', pr.nama, 'unit', u.nama, 'qty', pi.qty, 'unit_cost', pi.unit_cost) order by pi.id)
              from purchase_items pi join products pr on pr.id = pi.product_id join product_units u on u.id = pi.unit_id where pi.purchase_id = p.id)
  ) order by p.occurred_at), '[]'::jsonb)
  from purchases p left join suppliers s on s.id = p.supplier_id left join members m on m.id = p.member_id
  where p.toko_id = auth_toko_id() and p.price_status = 'pending'
$$;
revoke execute on function purchase_pending_list() from public, anon;
