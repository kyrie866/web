update public.cards
set rarity = 'epic',
    art = jsonb_set(art, '{src}', to_jsonb('players/cards/dai-zhihan-91-epic.webp'::text))
where id = 'x-dai-zhihan';
