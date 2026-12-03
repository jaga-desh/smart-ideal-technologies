export function notFoundHandler(_req, res) {
  res.status(404).json({ message: 'The requested resource was not found.' });
}

function safeErrorCode(error) {
  return typeof error?.code === 'string' && /^[a-z0-9_]+$/i.test(error.code)
    ? error.code
    : 'UNKNOWN';
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  if (error?.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Request body must contain valid JSON.' });
  }
  if (error?.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Request body is too large.' });
  }

  console.error('[api] Request failed.', {
    method: req.method,
    route: req.path,
    code: safeErrorCode(error),
  });
  return res.status(500).json({ message: 'Something went wrong. Please try again later.' });
}
