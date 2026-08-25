// ============================================================
// CASANOVA.APP — Generador de aperturas a partir de un perfil
// Ruta: /api/generar-apertura.js (Vercel la detecta automáticamente)
// ============================================================

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método no permitido' });
  }

  const { imageBase64, mediaType, bioText } = req.body;

  if (!imageBase64 && !bioText) {
    return res.status(400).json({ error: 'Falta la captura del perfil o la biografía' });
  }

  const content = [];
  if (imageBase64) {
    content.push({ type: 'image', source: { type: 'base64', media_type: mediaType || 'image/jpeg', data: imageBase64 } });
  }

  const promptText = `Eres un coach de conversación de citas especializado en aperturas cortas y con gancho para Instagram. Analiza el perfil (foto y/o biografía) que te paso${bioText ? `. Biografía del perfil: "${bioText}"` : ''}.

Genera exactamente 3 mensajes de apertura, siguiendo ESTE estilo exacto de referencia (imítalo en tono y longitud, no en contenido literal):
- "Foto 3. Necesito contexto. Ya."
- "Tu perfil tiene mejor ritmo que mi playlist. Y eso ya es decir algo."
- "He visto tus fotos y me he dado cuenta de una cosa."
- "El algoritmo no suele acertar tanto. Aquí sospecho que hizo trampa."
- "Tienes cara de risueña y tímida a la vez. Rara combinación."

Reglas estrictas:
- Máximo 12 palabras por frase. Corto es mejor que largo — es un disparo, no una ráfaga.
- Cada frase debe reaccionar a algo CONCRETO del perfil (una foto específica, un detalle de la bio), nunca genérico tipo "qué guapa" o "me encanta tu perfil".
- Gancho de curiosidad o humor ingenioso, nunca cumplido plano.
- Nada de signos de exclamación ni emojis. Tono seco y seguro, no efusivo.
- No expliques la frase, no añadas contexto extra — solo la frase tal como se enviaría.

Responde SOLO con un array JSON de 3 strings, sin texto adicional ni markdown.`;

  content.push({ type: 'text', text: promptText });

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 1000,
        messages: [{ role: 'user', content }],
      }),
    });

    const data = await response.json();
    const textBlock = (data.content || []).map((c) => c.text || '').join('');
    const clean = textBlock.replace(/```json|```/g, '').trim();
    const openers = JSON.parse(clean);

    return res.status(200).json({ openers });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'No se pudo generar la apertura' });
  }
}
