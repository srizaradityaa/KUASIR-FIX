-- overload 3 argumen sisa 0028/0029; klien selalu memanggil versi 7 argumen (0042). Dua overload = panggilan 3 argumen ambigu.
drop function if exists public.activity_log_list(uuid, text, integer);
