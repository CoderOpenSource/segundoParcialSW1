import cv2
import math

def bgr_a_hex(color_bgr):
    b, g, r = map(int, color_bgr)
    return "#{:02x}{:02x}{:02x}".format(r, g, b)

def es_color_muy_claro(color_bgr, umbral=200):
    b, g, r = color_bgr
    return (r + g + b) / 3 > umbral

def detectar_objetos(ruta_imagen):
    img = cv2.imread(ruta_imagen)
    gris = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    _, binarizada = cv2.threshold(gris, 127, 255, cv2.THRESH_BINARY_INV)
    contornos, _ = cv2.findContours(binarizada, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

    elementos = []

    for contorno in contornos:
        x, y, w, h = cv2.boundingRect(contorno)
        region = img[y:y+h, x:x+w]
        color_bgr = cv2.mean(region)[:3]
        color_hex = "#f87171" if es_color_muy_claro(color_bgr) else bgr_a_hex(color_bgr)

        area = cv2.contourArea(contorno)
        perimetro = cv2.arcLength(contorno, True)

        if perimetro == 0:
            continue

        circularidad = 4 * math.pi * area / (perimetro ** 2)
        aspect_ratio = w / h

        if 0.8 < aspect_ratio < 1.2 and circularidad > 0.75:
            elementos.append({
                "tipo": "circle",
                "x": x + 40,
                "y": y + 40,
                "radius": 40,
                "color": color_hex
            })
        else:
            elementos.append({
                "tipo": "rect",
                "x": x,
                "y": y,
                "width": 80,
                "height": 60,
                "color": color_hex
            })

    return elementos
