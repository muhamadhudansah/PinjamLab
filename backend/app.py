"""PinjamLab. Satu proses Flask untuk demo data di memori."""
from datetime import date
from threading import RLock

from flask import Flask, request, jsonify, session, abort
from werkzeug.exceptions import HTTPException
from werkzeug.security import generate_password_hash, check_password_hash

import config

app = Flask(__name__, static_folder=str(config.FRONTEND_DIR), static_url_path='')
app.config.update(SECRET_KEY=config.SECRET_KEY,
                  MAX_CONTENT_LENGTH=16384, SESSION_COOKIE_SAMESITE='Lax',
                  SESSION_COOKIE_SECURE=config.HTTPS_ONLY)
lock = RLock()
demo = config.DEMO_PASSWORD
staff = generate_password_hash(config.STAFF_PASSWORD)
students = {f'M0{i}': dict(id=f'M0{i}', nama=n, nim=f'00{i}', pwd=generate_password_hash(demo))
            for i,n in enumerate(['Dina','Rafi'],1)}
tools = {f'A0{i}': dict(id=f'A0{i}',nama=n) for i,n in enumerate(
         ['Proyektor','Kamera','Mikroskop','Multimeter'],1)}
loans = {f'P0{i}':dict(id=f'P0{i}', mahasiswa_id=f'M0{i}', alat_id=f'A0{i}',
                         batas=f'2026-12-{11+i}',status=s)
         for i,s in enumerate(['Dipinjam','Dikembalikan'],1)}
collections = {'alat':tools,'mahasiswa':students,'peminjaman':loans}
counts = {k:len(v) for k,v in collections.items()}

@app.errorhandler(HTTPException)
def error(e):
    return jsonify(error=e.description),e.code

@app.after_request
def headers(response):
    if request.path.startswith('/api/'):
        response.headers['Cache-Control']='no-store'
    return response

@app.get('/')
def home():
    return app.send_static_file('index.html')

@app.get('/api/health')
def health():
    return jsonify(status='ok')

def public(row):
    return {k:v for k,v in row.items() if k!='pwd'}

def payload():
    data=request.get_json()
    if not isinstance(data,dict) or not all(isinstance(v,str) for v in data.values()):
        abort(400,'Gunakan objek JSON dengan nilai teks.')
    return data

def field(data,key):
    val=data.get(key,'').strip()
    if not 1<=len(val)<=80:
        abort(400,'Lengkapi '+key+' (maksimal 80 karakter).')
    return val

def user():
    uid=session.get('uid')
    if uid=='PT01':
        return dict(id=uid,nama='Petugas',role='petugas')
    if uid in students:
        return dict(id=uid,nama=students[uid]['nama'],role='mahasiswa')
    abort(401,'Silakan masuk kembali.')

def next_id(kind):
    counts[kind]+=1
    return kind[0].upper()+str(counts[kind]).zfill(2)

def save_student(data,old=None):
    if old: data={**public(old),**data}
    nim=field(data,'nim')
    if not (nim.isascii() and nim.isdigit() and 3<=len(nim)<=20):
        abort(400,'NIM harus terdiri dari 3–20 angka.')
    if any(s['nim']==nim and s is not old for s in students.values()):
        abort(409,'NIM sudah terdaftar.')
    name=field(data,'nama')
    pw=data.get('password','')
    if not old or pw:
        if not 8<=len(pw)<=128:
            abort(400,'Gunakan kata sandi 8–128 karakter.')
        hashed=generate_password_hash(pw)
    else:
        hashed=old['pwd']
    uid=old['id'] if old else next_id('mahasiswa')
    students[uid]=dict(id=uid,nim=nim,nama=name,pwd=hashed)
    return public(students[uid])

@app.get('/api/me')
def me():
    with lock:
        return jsonify(user())

@app.post('/api/register')
def register():
    with lock:
        return jsonify(save_student(payload())),201

@app.post('/api/login')
def login():
    data=payload()
    with lock:
        key=field(data,'login')
        s=next((s for s in students.values() if s['nim']==key),None)
        hashed=staff if key=='PT01' else s['pwd'] if s else None
        if not hashed or not check_password_hash(hashed,data.get('password','')):
            abort(401,'ID atau kata sandi salah.')
        session.clear()
        session['uid']='PT01' if key=='PT01' else s['id']
        return jsonify(user())

@app.post('/api/logout')
def logout():
    payload()
    session.clear()
    return '',204

def active(aid,exclude=None):
    return next((p for p in loans.values() if p['alat_id']==aid and
                 p['id']!=exclude and p['status']=='Dipinjam'),None)

def view(kind,row):
    out=public(row)
    if kind=='alat':
        p=active(row['id'])
        out.update(status='Dipinjam' if p else 'Tersedia',batas=p['batas'] if p else None)
    if kind=='peminjaman':
        out.update(mahasiswa=students[row['mahasiswa_id']]['nama'],alat=tools[row['alat_id']]['nama'])
    return out

@app.route('/api/<kind>', methods=['GET','POST'])
@app.route('/api/<kind>/<uid>', methods=['GET','PATCH','DELETE'])
def crud(kind,uid=None):
    if kind not in collections:
        abort(404,'Koleksi tidak ditemukan.')
    with lock:
        if user()['role']!='petugas' and not (kind=='alat' and request.method=='GET'):
            abort(403,'Khusus petugas.')
        db=collections[kind]
        old=db.get(uid)
        if uid and not old:
            abort(404,'Data tidak ditemukan.')
        if request.method=='GET':
            return jsonify(view(kind,old) if old else [view(kind,x) for x in db.values()])
        data=payload()
        if request.method=='DELETE':
            if kind!='peminjaman' and any(p[kind+'_id']==uid for p in loans.values()):
                abort(409,'Data masih dirujuk oleh transaksi.')
            del db[uid]
            return '',204
        if kind=='mahasiswa':
            result=save_student(data,old)
        elif kind=='alat':
            name=field(data,'nama')
            uid=uid or next_id(kind)
            db[uid]=dict(id=uid,nama=name)
            result=view(kind,db[uid])
        else:
            refs=old or data
            mid,aid=field(refs,'mahasiswa_id'),field(refs,'alat_id')
            if mid not in students or aid not in tools:
                abort(400,'Mahasiswa atau alat tidak ditemukan.')
            due=data.get('batas',refs.get('batas',''))
            try:
                due=date.fromisoformat(due).isoformat()
            except ValueError:
                abort(400,'Tanggal tidak valid.')
            state=data.get('status',old['status']) if old else 'Dipinjam'
            if state not in ('Dipinjam','Dikembalikan'):
                abort(400,'Status tidak valid.')
            if state=='Dipinjam' and active(aid,uid):
                abort(409,'Alat sedang dipinjam.')
            uid=uid or next_id(kind)
            db[uid]=dict(id=uid,mahasiswa_id=mid,alat_id=aid,batas=due,status=state)
            result=view(kind,db[uid])
        return jsonify(result),200 if old else 201

if __name__=='__main__':
    if config.DEMO_PASSWORD_ACAK:
        print('Kata sandi demo sementara untuk 001 dan 002:',demo,flush=True)
        if config.STAFF_PASSWORD==demo:
            print('PT01 memakai kata sandi demo yang sama.',flush=True)
    app.run(host=config.HOST,port=config.PORT,debug=False)
