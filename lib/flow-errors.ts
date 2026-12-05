export class AuthenticationCancelledError extends Error {
  constructor() {
    super("The Microsoft sign-in flow was cancelled.");
    this.name = "AuthenticationCancelledError";
  }
}

export class InvalidOAuthStateError extends Error {
  constructor() {
    super("The Microsoft sign-in response could not be validated.");
    this.name = "InvalidOAuthStateError";
  }
}
