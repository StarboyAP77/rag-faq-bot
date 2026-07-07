require('dotenv').config();

/**
 * Configuration management for the RAG FAQ Bot
 * Handles environment variable loading, validation, and type safety
 */
class Config {
  constructor() {
    // Load and validate required environment variables
    this.validateRequiredEnvVars();
    
    // Configuration values with type safety and defaults
    this.port = this.getNumber('PORT', 3000, { min: 1, max: 65535 });
    this.nodeEnv = this.getString('NODE_ENV', 'development');
    this.nvidiaNimApiKey = this.getRequiredString('NVIDIA_NIM_API_KEY');
    
    // NVIDIA NIM API endpoints
    this.embeddingModelUrl = this.getString('EMBEDDING_MODEL_URL', 'https://integrate.api.nvidia.com/v1/embeddings');
    this.llmModelUrl = this.getString('LLM_MODEL_URL', 'https://integrate.api.nvidia.com/v1/chat/completions');
    
    // Text processing configuration
    this.chunkSize = this.getNumber('CHUNK_SIZE', 1000, { min: 100, max: 5000 });
    this.chunkOverlap = this.getNumber('CHUNK_OVERLAP', 200, { min: 0, max: 1000 });
    
    // Retrieval configuration
    this.topK = this.getNumber('TOP_K', 5, { min: 1, max: 20 });
    this.similarityThreshold = this.getNumber('SIMILARITY_THRESHOLD', 0.7, { min: 0, max: 1 });
    
    // Server configuration
    this.requestTimeoutMs = this.getNumber('REQUEST_TIMEOUT_MS', 30000, { min: 1000 });
  }
  
  /**
   * Get required string environment variable
   * @param {string} key - Environment variable name
   * @returns {string} - The environment variable value
   * @throws {Error} - If the variable is missing
   */
  getRequiredString(key) {
    const value = process.env[key];
    if (value === undefined || value === null || value === '') {
      throw new Error(`Missing required environment variable: ${key}`);
    }
    return value;
  }
  
  /**
   * Get string environment variable with optional default
   * @param {string} key - Environment variable name
   * @param {string} defaultValue - Default value if not set
   * @returns {string} - The environment variable value or default
   */
  getString(key, defaultValue) {
    const value = process.env[key];
    return value !== undefined && value !== null ? value : defaultValue;
  }
  
  /**
   * Get number environment variable with optional default and validation
   * @param {string} key - Environment variable name
   * @param {number} defaultValue - Default value if not set
   * @param {Object} options - Validation options (min, max)
   * @returns {number} - The parsed number value
   * @throws {Error} - If the value is not a valid number or fails validation
   */
  getNumber(key, defaultValue, options = {}) {
    const value = process.env[key];
    
    // Use default if not set
    if (value === undefined || value === null || value === '') {
      return defaultValue;
    }
    
    // Parse as number
    const num = Number(value);
    if (isNaN(num)) {
      throw new Error(`Environment variable ${key} must be a number`);
    }
    
    // Validate range if specified
    if (options.min !== undefined && num < options.min) {
      throw new Error(`Environment variable ${key} must be >= ${options.min}`);
    }
    
    if (options.max !== undefined && num > options.max) {
      throw new Error(`Environment variable ${key} must be <= ${options.max}`);
    }
    
    return num;
  }
  
  /**
   * Get boolean environment variable with optional default
   * @param {string} key - Environment variable name
   * @param {boolean} defaultValue - Default value if not set
   * @returns {boolean} - The boolean value
   */
  getBoolean(key, defaultValue = false) {
    const value = process.env[key];
    if (value === undefined || value === null) {
      return defaultValue;
    }
    return value.toLowerCase() === 'true' || value === '1';
  }
  
  /**
   * Validate that all required environment variables are present
   * @private
   */
  validateRequiredEnvVars() {
    const requiredVars = ['NVIDIA_NIM_API_KEY'];
    const missingVars = requiredVars.filter(varName => !process.env[varName]);
    
    if (missingVars.length > 0) {
      throw new Error(
        `Missing required environment variables: ${missingVars.join(', ')}. ` +
        'Please check your .env file.'
      );
    }
  }
  
  /**
   * Get all configuration as a plain object (for debugging/logging)
   * @returns {object} - Configuration object with masked sensitive values
   */
  toObject() {
    return {
      port: this.port,
      nodeEnv: this.nodeEnv,
      nvidiaNimApiKey: this.nvidiaNimApiKey ? '***MASKED***' : undefined,
      embeddingModelUrl: this.embeddingModelUrl,
      llmModelUrl: this.llmModelUrl,
      chunkSize: this.chunkSize,
      chunkOverlap: this.chunkOverlap,
      topK: this.topK,
      similarityThreshold: this.similarityThreshold,
      requestTimeoutMs: this.requestTimeoutMs
    };
  }
}

// Export singleton instance
module.exports = new Config();