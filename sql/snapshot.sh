#!/bin/bash
SSL_CERT_FILE=$HOME/.ccr/ca-bundle.crt python3 - <<'PY'
import json,urllib.request,datetime
k=open('/home/claude/.pubkey').read().strip()
B='https://international-stork-d4bl088a3cbb.api.tcloudbasegateway.com/v1/rdb/rest/'
def get(p):
    r=urllib.request.Request(B+p,headers={'Authorization':'Bearer '+k}); return json.load(urllib.request.urlopen(r,timeout=20))
ch={x['team_id']:int(x['count']) for x in get('cheers?select=team_id,count')}
cm=get('comments?select=id,created_at,nickname,team_id,content,likes,replies&parent_id=is.null&order=created_at.desc&limit=40')
json.dump({'at':datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8))).isoformat(timespec='seconds'),'cheers':ch,'comments':cm},open('/home/claude/web/public/snapshot.json','w'),ensure_ascii=False)
print('snapshot', len(ch), 'teams', len(cm), 'comments')
PY
