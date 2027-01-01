# vodka saves -> cnf saves: python vodka2cnf.py <...\saves\<user>\<scid>> <new folder ...\scid-...>. Reads the first, makes the second.
import os,struct,sys,hashlib
if len(sys.argv)!=3: sys.exit('Usage: python vodka2cnf.py <vodka folder with the NAME~hash folders> <new folder scid-...>')
src,dst=sys.argv[1:]
def fnv(s):
    h=0xcbf29ce484222325
    for c in s.encode(): h=((h^c)*0x100000001b3)&0xffffffffffffffff
    return h
def strings(b):
    out=[];i=0
    while i<len(b):
        n,=struct.unpack_from('<I',b,i);out.append(b[i+4:i+4+n].decode());i+=4+n
    return out
S=lambda t:struct.pack('<I',len(t))+t.encode()
if os.path.exists(dst): sys.exit('already there: '+dst)
plan=[]
for d in sorted(os.listdir(src)):
    name,h=d.rsplit('~',1);v=max(os.listdir(f'{src}/{d}'),key=lambda x:int(x[1:]));p=f'{src}/{d}/{v}/'
    m=strings(open(p+'manifest','rb').read())
    assert m[0]==name and m[2:]==['Save Game Data','Save Game Header'],(d,m)
    data,head=open(p+'0','rb').read(),open(p+'1','rb').read()
    assert len(head)==296 and len(data)>1000,(d,len(head),len(data))
    plan.append((name,h,fnv(name),data,head,S(m[0])+S(m[1])+struct.pack('<I',2)+S('Save Game Header')+S('Save Game Data'),p))
for name,h,f,data,head,man,p in plan:
    o=f'{dst}/{h}/v1/';os.makedirs(o)
    for n,b in (('0',head),('1',data),('manifest',man)): open(o+n,'wb').write(b)
    for n,q in (('0','1'),('1','0')): os.utime(o+n,(os.stat(p+q).st_mtime,)*2)
    os.utime(o+'manifest',(os.stat(p+'0').st_mtime,)*2)
    print(name,h,'name hash ok' if f'{f:016x}'==h else f'name hash {f:016x}',len(data),hashlib.sha256(data).hexdigest()[:10])
