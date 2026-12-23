import sys, os, re, json, asyncio
from telethon import TelegramClient

APPDIR = os.path.join(os.environ['APPDATA'], 'DZRT') if os.name == 'nt' else os.path.expanduser('~/Library/Application Support/DZRT')
CFG = os.path.join(APPDIR, 'tg.json')
SESSION = os.path.join(APPDIR, 'tg')

def fail(msg, code=1):
    print('ERROR: ' + msg, file=sys.stderr, flush=True); sys.exit(code)

async def main(url, outdir, prefix):
    if not os.path.exists(CFG): fail('تيليجرام مش متوصل. اربطه من الإعدادات ← ربط تيليجرام.', 3)
    cfg = json.load(open(CFG))
    m = re.search(r't\.me/(?:s/)?(c/)?([A-Za-z0-9_]+)/(\d+)', url)
    if not m: fail('لينك تيليجرام مش مفهوم')
    chat = int('-100' + m.group(2)) if m.group(1) else m.group(2)
    msg_id = int(m.group(3))
    async with TelegramClient(SESSION, int(cfg['api_id']), cfg['api_hash']) as client:
        if not await client.is_user_authorized(): fail('اللوجين خلص. اربطه تاني من الإعدادات.', 3)
        msg = await client.get_messages(chat, ids=msg_id)
        if not msg or not msg.media: fail('البوست مفيهوش فيديو أو مش متاح لحسابك')
        os.makedirs(outdir, exist_ok=True)
        ext = (msg.file.ext or '.mp4') if msg.file else '.mp4'
        name = '%s_Telegram_%s_%d%s' % (prefix, re.sub(r'\W', '', str(m.group(2)))[:30], msg_id, ext)
        last = [-1]
        def prog(cur, tot):
            if tot:
                p = round(cur * 100.0 / tot, 1)
                if p - last[0] >= 1 or p == 100: last[0] = p; print('%.1f%%' % p, flush=True)
        path = await client.download_media(msg, file=os.path.join(outdir, name), progress_callback=prog)
        if not path: fail('التنزيل فشل')
        print(os.path.abspath(path), flush=True)

if __name__ == '__main__':
    if len(sys.argv) < 4: fail('usage: tg_dl.py url outdir prefix')
    asyncio.run(main(sys.argv[1], sys.argv[2], sys.argv[3]))
