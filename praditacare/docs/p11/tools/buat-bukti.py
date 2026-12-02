import json, html, subprocess, sys, datetime
OUT='/tmp/claude-0/render'
REPO='richkyrifadi-create/Project_RPL'
def gh(path):
    return json.loads(subprocess.check_output(['gh','api',path]))
def runs(sha):
    cr=gh(f'repos/richkyrifadi-create/project_rpl/commits/{sha}/check-runs')['check_runs']
    return sorted(cr,key=lambda c:c['name'])
def dur(c):
    a=datetime.datetime.fromisoformat(c['started_at'].replace('Z','+00:00'));b=datetime.datetime.fromisoformat(c['completed_at'].replace('Z','+00:00'))
    s=int((b-a).total_seconds());return f'{s//60}m {s%60}s' if s>=60 else f'{s}s'
ICON={'success':('✔','#1a7f37','Berhasil'),'failure':('✖','#cf222e','Gagal'),'skipped':('⊘','#6e7781','Di-skip')}
CSS='''*{box-sizing:border-box}body{margin:0;background:#f6f8fa;font:15px/1.5 -apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#1f2328}
.wrap{max-width:1180px;margin:0 auto;padding:28px}.top{display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px solid #d0d7de;padding-bottom:12px;margin-bottom:18px}
h1{font-size:24px;margin:0}.sub{color:#59636e;font-size:13px}.card{background:#fff;border:1px solid #d0d7de;border-radius:10px;padding:18px 20px;margin-bottom:16px}
h2{font-size:16px;margin:0 0 12px}.flow{display:flex;align-items:center;gap:14px}.job{flex:1;border:1px solid #d0d7de;border-radius:10px;padding:12px 14px;background:#fff}
.job .n{font-weight:600}.job .s{font-size:13px;margin-top:4px}.arrow{color:#8c959f;font-size:22px}
.badge{display:inline-block;padding:2px 10px;border-radius:20px;font-weight:600;font-size:13px;color:#fff}
table{border-collapse:collapse;width:100%;font-size:14px}td,th{border-bottom:1px solid #eaeef2;padding:7px 8px;text-align:left}th{color:#59636e;font-weight:600}
code,.mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:13px}
pre{background:#0d1117;color:#e6edf3;border-radius:8px;padding:14px 16px;margin:0;white-space:pre-wrap;word-break:break-all;font:12.5px/1.45 ui-monospace,Menlo,Consolas,monospace}
.g{color:#3fb950}.r{color:#ff7b72}.y{color:#d29922}.note{font-size:12.5px;color:#59636e;margin-top:10px}a{color:#0969da;text-decoration:none}'''
def page(name,title,sub,body):
    open(f'{OUT}/{name}.html','w').write(f'<!doctype html><meta charset=utf-8><style>{CSS}</style><div class=wrap><div class=top><div><h1>{title}</h1><div class=sub>{sub}</div></div><div class=sub>github.com/{REPO}</div></div>{body}</div>')
def colorize(t):
    out=[]
    for l in html.escape(t).split('\n'):
        if 'FAIL' in l or '×' in l or 'failed' in l or 'AssertionError' in l: l=f'<span class=r>{l}</span>'
        elif '✓' in l or 'passed' in l or 'PASS' in l: l=f'<span class=g>{l}</span>'
        out.append(l)
    return '\n'.join(out)
def pipeline(sha,branch,msg,status_text,color):
    cr=runs(sha); run_url=cr[0]['html_url'].split('/job/')[0]
    boxes=[]
    for c in cr:
        i,col,lab=ICON[c['conclusion']]
        boxes.append(f'<div class=job style="border-color:{col}"><div class=n><span style="color:{col}">{i}</span> {html.escape(c["name"])}</div><div class=s style="color:{col}">{lab} · {dur(c)}</div></div>')
    flow='<div class=flow>'+'<div class=arrow>→</div>'.join(boxes)+'</div>'
    rows=''.join(f'<tr><td>{html.escape(c["name"])}</td><td style="color:{ICON[c["conclusion"]][1]};font-weight:600">{c["conclusion"]}</td><td class=mono>{c["started_at"]}</td><td class=mono>{c["completed_at"]}</td><td class=mono><a href="{c["html_url"]}">job/{c["id"]}</a></td></tr>' for c in cr)
    head=f'<div class=card><h2>Workflow <code>PraditaCare CI/CD</code> &nbsp;<span class=badge style="background:{color}">{status_text}</span></h2><table><tr><th>Branch</th><td><code>{branch}</code></td><th>Commit</th><td><code>{sha}</code> {html.escape(msg)}</td></tr><tr><th>Run</th><td colspan=3 class=mono><a href="{run_url}">{run_url}</a></td></tr></table></div>'
    jobs=f'<div class=card><h2>Alur job (test → build → deploy)</h2>{flow}<table style="margin-top:14px"><tr><th>Job</th><th>Hasil</th><th>Mulai (UTC)</th><th>Selesai (UTC)</th><th>Link</th></tr>{rows}</table><div class=note>Data diambil langsung dari GitHub API <code>GET /repos/{REPO}/commits/{sha}/check-runs</code> pada {datetime.datetime.utcnow():%Y-%m-%d %H:%M} UTC.</div></div>'
    return head+jobs
