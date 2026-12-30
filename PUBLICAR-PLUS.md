# Resalta Plus: orden para publicarlo en resalta.co
El sitio y el servidor tienen que salir juntos. Si solo sale uno, los precios no coinciden.
1. Poner la misma fecha y hora de salida en `ILIMITADO_HASTA` (assets/js/config.js) y en el secreto `COMPLETO_ILIMITADO_HASTA`. Quien compró Completo antes conserva análisis ilimitados.
2. Desplegar: create-checkout, upgrade-order, suscripcion, stripe-webhook, admin y avisos-cobro (nueva).
3. Cron diario que llame por POST a avisos-cobro. Sin esto no se vende Plus: la página promete el aviso.
4. Pasar el sitio (stg/promote.py).
5. Prueba real con una cuenta de testers ($10): Esencial, mejora, Plus, cancelar.
