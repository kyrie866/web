-- 11-23 用户要求清理侮辱性评论：隐藏（hidden = true，可恢复），不删除
begin;
update public.comments set hidden = true where id in (
  26, 2031, 2046, 2126, 2063, 2109,
  2083, 2084, 2086, 2088, 2091, 2092, 2096, 2098, 2100, 2101, 2102, 2103, 2104, 2105, 2106, 2107, 2108, 2110, 2112,
  2116, 2117, 2121, 2123, 2125, 2128, 2129, 2130, 2131, 2132, 2134, 2135, 2136, 2137, 2138, 2140, 2141, 2142, 2144,
  2146, 2147, 2148, 2149, 2150, 2151, 2152, 2153, 2155, 2156, 2157, 2158, 2159, 2160, 2161, 2164, 2165, 2167, 2168,
  2170, 2171, 2172, 2173, 2175, 2176, 2177, 2178, 2179, 2180, 2181, 2183, 2184, 2185, 2187, 2188, 2190, 2192, 2193,
  2196, 2197, 2199, 2201, 2202, 2203, 2204, 2207, 2208, 2210, 2211, 2214, 2216, 2217, 2218, 2219, 2220, 2221, 2222,
  2223, 2224, 2226, 2227, 2228, 2229, 2230, 2232, 2233, 2239, 2252,
  2040, 2041
);
update public.player_comments set hidden = true where id in (11, 19, 21, 25, 34);
-- 以后自动拦：脏话 / 威胁 / 针对个人的外号和起哄
insert into public.banned_words(word) values
  ('他妈'), ('贱'), ('有病'), ('等死'), ('杂鱼'), ('齁齁'), ('吉吉'), ('肥皂'), ('日我'), ('给我等着'), ('你完蛋了'), ('你等着'),
  ('侯昆仑'), ('候昆仑'), ('侯球王'), ('候球王'), ('球王侯'), ('昆仑猴'), ('猴王'), ('候坤'), ('侯坤'), ('论捆'), ('捆猴'), ('候困'),
  ('杨轩奶'), ('杨轩乳'), ('轩奶')
on conflict do nothing;
insert into public.admin_log(ip, action, detail) values ('ops', 'clean-insults', json_build_object('comments', 114, 'player_comments', 5, 'at', '2026-11-23'));
commit;
select (select count(*) from public.comments where hidden) hidden_c, (select count(*) from public.comments where not hidden) visible_c,
       (select count(*) from public.player_comments where hidden) hidden_p, (select count(*) from public.banned_words) words;
update public.comments set hidden = true where id = 2258; -- 11-23 晚补：性暗示昵称
insert into public.banned_words(word) values ('一射'), ('轻松一射') on conflict do nothing;
