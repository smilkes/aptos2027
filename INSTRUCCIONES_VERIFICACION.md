# Catálogo de apartamentos — verificación real (prototipo)

**La página pública NO muestra apartamentos simplemente porque el anuncio abra.** Solo publica los que fueron confirmados por teléfono con una inmobiliaria en las últimas 48 horas. En la versión inicial, **cero apartamentos** cumplen ese requisito. El registro incluye **35 anuncios** históricos y nuevos (30 originales y cinco adicionales), incluso los descartados, para que no reaparezcan por error.

## Importante antes de publicar
1. En GitHub, abre **Settings → Secrets and variables → Actions → New repository secret**.
2. Crea el secreto `BOGOTA_PASSWORD`, con la **misma clave familiar** que ya usabas (no la escribas en el repositorio).
3. Sube `index.html`, `plantilla_clave.html`, `registro_para_verificar.csv`, `generar_sitio_verificado.py`, `revisar_enlaces.py` y `.github/workflows/actualizar.yml` conservando las carpetas. Puedes descomprimir el ZIP y subir su contenido.
4. En **Actions**, ejecuta **Caducar verificaciones antiguas → Run workflow**. GitHub Pages seguirá publicando `index.html` desde la rama `main`.

## Cómo confirmar un apartamento
Llama al **número oficial publicado de la inmobiliaria**. Di el código del apartamento y pregunta:
- ¿Está actualmente desocupado y se puede mostrar a una familia de tres adultos?
- ¿Precio total mensual, incluida administración?
- ¿Piso, ascensor y condiciones de ingreso?
- ¿Pueden programar visita? ¿Cuándo?
Anota el **nombre de quien confirma**, la **fecha y hora exactas** y quién de la familia llamó.

Si la inmobiliaria confirma que admite tres adultos y ofrece una visita, en `registro_para_verificar.csv` cambia `estado` a `CONFIRMADO` **solo si** recibiste respuesta directa. Completa obligatoriamente `confirmado_fecha` en ISO 8601, por ejemplo `2026-11-24T16:30:00-05:00`, `confirmado_por`, `persona_inmobiliaria`, `precio_total_confirmado` **como número entero en pesos (por ejemplo 1250000; incluye administración)**, `piso_ascensor_confirmados` y `visita_ofrecida`. Si no contestaron, deja `PENDIENTE`. Si desaparece o dicen que ya se arrendó, marca `NO_DISPONIBLE` y opcionalmente `link_check=ELIMINADO`.

**Cuando guardas el CSV en GitHub, la página se reconstruye.** Cada día vuelve a generarse para quitar confirmaciones de más de 48 horas. Si la automatización falla, **la página anterior puede seguir publicada**: comprueba Actions y vuelve a confirmar antes de visitar. No es una garantía ni un sistema de reservas. El chequeo de enlaces puede ayudar a detectar anuncios eliminados, pero *nunca* confirma que una vivienda esté libre.

## Correcciones verificadas
- N02, La Fragua, eliminado: el enlace redirige a `addeletedid=194282603`.
- C03 (Santa Isabel), eliminado previamente.
- Todas las demás propiedades quedan **PENDIENTES de una llamada**, aunque el anuncio abra.

Este prototipo no certifica seguridad de un bloque, alquiler a tres adultos, ni trayecto de 30 minutos. La información médica o familiar no debe incluirse en el sitio ni en el CSV.

## Qué sí automatiza
Cada día revisa enlaces y marca anuncios inequívocamente eliminados, además de caducar confirmaciones de 48 horas. Una página que abre solo significa que el anuncio sigue visible, **no que la vivienda esté libre**. Algunos portales bloquean robots; en ese caso la comprobación queda como desconocida y no se transforma en una confirmación.

## Alcance de la revisión completa
- **35 registros**: 30 anuncios originales (R01–R15 y C01–C15), N01 Santa Matilde, N02 La Fragua, N03 Veraguas, N04 Ciudad Montes y G01 Galerías.
- **Marcados NO DISPONIBLES**: C03 (Santa Isabel), N02 (La Fragua), N04 (Ciudad Montes).
- **DESCARTADOS por otras razones**: N03 (antiguo, piso alto, muy pequeño), G01 (sin contacto útil).
- **FUERA DE PRESUPUESTO**: C11 (Eduardo Santos, $1.568.000 total).
- **29 anuncios PENDIENTES**: no presentados como vacantes hasta confirmación humana.
- Los límites son **$1.500.000 total** salvo **Galerías: $1.600.000 total**. El generador no publica un importe confirmado por encima de estos topes.
- Pueden existir anuncios adicionales aparecidos en búsquedas y nunca incorporados al catálogo; no están afirmados como revisados.
