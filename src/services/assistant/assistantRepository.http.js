/**
 * Asistente de la tienda: POST /assistant/ask/. Sin sesión ni token (el
 * backend no lee datos del cliente). Un AbortSignal corta la consulta si el
 * cliente cierra el chat o escribe otra cosa.
 */
export function createHttpAssistantRepository(http) {
  return {
    ask: (message, { signal } = {}) => http.post('/assistant/ask/', { message }, { signal }),
  };
}

export function createMockAssistantRepository() {
  return {
    async ask(message) {
      return {
        intent: 'product',
        text: `Resultados para “${message}”:`,
        products: [],
        related: false,
        actions: [],
        chips: [],
      };
    },
  };
}
