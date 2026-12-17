-- Audit Fase 6 (sudah diterapkan live): purchase_allocate dikunci search_path.
alter function public.purchase_allocate set search_path = public;
