const { HttpError } = require('../utils/http');

function formatIssues(error) {
  return error.issues.map((issue) => ({
    field: issue.path.join('.') || '(raiz)',
    message: issue.message
  }));
}

// Valida y sustituye params, query y body por la version normalizada del esquema.
const validate = (schemas) => (req, res, next) => {
  for (const part of ['params', 'query', 'body']) {
    if (!schemas[part]) continue;
    const result = schemas[part].safeParse(req[part] ?? {});
    if (!result.success) {
      return next(new HttpError(400, 'Datos no validos', formatIssues(result.error)));
    }
    req[part] = result.data;
  }
  return next();
};

module.exports = { validate };
