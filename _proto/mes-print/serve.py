#!/usr/bin/env python3
"""TOPSEAL POP <-> Batch Sheet v5 공동 시험 서버 (합성 자료만 · 실제 MES · 공유 저장소 연결 없음)

    python3 _proto/mes-print/serve.py      (저장소 폴더에서)
    http://localhost:8768/                 가짜 LOT 관리 화면 (MES 역할)
    http://localhost:8766/batch/           배치시트 (서로 다른 주소)

배치시트 파일은 바꾸지 않습니다. 보내 줄 때만 ① 공유 저장소 연결을 빼고 ② 허용 주소를 시험 주소로 바꾸고 ③ 합성 자료를 넣습니다.
다른 MES 화면으로 시험하려면: MES_ORIGIN=http://localhost:9000 python3 _proto/mes-print/serve.py
"""
import http.server, os, re, threading
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
MES = os.environ.get('MES_ORIGIN', 'http://localhost:8768')
BS_PORT, MES_PORT = 8766, 8768

def sub1(s, pat, new):
    s, n = re.subn(pat, lambda m: new, s)
    assert n == 1, pat
    return s

def batch():
    s = open(os.path.join(ROOT, 'batch', 'index.html'), encoding='utf-8').read()
    s = sub1(s, r'<script src="https://cdn\.jsdelivr\.net/npm/@supabase[^"]*"></script>', '')
    s = sub1(s, r'<script src="config\.js"></script>', '')
    s = sub1(s, r'const BSP_MES_ORIGINS=\[[^\]]*\];', "const BSP_MES_ORIGINS=['%s'];" % MES)
    i = s.rindex('</body>')
    return s[:i] + '<script src="/_proto/mes-print/synthetic.js"></script>' + s[i:]

class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def log_message(self, *a): pass
    def do_GET(self):
        path = self.path.split('?')[0]
        mes = self.server.server_address[1] == MES_PORT
        if mes and path != '/': return self.send_error(404)
        if mes: body = open(os.path.join(ROOT, '_proto', 'mes-print', 'index.html'), encoding='utf-8').read()
        elif path in ('/batch/', '/batch/index.html'): body = batch()
        else: return super().do_GET()
        b = body.encode(); self.send_response(200)
        for k, v in (('Content-Type', 'text/html; charset=utf-8'), ('Content-Length', str(len(b))), ('Cache-Control', 'no-store')): self.send_header(k, v)
        self.end_headers(); self.wfile.write(b)

if __name__ == '__main__':
    for p in (BS_PORT, MES_PORT):
        threading.Thread(target=http.server.ThreadingHTTPServer(('localhost', p), H).serve_forever, daemon=True).start()
    print('LOT 관리(가짜): http://localhost:%d/   배치시트: http://localhost:%d/batch/   (Ctrl+C 로 끝)' % (MES_PORT, BS_PORT), flush=True)
    threading.Event().wait()
