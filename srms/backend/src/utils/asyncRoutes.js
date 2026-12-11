// Express 4 does not forward rejected async route handlers to error middleware.
export function forwardRouteErrors(router) {
  for (const layer of router.stack) {
    if (!layer.route) continue;
    for (const routeLayer of layer.route.stack) {
      const handler = routeLayer.handle;
      routeLayer.handle = function routeWithErrorForwarding(req, res, next) {
        try {
          Promise.resolve(handler.call(this, req, res, next)).catch(next);
        } catch (error) {
          next(error);
        }
      };
    }
  }
  return router;
}
