"""Jalankan di proses uji terpisah, tanpa server atau jaringan eksternal."""
import os
import unittest
os.environ.update(APP_ENV='development',DEMO_PASSWORD='contohUji',STAFF_PASSWORD='contohUji')
from app import app

class TestPinjam(unittest.TestCase):
    def test_alur(self):
        c=app.test_client()
        def check(expected,method,path,**payload):
            r=c.open('/api/'+path,method=method,json=payload)
            print(method,path,r.status_code,flush=True)
            self.assertEqual(r.status_code,expected,r.data)
            return r.get_json(silent=True)
        check(401,'GET','alat')
        check(201,'POST','register',nama='Nina',nim='003',password='contohUji')
        check(409,'POST','register',nama='Nina',nim='003',password='contohUji')
        check(200,'POST','login',login='003',password='contohUji')
        rows=check(200,'GET','alat')
        self.assertEqual((len(rows),sum(r['status']=='Tersedia' for r in rows)),(4,3))
        check(403,'GET','mahasiswa')
        check(403,'POST','peminjaman')
        check(204,'POST','logout')
        check(200,'POST','login',login='PT01',password='contohUji')
        check(409,'DELETE','alat/A01')
        check(409,'DELETE','mahasiswa/M01')
        check(409,'POST','peminjaman',mahasiswa_id='M02',alat_id='A01',batas='2026-12-18')
        p=check(201,'POST','peminjaman',mahasiswa_id='M02',alat_id='A03',batas='2026-12-18')
        self.assertEqual(check(200,'GET','alat/A03')['status'],'Dipinjam')
        check(200,'PATCH','peminjaman/'+p['id'],status='Dikembalikan')
        self.assertEqual(check(200,'GET','alat/A03')['status'],'Tersedia')
        check(204,'DELETE','peminjaman/'+p['id'])
        for k,fields in [('mahasiswa',dict(nama='Sari',nim='004',password='contohUji')),('alat',dict(nama='Kabel'))]:
            item=check(201,'POST',k,**fields)
            self.assertNotIn('pwd',item)
            url=k+'/'+item['id']
            check(200,'PATCH',url,nama=fields['nama']+' baru')
            self.assertEqual(check(200,'GET',url)['nama'],fields['nama']+' baru')
            check(204,'DELETE',url)
            check(404,'GET',url)
if __name__=='__main__':
    unittest.main()
