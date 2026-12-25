import sys,subprocess,base64,re,os
job,out=sys.argv[1],sys.argv[2]; os.makedirs(out,exist_ok=True)
t=subprocess.run(['gh','api',f'repos/michaelcrosato/52in1/actions/jobs/{job}/logs'],capture_output=True,text=True).stdout
for l in t.splitlines():
    l=l[29:]
    if l.startswith('IMG '):
        _,n,b=l.split(' ',2); open(f'{out}/{n}.jpg','wb').write(base64.b64decode(b)); print('picture',n)
    elif re.search(r'opened in|walked|frames drawn|NO |browser check|rror',l): print(l[:400])
