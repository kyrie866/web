update public.cards
set ovr = 91, art = jsonb_set(art, '{src}', to_jsonb('players/cards/dai-zhihan-91.webp'::text))
where id = 'x-dai-zhihan';
