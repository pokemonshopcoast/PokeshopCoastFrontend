/**
 * Asistente de la tienda. Sin sesión ni token: el backend no lee datos del cliente.
 *
 * `chat` recibe la respuesta de a poco:
 *   onStatus('thinking' | 'searching')   'searching' = descartar lo escrito hasta ahí
 *   onText(frase)                        se va sumando a lo anterior
 * y devuelve { reply, ai } cuando termina. Un AbortSignal la corta.
 */
export function createHttpAssistantRepository(http) {
  return {
    async chat({ message, history, seen }, { signal, onStatus = () => {}, onText = () => {} } = {}) {
      let result = null;
      try {
        await http.stream('/assistant/chat/', { message, history, seen }, {
          signal,
          onEvent(event) {
            if (event.type === 'status') onStatus(event.state);
            else if (event.type === 'delta') onText(String(event.text ?? ''));
            else if (event.type === 'done') result = { reply: event.reply, ai: event.ai };
          },
        });
      } catch (error) {
        // Backend de antes de la charla con IA: el chat básico sigue andando.
        if (error?.status !== 404) throw error;
        result = { reply: await http.post('/assistant/ask/', { message: message.slice(0, 200) }, { signal }), ai: null };
      }
      if (!result) throw Object.assign(new Error('La respuesta llegó incompleta.'), { status: 502 });
      return result;
    },
  };
}

export function createMockAssistantRepository() {
  return {
    async chat({ message }) {
      return { reply: { intent: 'product', text: `Esto tenemos de “${message}”:`, products: [], related: false, actions: [], chips: [] }, ai: null };
    },
  };
}
