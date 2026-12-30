"""Run behind HTTPS for public use. Only the distribution directory is served."""
import subprocess,os,json,uuid,re,time,shutil,threading,io
from datetime import datetime,timezone
from pathlib import Path
from collections import defaultdict
from flask import Flask,request,send_from_directory,abort
from waitress import serve
from PIL import Image,ImageOps
ROOT=Path(__file__).resolve().parent
DIST=Path(os.getenv("CAMPUS_DIST",ROOT/"dist")).resolve()
STORE=Path(os.getenv("CAMPUS_INBOX",ROOT.parent/"private"/"corrections")).resolve()
if STORE==DIST or DIST in STORE.parents:raise ValueError("Inbox must be outside public files")
os.umask(0o077)
STORE.mkdir(mode=0o700,parents=True,exist_ok=True)
app=Flask(__name__,static_folder=None)
app.config.update(MAX_CONTENT_LENGTH=122*1024**2,MAX_FORM_PARTS=9)
lock=threading.Lock()
rates=defaultdict(list)
socket_path=os.getenv("CAMPUS_SOCKET")
slots=threading.BoundedSemaphore(1 if socket_path else 2)
def registry():
    return {r['id']:r for r in json.loads((ROOT/'places.registry.json').read_text(encoding='utf8'))}
def folder(v):
    return re.sub(r'[^\w\-锛堬級路]+','_',v)[:100]
@app.get('/')
def home():return send_from_directory(DIST,'index.html',max_age=0)
@app.get('/<path:path>')
def static_file(path):
    if any(p.startswith('.') for p in path.split('/')):abort(404)
    if path.endswith('/'):path+='index.html'
    return send_from_directory(DIST,path,conditional=True)
def save_video(item,tmp,i):
    source=tmp/'incoming'
    item.save(source)
    opts=['-v','error','-protocol_whitelist','file','-format_whitelist','mov,matroska,webm']
    def run(cmd):
        return subprocess.run(cmd,stdin=subprocess.DEVNULL,stderr=subprocess.DEVNULL,
            stdout=subprocess.PIPE,timeout=60,check=True).stdout
    try:
        info=json.loads(run(['ffprobe',*opts,'-select_streams','V:0','-show_entries',
            'stream=codec_name,width,height:format=duration','-of','json',str(source)]))
        v=info['streams'][0]
        codec=v['codec_name']
        duration=float(info['format']['duration'])
        if not 0<duration or not duration<float('inf') or not 0<v['width']*v['height']<=34000000:abort(415)
        if codec not in ('h264','hevc','vp8','vp9','av1'):abort(415)
        name=f'{i:02}'+('.webm' if codec in ('vp8','vp9','av1') else '.mp4')
        out=tmp/name
        run(['ffmpeg','-nostdin','-xerror',*opts,'-i',str(source),'-map','0:V:0',
             '-c:v','copy','-an','-map_metadata','-1','-map_metadata:s:v','-1','-map_chapters','-1',str(out)])
        if not run(['ffmpeg','-nostdin','-xerror',*opts,'-threads','2','-i',str(out),'-frames:v','1','-vf','scale=8:8','-pix_fmt','rgb24','-f','rawvideo','-']) or out.stat().st_size<256:abort(415)
        return dict(file=name,seconds=duration,**v)
    except (subprocess.SubprocessError,ValueError,KeyError,IndexError):abort(415)
    finally:
        source.unlink(missing_ok=True)

@app.post('/api/corrections')
def post():
    if request.headers.get('X-Campus-Upload')!='fzu' or request.headers.get('Sec-Fetch-Site','same-origin') not in ('same-origin','none'):abort(403)
    origin=request.headers.get('Origin')
    if origin and origin not in ('http://'+request.host,'https://'+request.host):abort(403)
    if request.mimetype!='multipart/form-data':abort(415)
    now=time.monotonic()
    with lock:
        ip=request.remote_addr
        rates[ip]=[v for v in rates[ip] if v>now-600]
        if len(rates[ip])>=(80 if socket_path else 15):abort(429)
        rates[ip].append(now)
        if shutil.disk_usage(STORE).free<2*1024**3:return {"error":"storage"},507
    if not slots.acquire(blocking=False):abort(503)
    tmp=None
    try:
        place=registry().get(request.form.get('place'))
        if not place:abort(400)
        photos=request.files.getlist('photo')
        note=request.form.get('description','').strip()
        kind=request.form.get('kind','correction')
        if kind not in ('wish','correction') or len(photos)>6 or len(note)>1000:abort(400)
        if (kind=='wish' and not note) or (kind=='correction' and not photos):abort(400)
        parent=STORE/(folder(place['n'])+'__'+folder(place['id']))
        parent.mkdir(mode=0o700,exist_ok=True)
        stamp=datetime.now(timezone.utc)
        ticket=stamp.strftime('%Y%m%dT%H%M%SZ-')+uuid.uuid4().hex[:12]
        tmp=parent/('.pending-'+ticket)
        tmp.mkdir(mode=0o700)
        saved=[]
        videos=[]
        total=0
        for i,item in enumerate(photos,1):
            total+=item.stream.seek(0,2)
            if total>120*1024**2:abort(413)
            item.stream.seek(0)
            header=item.stream.read(12)
            item.stream.seek(0)
            if header[4:8]==b'ftyp' or header.startswith(bytes.fromhex('1a45dfa3')):
                videos.append(save_video(item,tmp,i))
                continue
            try:
                with Image.open(item.stream,formats=['JPEG','PNG','WEBP']) as im:
                    if im.width*im.height>50000000 or getattr(im,'is_animated',False):abort(415)
                    photo=ImageOps.exif_transpose(im).convert('RGB')
                    photo.info.clear()
                    name=f'{i:02}.jpg'
                    photo.save(tmp/name,quality=95,subsampling=0)
                    saved.append(dict(file=name,width=photo.width,height=photo.height))
                    photo.close()
            except (OSError,ValueError,Image.DecompressionBombError):abort(415)
        data=dict(school='fzu',kind=kind,place=place,description=note,photos=saved,videos=videos,received=stamp.isoformat(),status='pending',ticket=ticket)
        (tmp/'submission.json').write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf8')
        tmp.rename(parent/ticket)
        return {'ticket':ticket,'count':len(saved)+len(videos)},201
    finally:
        if tmp and tmp.exists():shutil.rmtree(tmp)
        slots.release()
if __name__=='__main__':
    if socket_path:
        serve(app,unix_socket=socket_path,unix_socket_perms="660",threads=2,max_request_body_size=122*1024**2,channel_timeout=500,expose_tracebacks=False)
    else:serve(app,host=os.getenv('CAMPUS_HOST','127.0.0.1'),port=int(os.getenv('CAMPUS_PORT','8276')),threads=6,max_request_body_size=123*1024**2,channel_timeout=90,expose_tracebacks=False)
