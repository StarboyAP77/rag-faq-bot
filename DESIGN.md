# RAG FAQ Bot - Design

Detailed technical design and implementation specifics for the RAG FAQ Bot system.

## 📋 Table of Contents
- [Overview](#overview)
- [API Design](#api-design)
- [Component Design](#component-design)
- [Data Structures](#data-structures)
- [Algorithms & Processes](#algorithms--processes)
- [Configuration Design](#configuration-design)
- [Error Handling](#error-handling)
- [Logging & Observability](#logging--observability)
- [Security Design](#security-design)
- [Performance Considerations](#performance-considerations)
- [Testing Strategy](#testing-strategy)
- [Implementation Notes](#implementation-notes)
- [Dependencies](#dependencies)
- [Future Extension Points](#future-extension-points)

## 🔍 Overview

This document provides detailed technical design specifications for implementing the RAG FAQ Bot system. It covers the internal architecture of each component, data structures, algorithms, interfaces, and implementation considerations based on the architectural decisions outlined in ARCHITECTURE.md.

## 🔌 API Design

### REST API Endpoints

#### POST /query
**Purpose**: Process a question and return an answer based on the ISO IT PDF knowledge base.

**Request**:
```http
POST /query HTTP/1.1
Host: localhost:3000
Content-Type: application/json

{
  "question": "What are the requirements for access control in ISO 27001?",
  "options": {
    "top_k": 5,
    "similarity_threshold": 0.7,
    "include_sources": true
  }
}
```

**Request Schema**:
```json
{
  "type": "object",
  "properties": {
    "question": {
      "type": "string",
      "minLength": 1,
      "maxLength": 1000,
      "description": "The question to ask the system"
    },
    "options": {
      "type": "object",
      "properties": {
        "top_k": {
          "type": "integer",
          "minimum": 1,
          "maximum": 20,
          "default": 5,
          "description": "Number of top similar chunks to retrieve"
        },
        "similarity_threshold": {
          "type": "number",
          "minimum": 0.0,
          "maximum": 1.0,
          "default": 0.7,
          "description": "Minimum similarity score for considering a chunk relevant"
        },
        "include_sources": {
          "type": "boolean",
          "default": true,
          "description": "Whether to include source chunks in the response"
        }
      },
      "additionalProperties": false
    }
  },
  "required": ["question"],
  "additionalProperties": false
}
```

**Success Response (200 OK)**:
```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "answer": "ISO 27001 requires organizations to implement access control policies...",
  "sources": [
    {
      "content": "Access control policy should be established...",
      "page_number": 12,
      "score": 0.89
    }
  ],
  "usage": {
    "prompt_tokens": 145,
    "completion_tokens": 62,
    "total_tokens": 207
  },
  "processing_time_ms": 1240,
  "model_used": "nvidia/nemotron-mini-4b-instruct"
}
```

**Error Responses**:
- **400 Bad Request**: Invalid request format or missing required fields
- **429 Too Many Requests**: Rate limit exceeded
- **500 Internal Server Error**: Unexpected internal error
- **503 Service Unavailable**: External service (NVIDIA NIM) unavailable
- **504 Gateway Timeout**: Request processing exceeded timeout

#### GET /health
**Purpose**: Basic health check for load balancers and monitoring systems.

**Response (200 OK)**:
```json
{
  "status": "healthy",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "version": "1.0.0",
  "services": {
    "vector_store": "ready",
    "pdf_processor": "ready",
    "rag_pipeline": "ready"
  }
}
```

**Response (503 Service Unavailable)**:
```json
{
  "status": "unhealthy",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "version": "1.0.0",
  "services": {
    "vector_store": "ready",
    "pdf_processor": "unhealthy",
    "rag_pipeline": "unhealthy"
  }
}
```

### Internal Component Interfaces

#### VectorStoreManager Interface
```javascript
/**
 * Manages vector storage operations for document chunks and embeddings
 */
class VectorStoreManager {
  /**
   * Initialize the vector store connection
   * @returns {Promise<void>}
   */
  async initialize() {}

  /**
   * Add document chunks with their embeddings to the vector store
   * @param {Array<{id: string, content: string, embedding: number[], metadata: Object>}>} chunks
   * @returns {Promise<void>}
   */
  async addVectors(chunks) {}

  /**
   * Search for similar vectors to the query vector
   * @param {number[]} queryEmbedding - The embedding vector of the query
   * @param {number} k - Number of results to return
   * @param {number} minScore - Minimum similarity threshold (0-1)
   * @returns {Promise<Array<{id: string, content: string, score: number, metadata: Object}>>}
   */
  async searchSimilar(queryEmbedding, k, minScore) {}

  /**
   * Delete all vectors in the collection (used for reprocessing)
   * @returns {Promise<void>}
   */
  async clear() {}

  /**
   * Get the number of vectors stored
   * @returns {Promise<number>}
   */
  async count() {}

  /**
   * Get information about the vector store
   * @returns {Promise<Object>}
   */
  async getInfo() {}
}
```

#### PDFProcessor Interface
```javascript
/**
 * Processes PDF documents into searchable text chunks
 */
class PDFProcessor {
  /**
   * Process a PDF file into chunks with metadata
   * @param {string} filePath - Path to the PDF file
   * @param {Object} options - Processing options
   * @param {number} options.chunkSize - Target chunk size in characters
   * @param {number} options.chunkOverlap - Overlap between chunks in characters
   * @returns {Promise<Array<{id: string, content: string, metadata: Object}>>}
   */
  async processPDF(filePath, options = {}) {}

  /**
   * Extract text content from a PDF file
   * @param {string} filePath - Path to the PDF file
   * @returns {Promise<string>}
   */
  async extractText(filePath) {}

  /**
   * Clean and normalize extracted text
   * @param {string} text - Raw text from PDF
   * @returns {Promise<string>}
   */
  async cleanText(text) {}

  /**
   * Split text into overlapping chunks
   * @param {string} text - Cleaned text to chunk
   * @param {Object} options - Chunking options
   * @param {number} options.chunkSize - Target chunk size
   * @param {number} options.chunkOverlap - Overlap between chunks
   * @returns {Promise<Array<{content: string, metadata: Object}>>}
   */
  async chunkText(text, options = {}) {}
}
```

#### RAGPipeline Interface
```javascript
/**
 * Orchestrates the Retrieval-Augmented Generation process
 */
class RAGPipeline {
  /**
   * Initialize the RAG pipeline components
   * @returns {Promise<void>}
   */
  async initialize() {}

  /**
   * Process a query through the full RAG pipeline
   * @param {string} query - The user's question
   * @param {Object} options - Processing options
   * @param {number} options.top_k - Number of chunks to retrieve
   * @param {number} options.similarityThreshold - Minimum similarity score
   * @returns {Promise<{
   *   answer: string,
   *   sources: Array<{content: string, page_number: number, score: number}>,
   *   usage: {prompt_tokens: number, completion_tokens: number, total_tokens: number},
   *   processing_time_ms: number,
   *   model_used: string
   * }>}
   */
  async processQuery(query, options = {}) {}

  /**
   * Perform a health check on all pipeline components
   * @returns {Promise<{
   *   status: 'healthy' | 'degraded' | 'unhealthy',
   *   components: {
   *     vector_store: 'healthy' | 'degraded' | 'unhealthy',
   *     pdf_processor: 'healthy' | 'degraded' | 'unhealthy',
   *     embedding_service: 'healthy' | 'degraded' | 'unhealthy',
   *     llm_service: 'healthy' | 'degraded' | 'unhealthy'
   *   }
   * }>}
   */
  async healthCheck() {}
}
```

## 🧱 Component Design

### 1. Server Component (`src/server.js`)

**Responsibilities**:
- HTTP server setup and configuration
- Route definition and handler registration
- Middleware setup (body parsing, validation, error handling)
- Graceful shutdown handling

**Design Details**:
- Uses Fastify for high-performance HTTP handling
- Implements schema-based validation using Fastify's built-in validation
- Configures CORS with restrictive defaults
- Sets up request logging with Pino (Fastify's default logger)
- Implements timeout handling for route handlers
- Provides graceful shutdown on SIGTERM/SIGINT

**Key Implementation Decisions**:
```javascript
// Server initialization
const fastify = require('fastify')({
  logger: true,
  ignoreTrailingSlash: true, // Make routing more flexible
  maxParamLength: 100 // Prevent DoS via long parameters
});

// CORS configuration
fastify.register(require('@fastify/cors'), {
  origin: process.env.CORS_ORIGIN || false, // Disable by default for security
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type', 'Authorization']
});

// Request timeout (prevent hanging requests)
fastify.addHook('onRequest', (request, reply, done) => {
  reply.raw.setTimeout(parseInt(process.env.REQUEST_TIMEOUT_MS) || 30000, () => {
    reply.code(504).send({ error: 'Request timeout' });
  });
  done();
});

// Health check route
fastify.get('/health', async (request, reply) => {
  const healthStatus = await ragPipeline.healthCheck();
  const statusCode = healthStatus.status === 'healthy' ? 200 : 503;
  reply.code(statusCode).send(healthStatus);
});
```

### 2. Configuration Component (`src/config.js`)

**Responsibilities**:
- Load and validate environment variables
- Provide typed configuration values
- Supply default values for optional settings
- Validate required configuration at startup

**Design Details**:
- Uses `dotenv` package to load `.env` file
- Validates required variables on module load
- Provides getters for different types (string, number, boolean)
- Caches configuration values for performance
- Throws descriptive errors for missing/invalid config

**Key Implementation Decisions**:
```javascript
// Configuration validation
const requiredVars = ['NVIDIA_NIM_API_KEY'];
const missingVars = requiredVars.filter(varName => !process.env[varName]);

if (missingVars.length > 0) {
  throw new Error(
    `Missing required environment variables: ${missingVars.join(', ')}. ` +
    'Please check your .env file.'
  );
}

// Typed getters with validation
function getNumber(name, defaultValue, options = {}) {
  const value = process.env[name];
  if (value === undefined) return defaultValue;
  
  const num = parseFloat(value);
  if (isNaN(num)) {
    throw new Error(`Environment variable ${name} must be a number`);
  }
  
  if (options.min !== undefined && num < options.min) {
    throw new Error(`Environment variable ${name} must be >= ${options.min}`);
  }
  
  if (options.max !== undefined && num > options.max) {
    throw new Error(`Environment variable ${name} must be <= ${options.max}`);
  }
  
  return num;
}

// Configuration object
const config = {
  port: getNumber('PORT', 3000, { min: 1, max: 65535 }),
  nodeEnv: process.env.NODE_ENV || 'development',
  nvidiaNimApiKey: process.env.NVIDIA_NIM_API_KEY,
  embeddingModelUrl: process.env.EMBEDDING_MODEL_URL || 
    'https://integrate.api.nvidia.com/v1/embeddings',
  llmModelUrl: process.env.LLM_MODEL_URL || 
    'https://integrate.api.nvidia.com/v1/chat/completions',
  chunkSize: getNumber('CHUNK_SIZE', 1000, { min: 100, max: 5000 }),
  chunkOverlap: getNumber('CHUNK_OVERLAP', 200, { min: 0, max: 1000 }),
  topK: getNumber('TOP_K', 5, { min: 1, max: 20 }),
  similarityThreshold: getNumber('SIMILARITY_THRESHOLD', 0.7, { min: 0, max: 1 }),
  requestTimeoutMs: getNumber('REQUEST_TIMEOUT_MS', 30000, { min: 1000 }),
  // ... other configs
};

module.exports = config;
```

### 3. PDF Processor Component (`src/pdfProcessor.js`)

**Responsibilities**:
- Extract text from PDF files using pdfjs-dist
- Clean and normalize extracted text
- Split text into overlapping chunks
- Generate metadata for each chunk

**Design Details**:
- Uses pdfjs-dist for reliable PDF text extraction
- Implements text cleaning to handle PDF extraction artifacts
- Uses recursive character text splitting for semantic chunking
- Preserves provenance metadata (page numbers, character positions)
- Handles large PDFs through streaming processing (when possible)

**Key Implementation Decisions**:
```javascript
const { PDFDocument } = require('pdfjs-dist/legacy/build/pdf');

// Text extraction with error handling
async extractText(filePath) {
  try {
    const loadingTask = PDFDocument.getDocument(filePath);
    const pdf = await loadingTask.promise;
    let text = '';
    
    // Extract text from each page
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items
        .map(item => item.str)
        .join(' ');
      text += pageText + '\n\n'; // Add page separator
    }
    
    return text;
  } catch (error) {
    throw new Error(`Failed to extract text from PDF: ${error.message}`);
  }
}

// Text cleaning and normalization
async cleanText(text) {
  // Replace multiple whitespace with single space
  let cleaned = text.replace(/\s+/g, ' ');
  
  // Remove common PDF artifacts
  cleaned = cleaned.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f]/g, '');
  
  // Normalize unicode whitespace
  cleaned = cleaned.replace(/[\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000]/g, ' ');
  
  // Trim leading/trailing whitespace
  return cleaned.trim();
}

// Recursive character text splitting
async chunkText(text, options = {}) {
  const chunkSize = options.chunkSize || config.chunkSize;
  const chunkOverlap = options.chunkOverlap || config.chunkOverlap;
  
  const chunks = [];
  let start = 0;
  
  while (start < text.length) {
    let end = start + chunkSize;
    
    // Try to break at a natural boundary (sentence/paragraph)
    if (end < text.length) {
      // Look for sentence ending near the boundary
      const lastPeriod = text.lastIndexOf('.', end);
      const lastNewline = text.lastIndexOf('\n', end);
      const breakPoint = Math.max(lastPeriod, lastNewline);
      
      if (breakPoint > start) {
        end = breakPoint + 1; // Include the period/newline
      }
    }
    
    const chunkContent = text.slice(start, end);
    
    // Only add chunk if it has meaningful content
    if (chunkContent.trim().length > 0) {
      chunks.push({
        content: chunkContent.trim(),
        metadata: {
          chunk_index: chunks.length,
          char_start: start,
          char_end: end
        }
      });
    }
    
    // Move start position with overlap
    start = end - chunkOverlap;
    
    // Prevent infinite loop
    if (start <= chunks[chunks.length - 1]?.metadata?.char_start || start >= text.length) {
      break;
    }
  }
  
  return chunks;
}

// Main processing function
async processPDF(filePath, options = {}) {
  try {
    // Extract text
    const rawText = await this.extractText(filePath);
    
    // Clean text
    const cleanedText = await this.cleanText(rawText);
    
    // Chunk text
    const chunks = await this.chunkText(cleanedText, options);
    
    // Add source and processing metadata
    const processedChunks = chunks.map((chunk, index) => ({
      id: `${filePath}-chunk-${index}-${Date.now()}`,
      content: chunk.content,
      metadata: {
        ...chunk.metadata,
        source: filePath,
        processed_at: new Date().toISOString(),
        page_number: Math.floor(chunk.metadata.char_start / 2000) + 1 // Approximate page
      }
    }));
    
    return processedChunks;
  } catch (error) {
    throw new Error(`PDF processing failed: ${error.message}`);
  }
}
```

### 4. Vector Store Manager Component (`src/vectorStore.js`)

**Responsibilities**:
- Manage vector storage and similarity search
- Abstract different vector store implementations (memory/Qdrant)
- Handle vector insertion, search, and collection management

**Design Details**:
- MVP 1: Uses LangChain's `MemoryVectorStore` for simplicity
- MVP 2: Will switch to Qdrant client for persistence
- Provides consistent interface regardless of backend
- Handles embedding dimension validation
- Implements automatic collection initialization

**Key Implementation Decisions**:
```javascript
const { MemoryVectorStore } = require("@langchain/community/vectorstores/memory");
const { HuggingFaceEmbeddings } = require("@langchain/community/embeddings/huggingface");

// MVP 1 Implementation: In-memory vector store
class VectorStoreManager {
  constructor() {
    this.vectorStore = null;
    this.embeddings = null;
    this.dimension = null;
  }

  async initialize() {
    try {
      // Initialize embeddings model (using HuggingFace as placeholder for NVIDIA NIM)
      // In actual implementation, this would be a custom NVIDIA NIM embeddings class
      this.embeddings = new HuggingFaceEmbeddings({
        modelName: "sentence-transformers/all-mpnet-base-v2"
      });
      
      // Get embedding dimension by embedding a test string
      const testEmbedding = await this.embeddings.embedQuery("test");
      this.dimension = testEmbedding.length;
      
      // Initialize vector store
      this.vectorStore = new MemoryVectorStore(this.embeddings);
      
      logger.info(`Vector store initialized with dimension ${this.dimension}`);
    } catch (error) {
      logger.error(`Failed to initialize vector store: ${error.message}`);
      throw error;
    }
  }

  async addVectors(chunks) {
    if (!this.vectorStore) {
      throw new Error("Vector store not initialized");
    }
    
    try {
      const documents = chunks.map(chunk => ({
        pageContent: chunk.content,
        metadata: chunk.metadata
      }));
      
      await this.vectorStore.addDocuments(documents);
      logger.info(`Added ${chunks.length} vectors to vector store`);
    } catch (error) {
      logger.error(`Failed to add vectors: ${error.message}`);
      throw error;
    }
  }

  async searchSimilar(queryEmbedding, k, minScore) {
    if (!this.vectorStore) {
      throw new Error("Vector store not initialized");
    }
    
    try {
      // Convert query embedding to format expected by vector store
      // For MemoryVectorStore, we need to create a temporary document
      const queryDoc = {
        pageContent: "", // Temporary content
        metadata: {}
      };
      
      // Perform similarity search
      const results = await this.vectorStore.similaritySearchWithScore(
        queryEmbedding, 
        k
      );
      
      // Filter by minimum score and format results
      const filteredResults = results
        .filter(([, score]) => score >= minScore)
        .map(([doc, score]) => ({
          id: doc.metadata.id || `temp-${Date.now()}-${Math.random()}`,
          content: doc.pageContent,
          score: Number(score), // Convert to number if needed
          metadata: doc.metadata
        }));
      
      return filteredResults;
    } catch (error) {
      logger.error(`Vector search failed: ${error.message}`);
      throw error;
    }
  }

  async clear() {
    if (!this.vectorStore) {
      throw new Error("Vector store not initialized");
    }
    
    try {
      // For MemoryVectorStore, we just create a new instance
      this.vectorStore = new MemoryVectorStore(this.embeddings);
      logger.info("Vector store cleared");
    } catch (error) {
      logger.error(`Failed to clear vector store: ${error.message}`);
      throw error;
    }
  }

  async count() {
    if (!this.vectorStore) {
      return 0;
    }
    
    try {
      // MemoryVectorStore doesn't have a direct count method
      // We'll need to track count separately or use a different approach
      // For now, returning approximate count
      return this.vectorStore.getVectorCount ? 
        await this.vectorStore.getVectorCount() : 
        0; // Placeholder
    } catch (error) {
      logger.error(`Failed to get vector count: ${error.message}`);
      return 0;
    }
  }

  async getInfo() {
    return {
      type: "MemoryVectorStore",
      dimension: this.dimension,
      initialized: !!this.vectorStore,
      count: await this.count()
    };
  }
}

module.exports = VectorStoreManager;
```

### 5. RAG Pipeline Component (`src/ragPipeline.js`)

**Responsibilities**:
- Orchestrate the end-to-end RAG process
- Coordinate embedding generation, context retrieval, and answer generation
- Manage prompt construction and LLM interaction
- Handle error cases and fallback strategies

**Design Details**:
- Implements the core RAG workflow: embed → retrieve → generate
- Handles token limits and context window management
- Provides hooks for customizing prompts and processing
- Includes timing and usage tracking
- Implements basic error handling with retry logic

**Key Implementation Decisions**:
```javascript
const { Pipeline } = require('@xenova/transformers'); // Placeholder for actual NVIDIA NIM client

class RAGPipeline {
  constructor(vectorStoreManager, pdfProcessor) {
    this.vectorStoreManager = vectorStoreManager;
    this.pdfProcessor = pdfProcessor;
    this.embeddingClient = null;
    this.llmClient = null;
    this.isInitialized = false;
  }

  async initialize() {
    try {
      // Initialize vector store
      await this.vectorStoreManager.initialize();
      
      // Initialize NVIDIA NIM embedding client
      // Actual implementation would use fetch/axios to call NIM API
      this.embeddingClient = {
        embedQuery: async (text) => {
          const response = await fetch(config.embeddingModelUrl, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${config.nvidiaNimApiKey}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              input: [text],
              model: "nvidia/nim-embed"
            })
          });
          
          if (!response.ok) {
            throw new Error(`Embedding API error: ${response.status}`);
          }
          
          const data = await response.json();
          return data.data[0].embedding;
        }
      };
      
      // Initialize NVIDIA NIM LLM client
      this.llmClient = {
        generate: async (prompt, options = {}) => {
          const response = await fetch(config.llmModelUrl, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${config.nvidiaNimApiKey}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              model: "nvidia/nemotron-mini-4b-instruct",
              messages: [{ role: "user", content: prompt }],
              max_tokens: options.max_tokens || 512,
              temperature: options.temperature || 0.7
            })
          });
          
          if (!response.ok) {
            throw new Error(`LLM API error: ${response.status}`);
          }
          
          const data = await response.json();
          return {
            text: data.choices[0].message.content,
            usage: data.usage
          };
        }
      };
      
      this.isInitialized = true;
      logger.info("RAG pipeline initialized successfully");
    } catch (error) {
      logger.error(`Failed to initialize RAG pipeline: ${error.message}`);
      this.isInitialized = false;
      throw error;
    }
  }

  async processQuery(query, options = {}) {
    if (!this.isInitialized) {
      throw new Error("RAG pipeline not initialized");
    }
    
    const startTime = Date.now();
    const topK = options.top_k ?? config.topK;
    const similarityThreshold = options.similarity_threshold ?? config.similarityThreshold;
    
    try {
      // Step 1: Generate query embedding
      logger.debug(`Generating embedding for query: "${query.substring(0, 50)}..."`);
      const queryEmbedding = await this.embeddingClient.embedQuery(query);
      
      // Step 2: Retrieve relevant context
      logger.debug(`Searching for top ${topK} similar chunks`);
      const searchResults = await this.vectorStoreManager.searchSimilar(
        queryEmbedding,
        topK,
        similarityThreshold
      );
      
      if (searchResults.length === 0) {
        logger.warning("No relevant chunks found for query");
        return this._generateFallbackResponse(query, startTime);
      }
      
      // Step 3: Build context from retrieved chunks
      const context = this._buildContext(searchResults);
      
      // Step 4: Construct prompt
      const prompt = this._buildPrompt(query, context);
      
      // Step 5: Generate answer using LLM
      logger.debug(`Generating answer with LLM (prompt length: ${prompt.length})`);
      const llmResponse = await this.llmClient.generate(prompt, {
        max_tokens: 512,
        temperature: 0.3 // Lower temperature for more focused answers
      });
      
      // Step 6: Format and return response
      const processingTimeMs = Date.now() - startTime;
      
      return {
        answer: llmResponse.text.trim(),
        sources: options.include_sources !== false ? 
          searchResults.map(result => ({
            content: result.content,
            page_number: result.metadata.page_number || 0,
            score: result.score
          })) : [],
        usage: llmResponse.usage || {
          prompt_tokens: 0, // Would need to estimate or get from API
          completion_tokens: 0,
          total_tokens: 0
        },
        processing_time_ms: processingTimeMs,
        model_used: "nvidia/nemotron-mini-4b-instruct"
      };
    } catch (error) {
      logger.error(`Error processing query: ${error.message}`);
      throw new Error(`Failed to process query: ${error.message}`);
    }
  }

  _buildContext(searchResults) {
    // Combine chunks with separation and limit total length
    const chunks = searchResults.map(result => result.content);
    let context = chunks.join("\n\n---\n\n");
    
    // Simple truncation if context gets too long (more sophisticated approaches possible)
    const maxContextLength = 3000; // Characters
    if (context.length > maxContextLength) {
      context = context.substring(0, maxContextLength) + "...";
      logger.warning(`Context truncated to ${maxContextLength} characters`);
    }
    
    return context;
  }

  _buildPrompt(query, context) {
    return `You are a helpful assistant that answers questions based on the provided context from IT and cybersecurity standards documents.

Context:
${context}

Question: ${query}

Please provide a clear, accurate answer based only on the information in the context. If the context doesn't contain sufficient information to answer the question, say so clearly.

Answer:`;
  }

  _generateFallbackResponse(query, startTime) {
    const processingTimeMs = Date.now() - startTime;
    
    return {
      answer: "I couldn't find relevant information in the knowledge base to answer your question. The ISO IT PDF document may not contain information about this specific topic, or the question may need to be rephrased.",
      sources: [],
      usage: { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 },
      processing_time_ms: processingTimeMs,
      model_used: "nvidia/nemotron-mini-4b-instruct"
    };
  }

  async healthCheck() {
    const healthStatus = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      components: {
        vector_store: 'unknown',
        pdf_processor: 'unknown',
        embedding_service: 'unknown',
        llm_service: 'unknown'
      }
    };
    
    let unhealthyCount = 0;
    
    try {
      // Check vector store
      const vsInfo = await this.vectorStoreManager.getInfo();
      healthStatus.components.vector_store = vsInfo.initialized ? 'healthy' : 'unhealthy';
      if (vsInfo.initialized === false) unhealthyCount++;
    } catch (error) {
      healthStatus.components.vector_store = 'unhealthy';
      unhealthyCount++;
    }
    
    try {
      // Check PDF processor (simple check)
      healthStatus.components.pdf_processor = 'healthy'; // Assume healthy if module loaded
    } catch (error) {
      healthStatus.components.pdf_processor = 'unhealthy';
      unhealthyCount++;
    }
    
    try {
      // Check embedding service with a minimal request
      await this.embeddingClient.embedQuery("test");
      healthStatus.components.embedding_service = 'healthy';
    } catch (error) {
      healthStatus.components.embedding_service = 'unhealthy';
      unhealthyCount++;
    }
    
    try {
      // Check LLM service with a minimal request
      await this.llmClient.generate("Hello", { max_tokens: 1 });
      healthStatus.components.llm_service = 'healthy';
    } catch (error) {
      healthStatus.components.llm_service = 'unhealthy';
      unhealthyCount++;
    }
    
    // Determine overall status
    if (unhealthyCount === 0) {
      healthStatus.status = 'healthy';
    } else if (unhealthyCount <= 2) {
      healthStatus.status = 'degraded';
    } else {
      healthStatus.status = 'unhealthy';
    }
    
    return healthStatus;
  }
}

module.exports = RAGPipeline;
```

## 📊 Data Structures

### Configuration Object
```javascript
{
  port: number,
  nodeEnv: string,
  nvidiaNimApiKey: string,
  embeddingModelUrl: string,
  lmmModelUrl: string,
  chunkSize: number,
  chunkOverlap: number,
  topK: number,
  similarityThreshold: number,
  requestTimeoutMs: number
}
```

### Document Chunk
```javascript
{
  id: string,              // Unique identifier
  content: string,         // Text content
  embedding: number[],     // Vector embedding (not stored in chunk, but associated)
  metadata: {
    source: string,        // Source file path
    page_number: number,   // Estimated page number
    chunk_index: number,   // Sequence in document
    char_start: number,    // Start offset in original text
    char_end: number,      // End offset in original text
    processed_at: string,  // ISO timestamp
    section_title?: string // Optional: detected section heading
  }
}
```

### Search Result
```javascript
{
  id: string,
  content: string,
  score: number,           // Similarity score (0-1)
  metadata: DocumentChunk['metadata']
}
```

### RAG Response
```javascript
{
  answer: string,
  sources: Array<{
    content: string,
    page_number: number,
    score: number
  }>,
  usage: {
    prompt_tokens: number,
    completion_tokens: number,
    total_tokens: number
  },
  processing_time_ms: number,
  model_used: string
}
```

### Health Status
```javascript
{
  status: 'healthy' | 'degraded' | 'unhealthy',
  timestamp: string,
  version: string,
  uptime_seconds: number,
  services: {
    [serviceName: string]: 'healthy' | 'degraded' | 'unhealthy' | 'unknown'
  },
  metrics?: {
    vector_store: {
      document_count: number,
      dimension: number
    },
    performance: {
      avg_response_time_ms: number,
      requests_per_minute: number,
      error_rate_percent: number
    },
    resource_usage: {
      memory_mb: number,
      cpu_percent: number
    }
  }
}
```

## ⚙️ Algorithms & Processes

### Text Chunking Algorithm
1. **Input**: Cleaned text string, chunk size, overlap size
2. **Process**:
   - Slide window of size `chunkSize` across text
   - Attempt to break at natural boundaries (periods, newlines) near window end
   - Extract chunk content
   - Move start position by `chunkSize - overlap`
   - Continue until end of text
3. **Output**: Array of text chunks with metadata

### Similarity Search Process
1. **Input**: Query embedding vector, top-k, minimum similarity threshold
2. **Process**:
   - Compute cosine similarity between query vector and all stored vectors
   - Sort results by similarity score (descending)
   - Take top-k results
   - Filter by minimum similarity threshold
3. **Output**: Array of search results with content, score, and metadata

### Prompt Construction Algorithm
1. **Input**: User query, retrieved context chunks
2. **Process**:
   - Combine context chunks with separators
   - Truncate context if exceeding token limit (approximated by character count)
   - Format prompt with instruction, context, and question
3. **Output**: Complete prompt string for LLM

### RAG Pipeline Workflow
1. **Initialize**: Set up all components (vector store, embedding client, LLM client)
2. **Receive Query**: Accept user question through API
3. **Embed Query**: Generate embedding vector for the question
4. **Retrieve Context**: Search vector store for similar document chunks
5. **Build Context**: Combine retrieved chunks into coherent context
6. **Construct Prompt**: Format prompt with instructions, context, and question
7. **Generate Answer**: Send prompt to LLM and receive response
8. **Format Response**: Structure answer with sources and usage information
9. **Return Response**: Send formatted response to client

## ⚙️ Configuration Design

### Environment Variables
| Variable | Type | Required | Default | Description |
|----------|------|----------|---------|-------------|
| `PORT` | integer | No | `3000` | HTTP server port |
| `NODE_ENV` | string | No | `development` | Node.js environment |
| `NVIDIA_NIM_API_KEY` | string | Yes | *(required)* | Authentication for NVIDIA NIM APIs |
| `EMBEDDING_MODEL_URL` | string | No | `https://integrate.api.nvidia.com/v1/embeddings` | Embedding endpoint |
| `LLM_MODEL_URL` | string | No | `https://integrate.api.nvidia.com/v1/chat/completions` | LLM endpoint |
| `CHUNK_SIZE` | integer | No | `1000` | Target characters per text chunk |
| `CHUNK_OVERLAP` | integer | No | `200` | Overlap between consecutive chunks |
| `TOP_K` | integer | No | `5` | Number of chunks to retrieve for context |
| `SIMILARITY_THRESHOLD` | number | No | `0.7` | Minimum similarity score (0-1) |
| `REQUEST_TIMEOUT_MS` | integer | No | `30000` | HTTP request timeout in milliseconds |

### Configuration Validation
- **Startup Validation**: All required variables checked at module load
- **Type Safety**: Getters parse and validate types (number, boolean, etc.)
- **Range Validation**: Numeric values checked against sensible bounds
- **Fail Fast**: Missing/invalid configuration causes immediate startup failure
- **Clear Errors**: Error messages specify exactly what's missing or wrong

## 🐞 Error Handling

### Error Classification
1. **Configuration Errors**: Missing/invalid environment variables
   - **Handling**: Fail fast during startup with clear error message
   - **Example**: `Missing required environment variable: NVIDIA_NIM_API_KEY`

2. **Input Validation Errors**: Invalid API requests
   - **Handling**: Return 400 Bad Request with validation details
   - **Example**: `Question is required and must be between 1 and 1000 characters`

3. **Service Unavailable Errors**: External dependencies down
   - **Handling**: Return 503 Service Unavailable, log detailed error
   - **Examples**: NVIDIA NIM API timeout, vector store connection failure

4. **Processing Errors**: Internal failures during query processing
   - **Handling**: Return 500 Internal Server Error, log stack trace
   - **Examples**: PDF processing failure, embedding generation error

5. **Timeout Errors**: Requests exceeding time limits
   - **Handling**: Return 504 Gateway Timeout
   - **Trigger**: Request timeout middleware

### Error Response Format
All errors follow a consistent JSON format:
```json
{
  "error": "Human-readable error message",
  "code": "ERROR_TYPE",
  "timestamp": "ISO timestamp",
  "path": "/request/path",
  "method": "HTTP_METHOD"
}
```

### Specific Error Codes
- `VALIDATION_ERROR`: Invalid request input
- `CONFIGURATION_ERROR`: Missing/invalid configuration
- `EXTERNAL_SERVICE_ERROR`: NVIDIA NIM or other external service failure
- `INTERNAL_ERROR`: Unexpected internal failure
- `TIMEOUT_ERROR`: Request processing timeout
- `RATE_LIMIT_ERROR`: Too many requests

### Error Handling Middleware (Fastify)
```javascript
// Custom error handler
fastify.setErrorHandler((error, request, reply) => {
  const statusCode = error.statusCode || 500;
  
  logger.error({
    error: error.message,
    stack: error.stack,
    path: request.url,
    method: request.method,
    requestId: request.id
  }, "Request processing error");
  
  // Don't expose internal errors in production
  const message = process.env.NODE_ENV === 'production' 
    ? 'Internal server error' 
    : error.message;
    
  reply.code(statusCode).send({
    error: message,
    code: error.code || 'INTERNAL_ERROR',
    timestamp: new Date().toISOString(),
    path: request.url,
    method: request.method
  });
});
```

## 📝 Logging & Observability

### Logging Strategy
- **Logger**: Pino (Fastify's default) for structured JSON logging
- **Levels**: 
  - `trace`: Detailed debugging information
  - `debug`: Debugging information
  - `info`: General operational information
  - `warn`: Warning conditions
  - `error`: Error conditions
  - `fatal`: Critical errors requiring immediate attention
- **Output**: Console (stdout/stderr) for container compatibility

### Log Fields
Standard fields included in all log entries:
- `timestamp`: ISO timestamp
- `level`: Log level string
- `pid`: Process ID
- `hostname`: Hostname
- `msg`: Log message
- Additional context-specific fields as needed

### Component-Specific Logging

#### Server Logging
```javascript
// Request logging (Fastify built-in)
fastify.addHook('onRequest', (request, reply, done) => {
  request.log.info({
    method: request.method,
    url: request.url,
    hostname: request.hostname,
    remoteAddress: request.ip,
    requestId: request.id
  }, "Incoming request");
  done();
});

// Response logging
fastify.addHook('onResponse', (request, reply, done) => {
  reply.log.info({
    method: request.method,
    url: request.url,
    statusCode: reply.statusCode,
    responseTime: reply.getResponseTime(),
    requestId: request.id
  }, "Request completed");
  done();
});
```

#### RAG Pipeline Logging
```javascript
// In processQuery method
logger.debug(`Starting query processing`, {
  queryLength: query.length,
  queryPreview: query.substring(0, 50) + "..."
});

logger.debug(`Generated query embedding`, {
  embeddingLength: queryEmbedding.length
});

logger.debug(`Vector search completed`, {
  resultsCount: searchResults.length,
  topScore: searchResults[0]?.score || 0
});

logger.info(`Query processed successfully`, {
  processingTimeMs: Date.now() - startTime,
  answerLength: answer.length,
  sourcesCount: sources.length
});
```

#### Error Logging
```javascript
logger.error(`Failed to process PDF`, {
  filePath: pdfPath,
  error: error.message,
  stack: error.stack
});
```

### Observability Endpoints
1. **Health Check** (`/health`): Basic liveness/readiness
2. **Detailed Status** (`/status` - MVP 2): 
   - Vector store statistics
   - Performance metrics (latency, throughput)
   - Resource usage (memory, CPU)
   - Error rates
   - Last processing timestamps

### Metrics Collection (Planned for MVP 2)
- **Request Metrics**: 
  - Request count, rate, duration
  - Status code distribution
  - Payload sizes
- **Business Metrics**:
  - Queries processed per minute
  - Average context retrieval time
  - Average LLM generation time
  - Cache hit ratio (when implemented)
- **Resource Metrics**:
  - Memory usage (heap, RSS)
  - CPU utilization
  - Event loop delay
- **External Service Metrics**:
  - NVIDIA NIM API latency and error rates
  - Vector store query latency

## 🔒 Security Design

### Authentication & Authorization
**Current State (MVP 1)**:
- No authentication (intended for trusted/internal use only)
- API accessible to anyone who can reach the server

**Planned Enhancements (MVP 2+)**:
- **API Key Authentication**: 
  - Optional API key requirement for `/query` endpoint
  - Header: `X-API-Key` or `Authorization: Bearer <key>`
  - Configurable via `REQUIRE_API_KEY` environment variable
- **Rate Limiting**:
  - Per-IP basis using `fastify-rate-limit` or similar
  - Configurable limits (requests/minute, burst)
  - Graduated response: warning → delay → rejection
- **CORS Restrictions**:
  - Default: disabled (same-origin only)
  - Configurable origins for specific domains
  - Pre-flight request handling

### Data Protection
#### Data in Transit
- **Internal Communication**:
  - MVP 1: Localhost only (loopback interface)
  - MVP 2: Docker bridge network (isolated)
- **External Communication**:
  - HTTPS enforced for all NVIDIA NIM API calls
  - Certificate validation enabled
  - TLS 1.2+ required
  - Certificate pinning considered for high-security deployments

#### Data at Rest
- **PDF Document**:
  - Stored in repository (consider adding to `.gitignore` for sensitive docs)
  - Option: Store outside repo and provide path via config
  - For sensitive deployments: filesystem encryption
- **Vector Store**:
  - MVP 1: Ephemeral (in-memory, lost on restart)
  - MVP 2: Persistent storage - encryption options:
    - Docker volume encryption (`--opt encrypted`)
    - Host-level encryption (LUKS, BitLocker, FileVault)
    - Application-level encryption before storage

### Input Validation & Sanitization
**Input Validation**:
- **Question Field**:
  - Required: Yes
  - Type: String
  - Length: 1-1000 characters (configurable)
  - Content: Basic sanity check (no null bytes, etc.)
- **Options Object**:
  - `top_k`: Integer, 1-20
  - `similarity_threshold`: Float, 0.0-1.0
  - `include_sources`: Boolean

**Input Sanitization**:
- **HTML/Script Prevention**:
  - Basic stripping of HTML tags if web interface added
  - Currently API-only, so XSS risk minimal
- **Injection Prevention**:
  - No SQL database → no SQL injection risk
  - No shell command execution → no command injection
  - Path traversal: strict allowlist for file access (`iso_it.pdf` only)
- **JSON Bomb Protection**:
  - Limit request body size (Fastify default: 100. 1MB)
  - Depth limiting for JSON parsing

### API Security
**Rate Limiting** (to be implemented):
```javascript
// Example using fastify-rate-limit
fastify.register(require('@fastify/rate-limit'), {
  max: 100, // requests
  timeWindow: 60000, // per minute
  ban: 2, // ban IP for 2 periods after exceeding limit
  redis: { // Optional: use Redis for distributed rate limiting
    host: 'localhost',
    port: 6379
  }
});
```

**Security Headers** (if serving web content):
```javascript
// Would be implemented if adding web interface
fastify.register(require('@fastify/helmet'), {
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data: ", "validator.nvidia.com"]
    }
  },
  referrerPolicy: { policy: 'no-referrer' },
  xContentTypeOptions: true,
  xFrameOptions: true,
  xXSSProtection: true
});
```

### Dependency Security
- **Scanning**: Regular `npm audit` and `npm audit fix`
- **Lockfile**: `package-lock.json` for reproducible builds
- **Updates**: Scheduled dependency updates
- **Private Packages**: Option to use internal registry for vetted packages
- **Minimal Footprint**: Only essential dependencies to reduce attack surface

### Container Security (MVP 2)
- **Non-Root User**: 
  ```dockerfile
  # Dockerfile example
  FROM node:18-alpine
  
  # Create non-root user
  RUN addgroup -g 1001 appgroup && adduser -D -u 1001 -G appgroup appuser
  
  # Switch to non-root user
  USER appuser
  
  # Set working directory
  WORKDIR /app
  
  # Copy application
  COPY --chown=appuser:appgroup . .
  
  # Expose port
  EXPOSE 3000
  
  # Start application
  CMD ["npm", "start"]
  ```
- **Read-Only Filesystem**: Where possible (except for volumes)
- **Drop Privileges**: Remove unnecessary Linux capabilities
- **Resource Limits**: 
  ```yaml
  # docker-compose.yml
  services:
    api:
      deploy:
        resources:
          limits:
            cpus: "2.0"
            memory: 1G
          reservations:
            cpus: "500m"
            memory: 512M
  ```
- **Secrets Management**: 
  - Docker secrets for production
  - Environment variables for development (with caution)
  - Consider HashiCorp Vault or AWS Secrets Manager for production

## ⚡ Performance Considerations

### Latency Optimization
1. **Connection Pooling**: 
   - Reuse HTTP connections to NVIDIA NIM APIs
   - Implement keep-alive for external API calls
2. **Async Processing**:
   - Non-blocking I/O for all API calls
   - Parallelize independent operations where possible
3. **Request Batching**:
   - Batch multiple embedding requests when beneficial
   - Consider batching for similar queries (with cache)
4. **Result Streaming**:
   - Stream LLM responses for better perceived performance
   - Implement progressive response delivery

### Throughput Optimization
1. **Worker Pool Pattern**:
   - Limit concurrent request processing to prevent overload
   - Queue excess requests with configurable timeout
2. **Caching Strategy** (MVP 2+):
   - Cache frequent query responses (with TTL)
   - Cache embedding results for repeated text
   - Implement LRU or LFU cache eviction
3. **Batch Processing**:
   - Process multiple queries in parallel when safe
   - Batch embedding generation for efficiency

### Resource Optimization
1. **Memory Management**:
   - Stream large PDFs instead of loading entirely in memory
   - Release references to large objects after use
   - Monitor memory usage and trigger GC when needed
2. **CPU Efficiency**:
   - Optimize text processing algorithms
   - Use efficient string concatenation (array.join)
   - Minimize object creation in hot paths
3. **I/O Optimization**:
   - Use buffered file operations
   - Minimize disk access for temporary data
   - Consider memory-mapped files for large datasets

### Scaling Considerations
**Vertical Scaling**:
- **API Server**: Increase CPU/RAM based on concurrent request volume
- **Vector Store**: Increase resources based on dataset size and query complexity

**Horizontal Scaling** (Future):
- **Stateless API**: Can be replicated behind load balancer
- **Shared State**: Vector store must be shared (Qdrant supports clustering)
- **Challenges**:
  - Coordinating PDF processing updates
  - Managing embedding generation costs
  - Handling distributed caching

### Performance Monitoring
- **APM Integration**: Hooks for OpenTelemetry or similar
- **Custom Metrics**: 
  - Request latency percentiles (p50, p95, p99)
  - Throughput (requests/second)
  - Error rates
  - Resource utilization
- **Health Checks**: Extended endpoints with detailed metrics

## 🧪 Testing Strategy

### Unit Testing
**Framework**: Jest or Vitest
**Coverage Target**: 80%+ line coverage
**Test Categories**:
1. **Component Isolation**:
   - PDFProcessor: text extraction, cleaning, chunking
   - VectorStoreManager: initialization, add/search/clear operations
   - RAGPipeline: prompt building, context formatting, error handling
   - Config: validation, type conversion, default values
2. **Utility Functions**:
   - String manipulation helpers
   - Math/utils functions
   - Validation functions

**Example Test Structure**:
```javascript
describe('PDFProcessor', () => {
  let processor;
  
  beforeEach(() => {
    processor = new PDFProcessor();
  });
  
  describe('extractText', () => {
    it('should extract text from valid PDF', async () => {
      // Mock or use test fixture
      const text = await processor.extractText('./test/fixtures/sample.pdf');
      expect(text).toBeTypeOf('string');
      expect(text.length).toBeGreaterThan(0);
    });
    
    it('should throw error for non-existent file', async () => {
      await expect(
        processor.extractText('./nonexistent.pdf')
      ).rejects.toThrow(/Failed to extract text/);
    });
  });
  
  describe('chunkText', () => {
    it('should split text into overlapping chunks', () => {
      const text = "A".repeat(100); // 100 'A' characters
      const chunks = processor.chunkText(text, { chunkSize: 30, chunkOverlap: 10 });
      
      expect(chunks).toHaveLength(4); // 100 / (30-10) = 5, but with overlap = 4
      expect(chunks[0].content.length).toBeLessThanOrEqual(30);
      expect(chunks[0].content).toBe("A".repeat(30));
    });
  });
});
```

### Integration Testing
**Focus**: Component interactions and end-to-end flows
**Test Categories**:
1. **API End-to-End**:
   - Full request/response cycle
   - Error scenario handling
   - Validation edge cases
2. **Component Interactions**:
   - PDFProcessor → VectorStoreManager flow
   - RAGPipeline orchestration with mocked dependencies
   - Configuration propagation through layers
3. **Database/Store Interactions**:
   - Vector store persistence (MVP 2 with Qdrant)
   - Backup and restore procedures
   - Concurrent access patterns

**Example Integration Test**:
```javascript
describe('RAG Pipeline Integration', () => {
  let pipeline;
  let mockVectorStore;
  let mockPdfProcessor;
  
  beforeEach(() => {
    mockVectorStore = {
      initialize: jest.fn(),
      addVectors: jest.fn(),
      searchSimilar: jest.fn(),
      clear: jest.fn(),
      count: jest.fn(),
      getInfo: jest.fn()
    };
    
    mockPdfProcessor = {
      processPDF: jest.fn()
    };
    
    pipeline = new RAGPipeline(mockVectorStore, mockPdfProcessor);
    // Mock embedding and LLM clients
    pipeline.embeddingClient = {
      embedQuery: jest.fn().mockResolvedValue([0.1, 0.2, 0.3])
    };
    pipeline.llmClient = {
      generate: jest.fn().mockResolvedValue({
        text: "Test answer",
        usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 }
      })
    };
  });
  
  it('should process a query successfully', async () => {
    // Setup mocks
    mockPdfProcessor.processPDF.mockResolvedValue([
      { id: '1', content: 'Test content', metadata: { page_number: 1 } }
    ]);
    
    mockVectorStore.searchSimilar.mockResolvedValue([
      { id: '1', content: 'Test content', score: 0.9, metadata: { page_number: 1 } }
    ]);
    
    // Process query
    const result = await pipeline.processQuery("What is test?");
    
    // Assertions
    expect(result.answer).toBe("Test answer");
    expect(result.sources).toHaveLength(1);
    expect(result.processing_time_ms).toBeGreaterThan(0);
    expect(pipeline.embeddingClient.embedQuery).toHaveBeenCalledWith("What is test?");
    expect(pipeline.llmClient.generate).toHaveBeenCalled();
  });
});
```

### End-to-End Testing
**Tools**: Supertest (for API), Cucumber or Playwright (for UI if added)
**Scenarios**:
1. **Happy Path**:
   - Start server with sample PDF
   - Ask valid question
   - Receive relevant answer with sources
2. **Edge Cases**:
   - Empty question
   - Very long question
   - Question with special characters
   - Question outside knowledge domain
3. **Error Conditions**:
   - Missing API key
   - Invalid PDF file
   - External service unavailable
   - Malformed request
4. **Performance**:
   - Response time under load
   - Memory usage stability
   - Concurrent request handling

### Testing Environment
- **Test Dependencies**: 
  - Jest/Vitest for unit/integration testing
  - Supertest for API testing
  - Testcontainers or Docker for integration tests with external dependencies
  - Faker.js for test data generation
- **Test Data**:
  - Sample PDF fixtures with known content
  - Mocked external service responses
  - Edge case inputs
- **CI Integration**:
  - Automated testing on pull requests
  - Coverage reporting
  - Performance regression testing

## 📝 Implementation Notes

### Development Guidelines
1. **Code Style**:
   - Follow existing code style in repository
   - Use ES2020+ features (optional chaining, nullish coalescing, etc.)
   - Prefer `const` over `let`, avoid `var`
   - Use arrow functions for callbacks, regular functions for methods
2. **Error Handling**:
   - Always catch and log async errors
   - Provide meaningful error messages to users (without leaking internals)
   - Use custom error types for programmatic error handling
3. **Logging**:
   - Use appropriate log levels (debug/info/warn/error)
   - Include relevant context in log messages
   - Avoid logging sensitive information (API keys, user data)
4. **Security**:
   - Validate all inputs
   - Escape outputs where necessary
   - Follow principle of least privilege
5. **Performance**:
   - Avoid synchronous operations in hot paths
   - Use efficient algorithms and data structures
   - Consider memory implications of data structures

### PDF Processing Specifics
- **Large PDFs**: Consider streaming processing for PDFs > 100MB
- **Encoding**: Handle various PDF encodings (UTF-8, UTF-16, etc.)
- **Images**: Currently ignore images; future work could use OCR or vision models
- **Tables**: Preserve table structure where possible (current: treat as text)
- **Hybrid Content**: Handle mixed text/layout content gracefully

### Vector Store Specifics
- **Embedding Dimension**: Validate consistency between embeddings and store
- **Similarity Metric**: Cosine similarity (standard for text embeddings)
- **Indexing**: Consider approximate nearest neighbor for large datasets (MVP 2+)
- **Filtering**: Support metadata-based filtering (MVP 2+)
- **Persistence**: Ensure proper serialization/deserialization of vectors

### RAG Pipeline Specifics
- **Context Window Management**:
  - Estimate token count from character count (rough approximation)
  - Implement truncation strategies (truncate end, summarize middle)
  - Consider query-relevant summarization for long contexts
- **Prompt Engineering**:
  - Experiment with different prompt templates
  - Consider few-shot examples for better consistency
  - Implement chain-of-thought for complex reasoning (future)
- **Response Post-processing**:
  - Clean up LLM artifacts (repetition, irrelevant content)
  - Validate answer relevance to question
  - Add confidence scoring (future)

### External API Integration
- **Retry Logic**:
  - Exponential backoff with jitter
  - Circuit breaker pattern to prevent cascading failures
  - Configurable retry attempts and delays
- **Timeouts**:
  - Per-request timeouts for external API calls
  - Separate timeouts for connection vs. response
  - Configurable via environment variables
- **Rate Limiting Awareness**:
  - Track usage to stay within NVIDIA NIM limits
  - Implement queuing or throttling if needed
  - Provide clear feedback when rate limited

### Deployment Considerations
- **Environment Parity**: 
  - Keep dev/prod environments as similar as possible
  - Use Docker for consistent environments
  - Document differences explicitly
- **Configuration Management**:
  - Separate configs for different environments (.env.dev, .env.prod)
  - Consider configuration management tools for complex deployments
  - Never commit secrets to version control
- **Observability**:
  - Ensure logs are structured and parsable
  - Provide health checks for orchestration systems
  - Plan for metric collection and alerting
- **Backup & Recovery**:
  - Document backup procedures for persistent components
  - Test restore procedures regularly
  - Consider point-in-time recovery for vector store (MVP 2+)

## 🔚 Future Extension Points

### Planned Enhancements
1. **Multi-turn Conversation** (LangGraph):
   - Conversation state management
   - Contextual follow-up questions
   - Chat history persistence (short-term and long-term)
   - Conversation summarization for long histories

2. **Enhanced Retrieval**:
   - Hybrid search (vector + BM25 keyword search)
   - Re-ranking with cross-encoders
   - Query expansion and rewriting
   - Metadata filtering and boosting
   - Semantic caching

3. **Observability & Monitoring**:
   - Prometheus metrics endpoint
   - Distributed tracing (OpenTelemetry)
   - Structured logging (JSON format with trace IDs)
   - Custom dashboards (Grafana)
   - Alerting on SLO violations

4. **Security Enhancements**:
   - Authentication (API keys, JWT, OAuth)
   - Fine-grained authorization (RBAC)
   - Request/response encryption options
   - Comprehensive audit logging
   - Input validation schemas (Zod/Joi)

5. **Performance Optimizations**:
   - Response caching (Redis/Memory)
   - Request/response compression
   - Connection pooling optimization
   - Async pipeline execution
   - Model quantization and optimization
   - GPU acceleration for embeddings (where available)

6. **Deployment & Operations**:
   - Kubernetes Helm charts
   - Automated backup/restore (Velero or custom)
   - Blue/green deployment strategies
   - Canary releases
   - Chaos engineering testing
   - Secrets management integration (Vault, AWS Secrets Manager)

7. **Document Processing Enhancements**:
   - Table structure preservation
   - Figure/OEM description (with vision models)
   - Multi-document support and cross-document queries
   - Automatic document versioning and change detection
   - Language detection and translation
   - Accessibility features (alt text generation)

8. **User Experience Improvements**:
   - Web interface with chat-like experience
   - Source highlighting in context
   - Feedback mechanisms (thumbs up/down)
   - Conversation sharing and export
   - Customizable response styles (concise, detailed, bullet points)

### Technical Debt Items
- **TypeScript Migration**: Improve developer experience and catch errors early
- **Comprehensive Testing**: Increase test coverage, add mutation testing
- **CI/CD Pipeline**: Automated testing, security scanning, deployment
- **Configuration Management**: Externalize configuration (Consul, etcd, cloud provider)
- **Feature Flags**: Enable gradual rollout of new features
- **API Versioning**: Support multiple API versions simultaneously
- **Database Migrations**: Structured approach for vector store schema changes
- **Documentation Generation**: Automated API documentation from code/JSDoc

---

**Document Version**: 1.0.0  
**Last Updated**: July 7, 2026  
**Design Review**: Initial MVP 1 Specifications  
**Next Review**: Upon MVP 2 Planning  

*This document is part of the RAG FAQ Bot documentation suite. See also:*
- *README.md - Project overview and quick start*
- *RUNBOOK.md - Operational procedures and troubleshooting*
- *ARCHITECTURE.md - High-level system architecture*
- *PLAN.md - Implementation roadmap and tracking*