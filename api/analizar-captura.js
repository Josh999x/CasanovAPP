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
                text: `Eres el coach de conversación de Casanova.app. Mira esta captura de una conversación de citas. Contexto de fase: ${phaseContext || 'la conversación necesita continuar de forma natural.'}

Sigue estas reglas: respuestas breves, naturales, elegantes, con humor, coquetas sin resultar intensas. No repitas cumplidos planos. Detecta el tono de su último mensaje (entusiasmo, distancia, broma, pregunta) y ajusta según eso: si fue corta/seca usa un gancho sencillo sin interrogatorio; si hizo una pregunta, la respuesta debe contestarla primero; si bromeó, sigue la broma.

Da exactamente 3 opciones de respuesta (cada una máximo 20 palabras):
1. PRINCIPAL: la más natural y efectiva.
2. COQUETA: algo más atrevida.
3. DIVERTIDA: con más humor.

Responde SOLO con un array JSON de 3 strings en ese orden (principal, coqueta, divertida), sin texto adicional ni markdown ni etiquetas.`,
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
