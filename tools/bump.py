#!/usr/bin/env python3
"""ออกเวอร์ชันใหม่: python3 tools/bump.py 2.2.0 "ข้อความสั้น ๆ"
ตั้งเลขเวอร์ชันใน js/version.js, version.json และต่อท้าย ?v= ให้ทุกไฟล์ css/js ใน index.html และ find.html (กันเบราว์เซอร์ใช้ไฟล์เก่า)"""
import sys,re,json,datetime,os
os.chdir(os.path.join(os.path.dirname(__file__),'..'))
v=sys.argv[1];note=sys.argv[2] if len(sys.argv)>2 else ''
p='js/version.js';s=open(p,encoding='utf-8').read()
s=re.sub(r"APP_VERSION='[^']*'",f"APP_VERSION='{v}'",s);s=re.sub(r"APP_BUILD='[^']*'",f"APP_BUILD='{datetime.date.today()}'",s)
open(p,'w',encoding='utf-8').write(s)
json.dump({'version':v,'note':note,'date':str(datetime.date.today())},open('version.json','w',encoding='utf-8'),ensure_ascii=False)
for f in ['index.html','find.html']:
    h=open(f,encoding='utf-8').read()
    h=re.sub(r'((?:src|href)="(?:js|css)/[^"?]+\.(?:js|css))(\?v=[^"]*)?"',lambda m:f'{m.group(1)}?v={v}"',h)
    open(f,'w',encoding='utf-8').write(h)
print('version',v)
