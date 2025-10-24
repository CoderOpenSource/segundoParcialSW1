from flask import Flask, request, jsonify
from detector import detectar_objetos

app = Flask(__name__)
@app.route('/procesar', methods=['POST'])
def procesar():
    archivo = request.files.get('imagen')
    if not archivo:
        return jsonify({"error": "No se envió ninguna imagen"}), 400

    ruta_temporal = 'temp.png'
    archivo.save(ruta_temporal)

    objetos = detectar_objetos(ruta_temporal)

    print("📷 Imagen recibida y procesada.")
    print("📦 Objetos detectados:", objetos)

    return jsonify({ "objetos": objetos })

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5001)
