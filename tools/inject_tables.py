"""Injecte tables.json (produit par build_sprites.py) dans docs/index.html (constantes BRT et FRT)."""
import json,sys
idx=sys.argv[1] if len(sys.argv)>1 else '../docs/index.html'
tab=json.load(open('tables.json'))
s=open(idx,encoding='utf8').read()
a=s.find('const BRT=');fa=s.find('const FRT=');fb=s.find(';\n',fa)
assert a>0 and fa>a and fb>fa,'constantes BRT/FRT introuvables'
s=s[:a]+'const BRT='+json.dumps(tab['BR'],separators=(',',':'))+';\nconst FRT='+json.dumps(tab['FR'],separators=(',',':'))+s[fb:]
open(idx,'w',encoding='utf8').write(s);print('tables injectées dans',idx)
