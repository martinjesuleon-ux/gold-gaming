# GOLD GAMING — punto de continuidad

Fecha: 1 de diciembre de 2026.

- RC174 `886bfc47650d8347c11ceab1ff34ae30b0dff527`: instalación confirmada mediante captura del VPS.
- RC175 `fbc789c11506d5debeb0f613782d7b1ea1254d26` (`rc175-luminous-textures`): publicada; instalador entregado, 10 comprobaciones técnicas aprobadas. Instalación no confirmada. Texturas procedurales de plasma, niebla y halos, caché limitada a 40. Sin cambios de combate.
- RC176 `rc176-special-impact-budget`: rama creada desde RC175. Pendiente implementar y probar el presupuesto de texturas por fotograma y área de dibujo, impactos EMP-01 y SMB-01, absorción ISH-01, sin cambiar mecánicas. No hay actualización RC176 jugable todavía.

## Requisitos que conservar
- GOLD, GOLD 3D y CLÁSICO; calidad adaptable, prioridad para nave propia, efectos sin ocultar nave.
- RSB-75 aprobada: pulsos láser gruesos y lentos, múltiples pulsos visuales por una ráfaga, daño x6 y enfriamiento de 3 s sin multiplicar el daño por animación.
- Las ocho tecnologías y las 17 habilidades de nave; arsenal de habilidades con ranuras normales y Premium, iconos, duración y recarga.
- Cápsula Aegis fija, radio real 350, cruces verdes, niebla luminosa y partículas; aún requiere más acabado visual.
- Mejoras RC171–RC175 en escudos, reparación grupal, efectos ofensivos, propulsión y camuflaje; FPS y apariencia reales pendientes de validación.

## Instalación
VPS /opt/goldgaming/game, goldgaming.service, puerto 3001. Aplicar únicamente diff de commits precisos con git apply --check, respaldo y rollback, node --check, comprobar HTTP contra archivos. No usar reset --hard, clean ni reemplazo completo de archivos locales. Reiniciar servicio solo si se modifica servidor. No modificar DB. Confirmar versión instalada antes de decidir base del parche.
