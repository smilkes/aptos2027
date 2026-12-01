#!/usr/bin/env python3
# Fail-closed catalog build. Live ad is never proof of vacancy.
import csv,os,re,base64,html,urllib.parse,datetime
from pathlib import Path
from collections import defaultdict
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives import hashes
root=Path(__file__).resolve().parent
rows=list(csv.DictReader((root/'registro_para_verificar.csv').open(encoding='utf-8-sig',newline='')))
now=datetime.datetime.now(datetime.timezone.utc)
confirm=[]
def monto_cop(value):
 digits=re.sub(r'[^0-9]','',value or '')
 return int(digits) if digits else None
for r in rows:
 if r['estado'].strip().upper()!='CONFIRMADO':continue
 if not all(r.get(k,'').strip() for k in ['confirmado_fecha','confirmado_por','persona_inmobiliaria','precio_total_confirmado','piso_ascensor_confirmados','visita_ofrecida']): continue
 try: when=datetime.datetime.fromisoformat(r['confirmado_fecha'].replace('Z','+00:00'))
 except ValueError:continue
 if when.tzinfo is None:continue
 if not datetime.timedelta(0)<=now-when<=datetime.timedelta(hours=48):continue
 if r.get('link_check','').strip().upper() in ['ELIMINADO','NO_DISPONIBLE']:continue
 # Confirmed monthly amount MUST be entered as an integer COP value, e.g. 1250000.
 total=monto_cop(r['precio_total_confirmado'])
 limite=1600000 if r['barrio'].strip().lower()=='galerías' else 1500000
 if total is None or total>limite:continue
 if not r['telefono'].strip() or not r['enlace'].strip():continue
 confirm.append(r)

def esc(x):return html.escape(str(x),quote=True)
sections=[]
by=defaultdict(list)
for r in confirm:by[r['barrio']].append(r)
for barrio in sorted(by):
 q=urllib.parse.quote(f'{barrio}, Bogotá, Colombia')
 route='https://www.google.com/maps/dir/?api=1&origin='+q+'&destination='+urllib.parse.quote('Avenida Jimenez Carrera 7 Bogotá Colombia')+'&travelmode=transit'
 iframe='https://maps.google.com/maps?q='+q+'&z=14&output=embed'
 cards=[]
 for r in by[barrio]:
  cards.append(f'''<article><h3>{esc(r['precio_total_confirmado'])} · {esc(r['caracteristicas'])}</h3><p><strong>Inmobiliaria:</strong> {esc(r['inmobiliaria'])}</p><p><strong>Teléfono de contacto:</strong> <a href="tel:{esc(re.sub('[^0-9+]','',r['telefono']))}">{esc(r['telefono'])}</a></p><p><strong>Referencia:</strong> {esc(r['referencia'])}</p><p><strong>Piso/ascensor:</strong> {esc(r['piso_ascensor_confirmados'])}</p><p><strong>Visita:</strong> {esc(r['visita_ofrecida'])}</p><p><strong>Confirmado:</strong> {esc(r['confirmado_fecha'])} (hace menos de 48 horas)</p><a href="{esc(r['enlace'])}" target="_blank" rel="noopener noreferrer">VER ANUNCIO</a></article>''')
 sections.append(f'''<section><h2>{esc(barrio)}</h2><p>Entorno por revisar en persona: entrada, iluminación, calles residenciales y recorrido al transporte. La seguridad y el tiempo de viaje NO están verificados.</p><div class="map"><iframe loading="lazy" title="Mapa de {esc(barrio)}" src="{esc(iframe)}"></iframe></div><p><a href="{esc(route)}" target="_blank" rel="noopener noreferrer">CONSULTAR TRANSPORTE AL SECTOR ESMERALDERO</a></p>{''.join(cards)}</section>''')
content=''.join(sections) if confirm else '''<div class="empty"><h2>Por ahora no hay apartamentos confirmados.</h2><p>Seguimos revisando las opciones con las inmobiliarias. No hace falta llamar por los anuncios anteriores.</p></div>'''
page=f'''<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow,noarchive"><title>Apartamentos verificados — Bogotá</title><style>*{{box-sizing:border-box}}body{{margin:0;background:#f4f7f6;color:#183136;font:21px/1.5 system-ui,Arial,sans-serif}}header{{background:#153b44;color:white;padding:20px}}.wrap{{max-width:770px;margin:auto;padding:18px}}h1{{font-size:33px;line-height:1.1}}h2{{font-size:27px}}article,.empty,section,.warn{{border-radius:14px;background:white;padding:19px;margin:16px 0;border:2px solid #c1d0cf}}.warn{{background:#fff4df;border-color:#b78121}}a{{color:#10577c;font-weight:bold}}article a{{display:block;padding:12px 0}}.map{{height:230px;overflow:hidden}}iframe{{width:100%;height:100%;border:0}}.tiny{{font-size:16px}}@media(max-width:420px){{h1{{font-size:29px}}body{{font-size:20px}}}}</style></head><body><header><div class="wrap"><h1>Apartamentos en Bogotá</h1><p>PROTOTIPO FAMILIAR — {len(confirm)} opción(es) confirmada(s) recientemente</p></div></header><main class="wrap"><div class="warn"><strong>ANTES DE VISITAR:</strong> La disponibilidad puede cambiar. Confirma de nuevo con la inmobiliaria antes de salir. No pagues anticipos ni envíes documentos sin comprobar quién arrienda.</div><p>Esta página solo muestra apartamentos confirmados directamente con una inmobiliaria en las últimas 48 horas y con información sobre precio y visita. Un anuncio en internet NO cuenta como confirmación.</p>{content}<p class="tiny">Última generación: {esc(now.strftime('%Y-%m-%d %H:%M UTC'))}. Los mapas muestran el barrio, no la dirección exacta; no se certifica seguridad ni trayecto menor de 30 minutos.</p></main></body></html>'''
passphrase=os.environ.get('BOGOTA_PASSWORD','')
if not passphrase:raise SystemExit('BOGOTA_PASSWORD no está configurada: no se generó el sitio')
salt=os.urandom(16);iv=os.urandom(12);iterations=310000
kdf=PBKDF2HMAC(algorithm=hashes.SHA256(),length=32,salt=salt,iterations=iterations)
payload=AESGCM(kdf.derive(passphrase.encode())).encrypt(iv,page.encode(),b'apartamentos-bogota-v1')
wrapper=(root/'plantilla_clave.html').read_text(encoding='utf-8')
pattern=r"const salt='[^']+', iv='[^']+', payload='[^']+', iters=310000;"
replacement=f"const salt='{base64.b64encode(salt).decode()}', iv='{base64.b64encode(iv).decode()}', payload='{base64.b64encode(payload).decode()}', iters=310000;"
assert re.search(pattern,wrapper)
(root/'index.html').write_text(re.sub(pattern,replacement,wrapper),encoding='utf-8')
print(f'Publicados: {len(confirm)} apartamentos con confirmación directa vigente. Otros: {len(rows)-len(confirm)} no publicados.')
