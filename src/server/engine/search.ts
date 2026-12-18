/**
 * Um texto (já normalizado) "casa" quando TODO token é substring dele.
 * Sem tokens devolve `true`: a busca inativa é tratada por quem chama.
 * Usa só `includes`; nunca monta `RegExp` a partir da entrada do usuário.
 */
export function matchesAllTokens(haystack: string, tokens: readonly string[]): boolean {
  return tokens.every((token) => haystack.includes(token));
}
