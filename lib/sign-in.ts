interface IdentityClaims {
  nonce?: string;
  sub?: string;
}

export function hasVerifiedIdentityClaims(
  claims: IdentityClaims | undefined,
  expectedNonce: string,
): claims is IdentityClaims & { nonce: string; sub: string } {
  return Boolean(claims?.sub && claims.nonce === expectedNonce);
}
