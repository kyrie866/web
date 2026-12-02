update public.cards
set name = '代知翰', art = jsonb_set(art, '{src}', to_jsonb('players/cards/dai-zhihan-portrait.webp'::text))
where id = 'x-dai-zhihan';

update public.cards
set ovr = 92, art = jsonb_set(art, '{src}', to_jsonb('players/cards/he-xingyan-92.webp'::text))
where id = 'x-he-xingyan';
