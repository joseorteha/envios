"""Convierte la salida real de pytest (salida_pytest.txt) en imágenes PNG para el documento.

No modifica el texto: solo lo dibuja con letra monoespaciada y parte las líneas largas.
Requiere PyMuPDF (pip install pymupdf).  Uso:  python generar_evidencia.py
"""

import textwrap
from pathlib import Path

import pymupdf as fitz

AQUI = Path(__file__).resolve().parent
COLUMNAS = 96
TAM = 9.0  # puntos
INTERLINEA = TAM * 1.32
MARGEN = 14
FUENTE = Path("C:/Windows/Fonts/consola.ttf")
GUINDA = (0x9F / 255, 0x22 / 255, 0x41 / 255)
VERDE = (0.10, 0.45, 0.20)


def lineas_de(texto):
    salida = []
    for linea in texto.splitlines():
        salida.extend(textwrap.wrap(linea, COLUMNAS, break_long_words=True, subsequent_indent="    ") or [""])
    return salida


def dibujar(lineas, destino):
    ancho = 2 * MARGEN + COLUMNAS * TAM * 0.55
    alto = 2 * MARGEN + len(lineas) * INTERLINEA
    doc = fitz.open()
    pagina = doc.new_page(width=ancho, height=alto)
    pagina.draw_rect(pagina.rect, color=(0.75, 0.75, 0.75), fill=(0.97, 0.97, 0.96), width=1)
    pagina.insert_font(fontname="mono", fontfile=str(FUENTE))
    y = MARGEN + TAM
    for linea in lineas:
        color = (0.12, 0.12, 0.12)
        if "PASSED" in linea or " passed" in linea:
            color = VERDE
        elif linea.startswith("====") or linea.startswith("- generated"):
            color = GUINDA
        pagina.insert_text((MARGEN, y), linea, fontname="mono", fontsize=TAM, color=color)
        y += INTERLINEA
    pagina.get_pixmap(dpi=200).save(destino)
    print(f"{destino.name}: {len(lineas)} líneas")


def main():
    texto = (AQUI / "salida_pytest.txt").read_text(encoding="utf-8")
    lineas = lineas_de(texto)
    corte = next(i for i, l in enumerate(lineas) if "tests/test_usuarios.py" in l)
    dibujar(lineas[:corte], AQUI / "evidencia_pytest_1.png")
    dibujar(lineas[corte:], AQUI / "evidencia_pytest_2.png")


if __name__ == "__main__":
    main()