# 01 branches
br=gh('repos/richkyrifadi-create/project_rpl/branches?per_page=100')
want=['main','v1.0','v1.0_dev','v1.1','p11/demo-gagal']
info={'main':'Cabang utama repo','v1.0':'Rilis stabil v1.0 (snapshot main sebelum tugas P11)','v1.0_dev':'Pengembangan: tambah fitur / perbaiki bug, unit test dijalankan','v1.1':'Rilis berikutnya, dibuat dari v1.0_dev yang sudah hijau','p11/demo-gagal':'Branch percobaan untuk demo pipeline gagal'}
rows=''
for b in want:
    x=next(y for y in br if y['name']==b); c=gh(f'repos/richkyrifadi-create/project_rpl/commits/{x["commit"]["sha"]}')
    rows+=f'<tr><td><code>{b}</code></td><td>{info[b]}</td><td class=mono>{x["commit"]["sha"][:7]}</td><td>{html.escape(c["commit"]["message"].splitlines()[0])}</td><td class=mono>{c["commit"]["committer"]["date"]}</td></tr>'
ls=subprocess.check_output(['git','-C','/home/user/repo','ls-remote','--heads','origin'],text=True)
ls='\n'.join(l for l in ls.splitlines() if any(l.endswith('/'+w) for w in want))
flow='<div class=flow>'+'<div class=arrow>→</div>'.join(f'<div class=job><div class=n>{a}</div><div class=s style="color:#59636e">{b}</div></div>' for a,b in [('v1.0','rilis stabil'),('v1.0_dev','fitur / fix bug + unit test'),('Pipeline','200+ test hijau → build → deploy'),('v1.1','rilis berikutnya')])+'</div>'
page('01-branch','Struktur branch tugas P11','Branch dibuat di repo GitHub, data dari GitHub API dan git ls-remote',
 f'<div class=card><h2>Alur branch</h2>{flow}</div><div class=card><h2>Daftar branch</h2><table><tr><th>Branch</th><th>Fungsi</th><th>Commit</th><th>Pesan commit terakhir</th><th>Tanggal (UTC)</th></tr>{rows}</table></div><div class=card><h2>$ git ls-remote --heads origin</h2><pre>{html.escape(ls)}</pre></div>')
h=open('/tmp/claude-0/vitest-hijau.txt').read().splitlines(); m=open('/tmp/claude-0/vitest-merah.txt').read()
page('02-pipeline-hijau','Pipeline HIJAU: 234 unit test lulus → build → deploy','Branch v1.0_dev',
 pipeline('2d80ec1','v1.0_dev','ci: pipeline unit test -> build -> deploy dengan gating minimal 200 test lulus','Success','#1a7f37')+
 f'<div class=card><h2>Output unit test (langkah yang sama dengan job 1, <code>npx vitest run</code>)</h2><pre>{colorize(chr(10).join(h[-26:]))}</pre></div>')
mm=m.split('⎯⎯⎯⎯⎯⎯⎯ Failed Tests')[0].splitlines()
fails=[l for l in mm if '×' in l]
summ=m.splitlines()[-6:]
page('03-pipeline-merah','Pipeline MERAH: unit test gagal → build dan deploy di-skip','Branch percobaan p11/demo-gagal',
 pipeline('f78b512','p11/demo-gagal','demo(P11): sengaja munculkan lagi bug #23 agar unit test gagal','Failure','#cf222e')+
 f'<div class=card><h2>Perubahan yang membuat gagal</h2><pre><span class=r>- export const PasswordMaxBytes = 72;</span>\n<span class=g>+ export const PasswordMaxBytes = 100; // DEMO P11: sengaja salah, bug #23 muncul lagi</span></pre></div>'+
 f'<div class=card><h2>Output unit test commit f78b512 (dijalankan ulang secara lokal, perintah sama dengan job 1)</h2><pre>{colorize(chr(10).join(fails+[""]+summ))}</pre><div class=note>Efeknya: job 1 berakhir dengan exit code 1, sehingga job 2 (build) dan job 3 (deploy) berstatus <b>skipped</b>. Versi bermasalah tidak pernah di-build atau di-deploy.</div></div>')
page('04-pipeline-pulih','Pipeline kembali HIJAU setelah perbaikan','Branch p11/demo-gagal setelah commit revert',
 pipeline('33dc0c8','p11/demo-gagal','demo(P11): kembalikan batas 72 byte, unit test hijau lagi','Success','#1a7f37')+
 '<div class=card><h2>Perbaikan</h2><pre><span class=r>- export const PasswordMaxBytes = 100; // DEMO P11: sengaja salah, bug #23 muncul lagi</span>\n<span class=g>+ export const PasswordMaxBytes = 72;</span></pre><div class=note>Setelah test kembali hijau, build dan deploy otomatis berjalan lagi.</div></div>')
c=open('/tmp/claude-0/cek-online.txt').read()
page('05-deploy-live','Deploy live: smoke test 15/15 PASS','Stack produksi (MariaDB + app + Nginx) dengan image hasil build, diakses di https://localhost/praditacare',
 f'<div class=card><h2>$ docker compose -f deploy/docker-compose.prod.yml up -d --no-build --wait</h2><pre>{html.escape(sys.argv[1] if len(sys.argv)>1 else "")}</pre></div><div class=card><h2>$ bash deploy/scripts/cek-online.sh https://localhost/praditacare</h2><pre>{colorize(c)}</pre><div class=note>Langkah yang sama dijalankan oleh job 3 di GitHub Actions (run hijau 46880756236).</div></div>')
