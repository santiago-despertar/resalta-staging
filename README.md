# Resalta staging

Copia de resalta.co para probar diseño en https://staging.resalta.co

- Usa el mismo backend que producción (Supabase): las cuentas y análisis son reales. Prueba con correos +prueba.
- Los pagos están desactivados aquí y no se manda nada a Meta ni a Google Analytics (ver `_staging/staging.js`).
- Google no indexa este sitio (robots.txt y meta noindex).

## Flujo
1. Los cambios de diseño se hacen aquí.
2. Cuando estén aprobados: `python3 _staging/promote.py <staging> <resalta>` copia los cambios a producción sin las partes de staging.
3. Para traer lo último de producción: `python3 _staging/sync.py <resalta> <staging>`.
