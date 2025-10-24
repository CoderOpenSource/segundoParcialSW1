// services/enviarInvitacion.js
const transactionalEmailApi = require('../config/email');
const SibApiV3Sdk = require('sib-api-v3-sdk');

/**
 * Envía un correo con el enlace de invitación.
 * @param {string} destinatario - Email del usuario invitado.
 * @param {string} nombreProyecto - Nombre del proyecto.
 * @param {string} enlaceInvitacion - URL con el token de invitación.
 */
const enviarInvitacion = async (destinatario, nombreProyecto, enlaceInvitacion) => {
    const email = new SibApiV3Sdk.SendSmtpEmail();

    email.to = [{ email: destinatario }];
    email.sender = {
        name: 'PizarraPro - UAGRM',
        email: 'samuel.inge.profe@gmail.com',
    };
    email.subject = `📩 Invitación al proyecto "${nombreProyecto}"`;
    email.htmlContent = `
        <div style="font-family: Arial, sans-serif; padding: 20px; background-color: #f9f9f9; color: #333;">
            <h2 style="color: #10b981;">📥 ¡Has sido invitado a colaborar!</h2>
            <p>Fuiste invitado a unirte al proyecto <strong>${nombreProyecto}</strong> en <strong>PizarraPro</strong>.</p>
            <p>Haz clic en el siguiente enlace para aceptar la invitación:</p>
            <div style="margin: 20px 0;">
                <a href="${enlaceInvitacion}" style="background-color: #6366f1; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; display: inline-block;">Unirme al Proyecto</a>
            </div>
            <p>Este enlace puede tener una expiración o límite de uso.</p>
            <hr style="margin: 30px 0;">
            <p style="font-size: 13px; color: #777;">Si no esperabas esta invitación, puedes ignorar este correo.</p>
        </div>
    `;

    try {
        const response = await transactionalEmailApi.sendTransacEmail(email);
        console.log("✅ Invitación enviada con éxito:", response.messageId || response);
        return true;
    } catch (err) {
        console.error("❌ Error al enviar invitación:", err.response?.body || err.message);
        return false;
    }
};

module.exports = enviarInvitacion;
