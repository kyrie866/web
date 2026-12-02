/**
 * 功能开关。
 * CARDS_LIVE：五虎卡牌。11-24 先下线，同晚用户分好档后重新开放（v22 已恢复数据库权限）。
 *   如果要再下线：这里改成 false，并在数据库执行 revoke（把下面的 grant 换成 revoke … from anon, authenticated）。
 *   开放时数据库需要：
 *   grant execute on function public.open_pack(text), public.craft_card(text, text), public.set_lineup(text, text, text, text[]) to anon, authenticated;
 */
export const CARDS_LIVE = true
