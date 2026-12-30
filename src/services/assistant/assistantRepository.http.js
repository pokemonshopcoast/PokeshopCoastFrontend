/**
 * Asistente de la tienda.
 *
 * La sesión viaja solo para que «¿tengo claims?» muestre las de la cuenta: el backend
 * no la usa para nada más, y ni la búsqueda ni la IA saben quién escribe.
 *
 * `chat` recibe la respuesta de a poco:
 *   onStatus('thinking' | 'searching')   'searching' = descartar lo escrito hasta ahí
 *   onText(frase)                        se va sumando a lo anterior
 * y devuelve { reply, ai, private, step } cuando termina. Un AbortSignal la corta.
 *   private  habla de quién es o de sus claims: no se guarda ni se reenvía
 *   step     qué falta para buscar sus claims; vuelve en `claims` con el próximo mensaje
 */
export function createHttpAssistantRepository(http, { getCustomerToken = async () => null } = {}) {
  const session = async () => {
    try {
      const token = await getCustomerToken();
      return token ? { 'X-Customer-Token': token } : {};
    } catch {
      return {}; // sin sesión el chat anda igual
    }
  };

  return {
    async chat({ message, history, seen, claims = null }, { signal, onStatus = () => {}, onText = () => {} } = {}) {
      let result = null;
      try {
        await http.stream('/assistant/chat/', { message, history, seen, ...(claims && { claims }) }, {
          signal,
          headers: await session(),
          onEvent(event) {
            if (event.type === 'status') onStatus(event.state);
            else if (event.type === 'delta') onText(String(event.text ?? ''));
            else if (event.type === 'done') result = { reply: event.reply, ai: event.ai, private: event.private === true, step: event.step ?? null };
          },
        });
      } catch (error) {
        // Backend de antes de la charla con IA: el chat básico sigue andando.
        if (error?.status !== 404) throw error;
        result = { reply: await http.post('/assistant/ask/', { message: message.slice(0, 200) }, { signal }), ai: null, private: false, step: null };
      }
      if (!result) throw Object.assign(new Error('La respuesta llegó incompleta.'), { status: 502 });
      return result;
    },
  };
}

export function createMockAssistantRepository() {
  return {
    async chat({ message }) {
      return { reply: { intent: 'product', text: `Esto tenemos de “${message}”:`, products: [], related: false, actions: [], chips: [] }, ai: null, private: false, step: null };
    },
  };
}
