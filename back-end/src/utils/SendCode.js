// services/enviarCodigo.js
/**
 * Construye el HTML del correo de verificación (compatible con clientes de correo).
 */
// services/enviarCodigo.js
const transactionalEmailApi = require("../config/email");
const SibApiV3Sdk = require("sib-api-v3-sdk");
function buildVerificationEmailHTML({
                                        codigo,
                                        appName = "PizarraPro",
                                        brand = {
                                            logoUrl: null, // e.g. "https://tu-cdn.com/logo.png"
                                            primary: "#4f46e5", // Indigo 600
                                            primaryDark: "#4338ca", // Indigo 700 (hover)
                                            bg: "#f6f7fb",
                                            cardBg: "#ffffff",
                                            text: "#111827",
                                            muted: "#6b7280",
                                        },
                                        expiresMinutes = 10,
                                        supportEmail = "soporte@pizarrapro.dev",
                                        actionUrl = null, // opcional: deeplink para verificar (si aplica)
                                        preheader = "Tu código de verificación para continuar.",
                                    }) {
    // Seguridad: escapa por si acaso (muy básico)
    const safe = String(codigo).replace(/[^0-9A-Za-z-]/g, "").slice(0, 12);
    const spaced = safe.split("").join(" ");

    // Estilos inline + media queries (algunos clientes las ignoran, pero no perjudica)
    return `
<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="x-apple-disable-message-reformatting">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${appName} • Código de verificación</title>
<style>
  /* Modo oscuro básico (algunos clientes lo soportan) */
  @media (prefers-color-scheme: dark) {
    .dark-bg { background-color: #0b0b0c !important; }
    .dark-card { background-color: #141416 !important; }
    .dark-text { color: #e5e7eb !important; }
    .dark-muted { color: #9ca3af !important; }
    .dark-border { border-color: #27272a !important; }
    .dark-btn { background-color: ${brand.primaryDark} !important; }
  }

  /* Mobile tweaks */
  @media (max-width: 600px) {
    .container { width: 100% !important; }
    .px-24 { padding-left: 16px !important; padding-right: 16px !important; }
    .py-32 { padding-top: 20px !important; padding-bottom: 20px !important; }
    .otp { font-size: 28px !important; letter-spacing: 8px !important; }
    .btn { width: 100% !important; }
  }
</style>
<!--[if mso]>
<style type="text/css">
  body, table, td { font-family: Arial, sans-serif !important; }
</style>
<![endif]-->
</head>
<body style="margin:0; padding:0; background:${brand.bg};" class="dark-bg">
  <!-- Preheader (oculto visualmente) -->
  <div style="display:none; max-height:0; overflow:hidden; opacity:0; mso-hide:all;">
    ${preheader}
  </div>

  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:${brand.bg};" class="dark-bg">
    <tr>
      <td align="center" style="padding:24px;">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="600" class="container" style="width:600px; max-width:100%;">
          <!-- Header -->
          <tr>
            <td align="center" style="padding: 12px 0;">
              ${
        brand.logoUrl
            ? `<img src="${brand.logoUrl}" alt="${appName}" width="120" style="display:block; height:auto; border:0; outline:none; text-decoration:none;">`
            : `<div style="font: 700 20px/1.2 -apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica,Arial,sans-serif; color:${brand.text};" class="dark-text">${appName}</div>`
    }
            </td>
          </tr>

          <!-- Card -->
          <tr>
            <td class="px-24" style="padding-left:24px; padding-right:24px;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"
                style="background:${brand.cardBg}; border-radius:16px; border:1px solid #e5e7eb;"
                class="dark-card dark-border">
                <tr>
                  <td class="py-32 px-24" style="padding:32px 28px;">
                    <h1 style="margin:0 0 8px 0; font: 700 22px/1.3 -apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica,Arial,sans-serif; color:${brand.text};" class="dark-text">
                      🔐 Verificá tu correo
                    </h1>
                    <p style="margin:0 0 16px 0; font: 400 14px/1.6 -apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica,Arial,sans-serif; color:${brand.muted};" class="dark-muted">
                      Usá este código para continuar en <strong style="color:${brand.text}" class="dark-text">${appName}</strong>.
                      Caduca en <strong>${expiresMinutes} minutos</strong>.
                    </p>

                    <!-- OTP -->
                    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin: 20px 0;">
                      <tr>
                        <td align="center">
                          <div
                            class="otp"
                            style="
                              display:inline-block;
                              font: 700 32px/1.2 'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;
                              letter-spacing: 10px;
                              color:${brand.text};
                              background:#eef2ff;
                              padding:14px 18px;
                              border-radius:12px;
                              border:1px solid #e0e7ff;
                            "
                          >
                            ${spaced}
                          </div>
                        </td>
                      </tr>
                    </table>

                    <!-- CTA opcional -->
                    ${
        actionUrl
            ? `
                    <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin: 4px auto 0 auto;">
                      <tr>
                        <td align="center" style="border-radius:10px; background:${brand.primary};">
                          <!--[if mso]>
                          <v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word"
                            href="${actionUrl}" style="height:44px; v-text-anchor:middle; width:260px;" arcsize="16%" stroke="f" fillcolor="${brand.primary}">
                            <w:anchorlock/>
                            <center style="color:#ffffff; font-family: Arial, sans-serif; font-size:16px; font-weight:bold;">
                              Verificar ahora
                            </center>
                          </v:roundrect>
                          <![endif]-->
                          <!--[if !mso]><!-- -->
                          <a href="${actionUrl}"
                            class="btn"
                            style="
                              display:inline-block;
                              padding:12px 22px;
                              font:700 16px/1 -apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica,Arial,sans-serif;
                              color:#ffffff; text-decoration:none;
                              background:${brand.primary};
                              border-radius:10px;
                            "
                            target="_blank" rel="noopener"
                          >Verificar ahora</a>
                          <!--<![endif]-->
                        </td>
                      </tr>
                    </table>
                        `
            : ""
    }

                    <!-- Info -->
                    <p style="margin:24px 0 0 0; font: 400 13px/1.7 -apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica,Arial,sans-serif; color:${brand.muted};" class="dark-muted">
                      Si no solicitaste este código, podés ignorar este mensaje. Para ayuda, respondé a este correo o
                      escribinos a <a href="mailto:${supportEmail}" style="color:${brand.primary}; text-decoration:none;">${supportEmail}</a>.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="padding:16px 24px 0;">
              <p style="margin:0; font: 400 11px/1.6 -apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica,Arial,sans-serif; color:${brand.muted};" class="dark-muted">
                © ${new Date().getFullYear()} ${appName}. Todos los derechos reservados.
              </p>
            </td>
          </tr>

          <tr><td style="height:24px;"></td></tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
}

/**
 * Versión de texto plano (para clientes sin HTML).
 */
function buildVerificationEmailText({
                                        codigo,
                                        appName = "PizarraPro",
                                        expiresMinutes = 10,
                                        actionUrl = null,
                                    }) {
    return `Tu código de verificación de ${appName}: ${codigo}

Este código expira en ${expiresMinutes} minutos.${actionUrl ? `

También podés verificar aquí:
${actionUrl}
` : ""}

Si no solicitaste este código, podés ignorar este mensaje.`;
}


/**
 * Envía un correo con un código de verificación (Brevo).
 * @param {string} destinatario
 * @param {string} codigo
 * @param {object} options Opciones de marca y contenido
 */
const enviarCodigo = async (destinatario, codigo, options = {}) => {
    const {
        appName = "ClassDiagram EA",
        sender = { name: "ClassDiagram EA", email: "samuel.inge.profe@gmail.com" }, // debe estar verificado en Brevo
        subject = "🔐 Tu código de verificación - ClassDiagram EA",
        brand = {
            logoUrl: "https://res.cloudinary.com/dkpuiyovk/image/upload/v1757193366/pngwing.com_48_yedcvl.png", // si tienes uno subido
            primary: "#111827",
            primaryDark: "#0b0f1a",
            bg: "#f6f7fb",
            cardBg: "#ffffff",
            text: "#111827",
            muted: "#6b7280",
        },
        expiresMinutes = 10,
        supportEmail = "soporte@classdiagram.dev",
        actionUrl = null,
        preheader = "Usá este código para verificar tu correo en ClassDiagram EA.",
    } = options;

    const email = new SibApiV3Sdk.SendSmtpEmail();

    email.to = [{ email: destinatario }];
    email.sender = sender;
    email.subject = subject;

    const htmlContent = buildVerificationEmailHTML({
        codigo,
        appName,
        brand,
        expiresMinutes,
        supportEmail,
        actionUrl,
        preheader,
    });
    const textContent = buildVerificationEmailText({
        codigo,
        appName,
        expiresMinutes,
        actionUrl,
    });

    email.htmlContent = htmlContent;
    email.textContent = textContent;

    try {
        const response = await transactionalEmailApi.sendTransacEmail(email);
        console.log("✅ Código enviado con éxito:", response?.messageId || response);
        return true;
    } catch (err) {
        console.error("❌ Error al enviar correo:", err?.response?.body || err?.message || err);
        return false;
    }
};

module.exports = enviarCodigo;
