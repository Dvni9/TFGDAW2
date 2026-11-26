# Figuras de la memoria LaTeX

Los diagramas principales de arquitectura (`arquitectura.tex`), modelo relacional (`modelo_er.tex`), casos de uso (`casos_uso.tex`) y flujo de caché (`flujo_cache.tex`) están generados de forma vectorial mediante TikZ directamente en LaTeX para garantizar resolución perfecta en PDF e impresión.

Si se desea incluir capturas de pantalla de la interfaz web en el Anexo o en el capítulo de implementación, pueden colocarse en esta carpeta (por ejemplo `ui_paddock.png`, `ui_telemetria.png`, `ui_porra.png`) e insertarse con `\includegraphics[width=\textwidth]{figuras/nombre.png}`.
