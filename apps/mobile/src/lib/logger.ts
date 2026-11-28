export const logger = {
  error(message: string, error: unknown) {
    // TODO: send to an error reporting service once the app has one
    console.error(message, error);
  },
};
