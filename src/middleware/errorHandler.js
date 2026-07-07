/**
 * Global error handling middleware
 * Formats and sends appropriate error responses
 */
function errorHandler(error, request, reply) {
  // Get logger instance
  const logger = require('../logger');
  
  // Log the error
  logger.error({
    error: error.message,
    stack: error.stack,
    path: request.url,
    method: request.method,
    requestId: request.id
  }, 'Error processing request');
  
  // Determine status code
  const statusCode = error.statusCode || 500;
  
  // Prepare error response
  const errorResponse = {
    error: process.env.NODE_ENV === 'production' 
      ? 'Internal server error' 
      : error.message,
    code: error.code || 'INTERNAL_ERROR',
    timestamp: new Date().toISOString(),
    path: request.url,
    method: request.method
  };
  
  // Send response
  reply.code(statusCode).send(errorResponse);
}

module.exports = errorHandler;