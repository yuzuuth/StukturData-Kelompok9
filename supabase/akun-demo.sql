-- Setelah membuat 4 user di Authentication > Users
update public.profiles set role='admin',   name='Rina Wulandari' where email='admin@demo.id';
update public.profiles set role='teknisi', name='Andi Pratama'   where email='teknisi@demo.id';
update public.profiles set role='sopir',   name='Joko Susilo'    where email='sopir@demo.id';
update public.profiles set role='warga',   name='Warga Demo'     where email='warga@demo.id';
