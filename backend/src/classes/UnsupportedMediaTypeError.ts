export class UnsupportedMediaTypeError extends Error {
  constructor() {
    super('Request body must be application/json');
    this.name = 'UnsupportedMediaTypeError';
  }
}
