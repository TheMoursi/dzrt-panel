import os, json, asyncio
from telethon import TelegramClient
APPDIR = os.path.join(os.environ['APPDATA'], 'DZRT') if os.name == 'nt' else os.path.expanduser('~/Library/Application Support/DZRT')
CFG = os.path.join(APPDIR, 'tg.json'); SESSION = os.path.join(APPDIR, 'tg')
os.makedirs(APPDIR, exist_ok=True)
print('\n=== ربط تيليجرام بالبانل ===')
print('هات api_id و api_hash من https://my.telegram.org  (API development tools)\n')
cfg = json.load(open(CFG)) if os.path.exists(CFG) else {}
a = input('api_id%s: ' % (' [%s]' % cfg['api_id'] if cfg.get('api_id') else '')).strip() or cfg.get('api_id')
h = input('api_hash%s: ' % (' [محفوظ]' if cfg.get('api_hash') else '')).strip() or cfg.get('api_hash')
json.dump({'api_id': int(a), 'api_hash': h}, open(CFG, 'w')); os.chmod(CFG, 0o600)
async def main():
    c = TelegramClient(SESSION, int(a), h)
    await c.start()
    me = await c.get_me()
    print('\n✅ تمام، اتربط بحساب: %s' % (me.first_name or me.username))
    await c.disconnect()
asyncio.run(main())
try: os.chmod(SESSION + '.session', 0o600)
except Exception: pass
input('\nاقفل الشباك ده. (Enter)')
