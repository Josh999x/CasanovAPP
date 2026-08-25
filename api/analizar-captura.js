// ============================================================
// CASANOVA.APP — Función serverless para el Coach IA
// Ruta: /api/analizar-captura.js (Vercel la detecta automáticamente)
// Esto esconde tu clave de API — nunca llega al navegador del usuario.
// ============================================================

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método no permitido' });
  }

  const { imageBase64, mediaType, phaseContext } = req.body;

  if (!imageBase64) {
    return res.status(400).json({ error: 'Falta la imagen' });
  }

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY, // se configura en Vercel, nunca en el código
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 1000,
        messages: [
          {
            role: 'user',
            content: [
              { type: 'image', source: { type: 'base64', media_type: mediaType || 'image/jpeg', data: imageBase64 } },
              {
                type: 'text',
                text: `Eres un coach de conversación de citas. Contexto: ${phaseContext || 'la conversación necesita continuar de forma natural.'} Mira la captura y sugiere exactamente 3 mensajes cortos (máximo 20 palabras cada uno) que la persona podría enviar ahora, coherentes con el tono ya usado. Responde SOLO con un array JSON de 3 strings, sin texto adicional ni markdown.`,
              },
            ],
          },
        ],
      }),
    });

    const data = await response.json();
    const textBlock = (data.content || []).map((c) => c.text || '').join('');
    const clean = textBlock.replace(/```json|```/g, '').trim();
    const suggestions = JSON.parse(clean);

    return res.status(200).json({ suggestions });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'No se pudo analizar la captura' });
  }
}
