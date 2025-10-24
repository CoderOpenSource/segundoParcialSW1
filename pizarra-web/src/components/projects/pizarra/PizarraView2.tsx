import { useEffect, useRef } from "react";
import * as fabric from "fabric";

export default function PizarraView2() {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const fabricCanvasRef = useRef<fabric.Canvas>();

    useEffect(() => {
        if (!canvasRef.current) return;

        const canvas = new fabric.Canvas(canvasRef.current, {
            width: window.innerWidth,
            height: window.innerHeight,
            backgroundColor: "#f8f9fa",
            selection: true,
        });

        fabricCanvasRef.current = canvas;

        canvas.on("object:modified", (e) => {
            const objeto = e.target;
            console.log("🟢 Objeto modificado:", objeto?.toJSON());
        });

        canvas.on("mouse:dblclick", (e) => {
            const target = e.target;
            if (target && target instanceof fabric.Textbox) {
                target.enterEditing();
                target.selectAll();
            }
        });

        return () => {
            canvas.dispose();
        };
    }, []);

    const agregarRectangulo = () => {
        fabricCanvasRef.current?.add(new fabric.Rect({
            left: 50, top: 50, width: 100, height: 80, fill: "blue"
        }));
    };

    const agregarCirculo = () => {
        fabricCanvasRef.current?.add(new fabric.Circle({
            left: 200, top: 100, radius: 40, fill: "green"
        }));
    };

    const agregarTexto = () => {
        fabricCanvasRef.current?.add(new fabric.Textbox("Doble clic para editar", {
            left: 300, top: 150, fontSize: 24, fill: "black", editable: true
        }));
    };

    const agregarLinea = () => {
        fabricCanvasRef.current?.add(new fabric.Line([50, 300, 250, 300], {
            stroke: "red", strokeWidth: 4
        }));
    };

    const agregarCheckbox = () => {
        const box = new fabric.Rect({
            width: 20, height: 20, fill: "#fff", stroke: "#000"
        });

        const check = new fabric.Text("✓", {
            fontSize: 20, fill: "#000", left: 3, top: -2
        });

        const checkbox = new fabric.Group([box, check], {
            left: 400, top: 200, hasControls: false
        });

        fabricCanvasRef.current?.add(checkbox);
    };

    const agregarBotonEditable = () => {
        const canvas = fabricCanvasRef.current;
        if (!canvas) return;

        // Crear fondo del botón
        const fondo = new fabric.Rect({
            width: 150,
            height: 40,
            fill: "#ddd",
            stroke: "#aaa",
            rx: 5,
            ry: 5,
            selectable: true,
        });

        // Crear texto editable
        const texto = new fabric.Textbox("Haz doble clic", {
            fontSize: 16,
            fill: "#000",
            width: 130,
            textAlign: "center",
            editable: true,
        });

        // Posición inicial común
        const left = 500;
        const top = 300;
        fondo.left = left;
        fondo.top = top;
        texto.left = left + 10;
        texto.top = top + 10;

        // Agregar ambos al canvas
        canvas.add(fondo);
        canvas.add(texto);

        // 🔄 Sincronizar movimiento
        fondo.on("moving", () => {
            texto.set({
                left: fondo.left! + 10,
                top: fondo.top! + 10,
            });
            canvas.requestRenderAll();
        });

        texto.on("moving", () => {
            fondo.set({
                left: texto.left! - 10,
                top: texto.top! - 10,
            });
            canvas.requestRenderAll();
        });
    };


    const agregarImagen = () => {
        const url = "https://via.placeholder.com/100x100";
        fabric.Image.fromURL(url, (img) => {
            img.set({
                left: 600,
                top: 100,
                scaleX: 1,
                scaleY: 1
            });
            fabricCanvasRef.current?.add(img);
        });
    };

    const activarDibujo = () => {
        const canvas = fabricCanvasRef.current;
        if (!canvas) return;

        canvas.isDrawingMode = !canvas.isDrawingMode;
        canvas.freeDrawingBrush.color = "black";
        canvas.freeDrawingBrush.width = 2;

        console.log("✏️ Dibujo libre:", canvas.isDrawingMode);
    };

    return (
        <div>
            <div className="p-4 flex flex-wrap gap-3">
                <button onClick={agregarRectangulo} className="px-4 py-2 bg-blue-500 text-white rounded">Rectángulo</button>
                <button onClick={agregarCirculo} className="px-4 py-2 bg-green-500 text-white rounded">Círculo</button>
                <button onClick={agregarTexto} className="px-4 py-2 bg-yellow-500 text-black rounded">Texto</button>
                <button onClick={agregarLinea} className="px-4 py-2 bg-red-500 text-white rounded">Línea</button>
                <button onClick={agregarCheckbox} className="px-4 py-2 bg-gray-700 text-white rounded">Checkbox</button>
                <button onClick={agregarBotonEditable} className="px-4 py-2 bg-purple-600 text-white rounded">Lista</button>
                <button onClick={agregarImagen} className="px-4 py-2 bg-pink-600 text-white rounded">Imagen</button>
                <button onClick={activarDibujo} className="px-4 py-2 bg-black text-white rounded">✏️ Dibujo Libre</button>
            </div>
            <canvas ref={canvasRef} />
        </div>
    );
}
