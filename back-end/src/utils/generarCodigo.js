// utils/generarCodigo.js

/**
 * Genera un código de 4 dígitos aleatorio como string.
 * @returns {string}
 */
const generarCodigo = () => {
    return Math.floor(1000 + Math.random() * 9000).toString(); // ejemplo: "4829"
};

module.exports = generarCodigo;
