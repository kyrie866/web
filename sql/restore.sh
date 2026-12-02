#!/bin/bash
# 环境恢复后一次性执行：上防刷 → 修正被刷的数据 → 换新密钥 → 重新构建部署
set -e
# 已经恢复过就不再执行（防止定时检查重复跑，覆盖证据）
if [ -f /home/claude/sql/.restored ]; then echo "已恢复过（2026-11-21 23:07），跳过"; exit 0; fi
E=international-stork-d4bl088a3cbb
cd /tmp/tcb
run() { NODE_USE_ENV_PROXY=1 timeout 120 npx tcb db execute -e $E --sql "$1" 2>&1 | grep -E "rows|✖|error" ; }
echo "== 0. 先保全证据（回退数据之前）"
mkdir -p /home/claude/evidence
NODE_USE_ENV_PROXY=1 timeout 120 npx tcb db execute -e $E --sql "select team_id, count from public.cheers order by count desc" --json > /home/claude/evidence/cheers-before-revert.json 2>/dev/null || true
NODE_USE_ENV_PROXY=1 timeout 120 npx tcb db execute -e $E --sql "select relname, n_tup_ins, n_tup_upd, n_tup_hot_upd, n_live_tup, last_autovacuum, last_autoanalyze from pg_stat_user_tables where schemaname='public'" --json > /home/claude/evidence/pg-table-stats.json 2>/dev/null || true
NODE_USE_ENV_PROXY=1 timeout 120 npx tcb db execute -e $E --sql "select query, calls, total_exec_time from pg_stat_statements where query ilike '%cheer%' order by calls desc limit 10" --json > /home/claude/evidence/pg-statements.json 2>/dev/null || true
NODE_USE_ENV_PROXY=1 timeout 120 npx tcb db execute -e $E --sql "select id, created_at, nickname, team_id, content, likes from public.comments order by id" --json > /home/claude/evidence/comments-all.json 2>/dev/null || true
ls -la /home/claude/evidence
echo "== 1. 防刷 v2 + 球员评分 v3 + 加固 v4"
run "$(cat /home/claude/sql/v2-hardening.sql)"
run "$(cat /home/claude/sql/v3-ratings.sql)"
run "$(cat /home/claude/sql/v4-guard.sql)"
run "$(cat /home/claude/sql/v5-report.sql)"
run "alter role anon set statement_timeout = '3s'" || true
echo "== 2. 被刷的班级：超过快照 100 万以上（明显是工具刷的），回退到快照值"
python3 - <<'PY' > /tmp/fix.sql
import json
s=json.load(open('/home/claude/web/public/snapshot.json'))['cheers']
vals=",".join(f"('{k}',{v})" for k,v in s.items())
print(f"with snap(team_id,c) as (values {vals}) update public.cheers x set count = coalesce((select c from snap where snap.team_id=x.team_id),0) where x.count > coalesce((select c from snap where snap.team_id=x.team_id),0) + 1000000;")
PY
run "$(cat /tmp/fix.sql)"
echo "== 3. 换新的可公开密钥（旧的作废）"
OLD=$(NODE_USE_ENV_PROXY=1 npx tcb api tcb DescribeApiKeyList --body "{\"EnvId\":\"$E\",\"KeyType\":\"publish_key\",\"PageNumber\":1,\"PageSize\":10}" --json 2>/dev/null | python3 -c "import sys,json;t=sys.stdin.read();d=json.loads(t[t.index('{'):]);print(' '.join(x['KeyId'] for x in d['data']['Data']))")
for k in $OLD; do NODE_USE_ENV_PROXY=1 npx tcb api tcb DeleteApiKey --body "{\"EnvId\":\"$E\",\"KeyId\":\"$k\"}" --json >/dev/null 2>&1 && echo "deleted $k"; done
NODE_USE_ENV_PROXY=1 npx tcb api tcb CreateApiKey --body "{\"EnvId\":\"$E\",\"KeyType\":\"publish_key\"}" --json 2>/dev/null | python3 -c "import sys,json;t=sys.stdin.read();d=json.loads(t[t.index('{'):]);open('/home/claude/.pubkey','w').write(d['data']['ApiKey']);print('new key', d['data']['KeyId'])"
printf 'VITE_CB_PUBLISHABLE_KEY=%s\n' "$(cat /home/claude/.pubkey)" > /home/claude/web/.env
echo "== 3b. 更新停服快照"
SSL_CERT_FILE=$HOME/.ccr/ca-bundle.crt python3 - <<'PY'
import json,urllib.request,datetime
k=open('/home/claude/.pubkey').read().strip()
B='https://international-stork-d4bl088a3cbb.api.tcloudbasegateway.com/v1/rdb/rest/'
def get(p):
    r=urllib.request.Request(B+p,headers={'Authorization':'Bearer '+k}); return json.load(urllib.request.urlopen(r,timeout=20))
ch={x['team_id']:int(x['count']) for x in get('cheers?select=team_id,count')}
cm=get('comments?select=id,created_at,nickname,team_id,content,likes&order=created_at.desc&limit=40')
json.dump({'at':datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8))).isoformat(timespec='seconds'),'cheers':ch,'comments':cm},open('/home/claude/web/public/snapshot.json','w'),ensure_ascii=False)
print('snapshot', len(ch), 'teams', len(cm), 'comments')
PY
echo "== 4. 构建部署"
cd /home/claude/web && rm -rf dist && BASE_PATH=./ npm run build >/dev/null && rm -f dist/cloudbaserc.json
cd /tmp/tcb && NODE_USE_ENV_PROXY=1 timeout 300 npx tcb app deploy wuhu -e $E --cwd /home/claude/web/dist --framework static --install-command "" --build-command "" --output-dir ./ --deploy-path /wuhu -f --yes 2>&1 | grep -oE "versionName=[^&]*"
rm -f /home/claude/web/dist/cloudbaserc.json
echo done
