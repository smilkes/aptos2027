#!/usr/bin/env python3
"""Checks unmistakable deletions only. Never sets availability to CONFIRMADO."""
from pathlib import Path
import csv, urllib.request, urllib.error
root=Path(__file__).resolve().parent
path=root/'registro_para_verificar.csv'
with path.open(encoding='utf-8-sig',newline='') as f:
 reader=csv.DictReader(f); cols=reader.fieldnames; rows=list(reader)
for r in rows:
 if r['estado'].upper()=='NO_DISPONIBLE' or r['link_check']=='ELIMINADO':continue
 try:
  req=urllib.request.Request(r['enlace'],headers={'User-Agent':'Mozilla/5.0 (compatible; apartment-link-check/1.0)'})
  with urllib.request.urlopen(req,timeout=12) as resp:
   final=resp.url.lower();status=resp.status
  if status in (404,410) or 'addeletedid=' in final:
   r['link_check']='ELIMINADO';r['estado']='NO_DISPONIBLE'
  else:r['link_check']='ANUNCIO_ABRE_NO_CONFIRMA_VACANCIA'
 except urllib.error.HTTPError as e:
  if e.code in (404,410):r['link_check']='ELIMINADO';r['estado']='NO_DISPONIBLE'
  else:r['link_check']='NO_SE_PUDO_COMPROBAR'
 except Exception:r['link_check']='NO_SE_PUDO_COMPROBAR'
with path.open('w',encoding='utf-8-sig',newline='') as f:
 w=csv.DictWriter(f,fieldnames=cols);w.writeheader();w.writerows(rows)
print('Verificados enlaces (NO disponibilidad):',len(rows))
