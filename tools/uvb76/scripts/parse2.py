import re, json, collections
import os
ALL=os.environ.get('UVB_ALL','data/all.txt')     # другой снимок журнала
RECS=os.environ.get('UVB_RECS','data/recs.json')
lat = {'Shch':'Щ','Zh':'Ж','Kh':'Х','Ts':'Ц','Ch':'Ч','Sh':'Ш','Ye':'Е','Yu':'Ю','Ya':'Я','Yo':'Ё',"'":'Ь','J':'Й','Y':'Ы'}
single = str.maketrans({'A':'А','B':'Б','V':'В','G':'Г','D':'Д','E':'Э','Z':'З','I':'И','K':'К','L':'Л','M':'М','N':'Н','O':'О','P':'П','R':'Р','S':'С','T':'Т','U':'У','F':'Ф','C':'Ц','H':'Х','X':'Х'})
homo = str.maketrans({'A':'А','B':'В','C':'С','E':'Е','H':'Н','K':'К','M':'М','O':'О','P':'Р','T':'Т','X':'Х','Y':'У','R':'Р','I':'І'})
def norm(w):
    if re.fullmatch(r"[A-Za-z']+", w) and re.search(r"[a-z']", w):   # транслит
        s=w
        for k in ['Shch','Zh','Kh','Ts','Ch','Sh','Ye','Yu','Ya','Yo',"'"]:
            s=s.replace(k,lat[k]).replace(k.upper(),lat[k]) if k!="'" else s.replace("'",'Ь')
        s=s.replace('J','Й').replace('Y','Ы')
        return s.translate(single).upper()
    if re.fullmatch(r"[A-Z]+", w) and len(w)>2:  # чистая латиница заглавными (KAMASIT, SKLONNYJ)
        s=w
        for k,v in [('SHCH','Щ'),('ZH','Ж'),('KH','Х'),('TS','Ц'),('CH','Ч'),('SH','Ш'),('YE','Е'),('YU','Ю'),('YA','Я'),('YO','Ё'),('J','Й'),('Y','Ы')]: s=s.replace(k,v)
        return s.translate(single)
    # смешанное: латинские буквы-двойники
    for k,v in [('Ye','Е'),('Zh','Ж'),('Yu','Ю'),('Ya','Я'),('YJ','ЫЙ'),('YA','ЯЯ'[0])]: w=w.replace(k,v)
    w=w.replace('J','Й').replace('Y','Ы') if re.search('[А-Я]',w) else w
    return w.translate(homo).replace('І','И').replace('Z','З').replace('h','').replace('U','У').replace('G','Г').replace('N','Н').replace('V','В').replace('D','Д').replace('F','Ф').replace('L','Л').replace('S','С').replace('J','Й').replace('Q','К').replace('W','В').upper()
R=[]
first=collections.Counter(l.split('\t')[2].split()[0] for l in open(ALL,encoding='utf-8') if l.count('\t')>=2 and l.split('\t')[2].split())
CALLS={norm(t) for t,c in first.items() if c>=2}
for n,line in enumerate(open(ALL,encoding='utf-8'),1):
    p=line.rstrip('\n').split('\t')
    if len(p)<3: continue
    date,time,text=p[0],p[1],' '.join(p[2:])
    toks=text.split()
    words=[]
    for i,t in enumerate(toks):
        nxt=toks[i+1] if i+1<len(toks) else ''
        if re.fullmatch(r"[A-Za-zА-ЯЁа-яё'?]{3,}",t) and re.fullmatch(r"[\d?()]{2,8}",nxt) and len(re.sub(r'\D','',nxt))!=5:
            nums=[]
            for u in toks[i+1:]:
                if re.fullmatch(r"[\d?()]+",u): nums.append(u)
                else: break
            if norm(t) not in CALLS: words.append((norm(t),''.join(nums)))
    R.append(dict(n=n,date=date,y=int(date[6:10]),m=int(date[3:5]),d=int(date[:2]),time=time,text=text,words=words))
json.dump(R,open(RECS,'w'),ensure_ascii=False)
W=[w for r in R for w,_ in r['words']]
print(len(R),len(W),len(set(W)), sum(1 for r in R if not r['words']))
