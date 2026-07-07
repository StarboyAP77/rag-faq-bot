# RAG FAQ Bot - Architecture

High-level system architecture and component interactions for the RAG FAQ Bot system.

## 📋 Table of Contents
- [Overview](#overview)
- [System Context](#system-context)
- [Component Architecture](#component-architecture)
- [Data Flow](#data-flow)
- [Deployment Architecture](#deployment-architecture)
- [Technology Choices Rationale](#technology-choices-rationale)
- [Scalability & Performance Considerations](#scalability--performance-considerations)
- [Failure Modes & Resilience](#failure-modes--resilience)
- [Security Architecture](#security-architecture)
- [Integration Points](#integration-points)
- [Data Model](#data-model)
- [API Contracts](#api-contracts)
- [Future Evolution](#future-evolution)

## 🔍 Overview

This document describes the high-level architecture of the RAG FAQ Bot system, which provides question-answering capabilities based on the ISO IT PDF document using Retrieval-Augmented Generation (RAG) techniques. The system combines information retrieval with large language models to provide accurate, contextually relevant answers.

## 🌐 System Context

```mermaid
graph TD
    A[End Users/Applications] -->|HTTP Requests| B(RAG FAQ Bot System)
    B -->|Query Processing| C[PDF Knowledge Base]
    B -->|Embedding Generation| D[NVIDIA NIM Embeddings API]
    B -->|Answer Generation| E[NVIDIA NIM LLM API]
    style B fill:#f9f,stroke:#333
    style C:#bbf
    style D:#bfb
    style E:#bfb
```

### External Systems
- **End Users/Applications**: Humans or systems asking questions via HTTP API
- **NVIDIA NIM Embeddings API**: External service for generating text embeddings
- **NVIDIA NIM LLM API**: External service for generating answers from context
- **PDF Knowledge Base**: The `iso_it.pdf` document containing IT and cybersecurity standards

## 🧩 Component Architecture

```mermaid
graph TD
    subgraph RAG FAQ Bot System
        A[HTTP API Layer] --> B[Request Handler]
        B --> C[RAG Pipeline Orchestrator]
        C --> D[Query Embedding Generator]
        C --> E[Vector Store Manager]
        C --> F[Context Retriever]
        C --> G[Prompt Builder]
        C --> H[LLM Response Generator]
        C --> I[Response Formatter]
        E --> J[Vector Storage]
        J --> K[PDF Document Chunks]
        D --> L[NVIDIA NIM Embeddings]
        H --> M[NVIDIA NIM LLM]
    end
    
    subgraph Initialization
        N[PDF Processor] --> O[Text Extractor]
        O --> P[Text Cleaner]
        P --> Q[Text Chunker]
        Q --> R[Embedding Generator]
        R --> S[Vector Store Populator]
    end
    
    style A fill:#f9f,stroke:#333
    style B fill:#bbf,stroke:#333
    style C fill:#bbf,stroke:#333
    style D fill:#dfd,stroke:#333
    style E fill:#dfd,stroke:#333
    style F fill:#dfd,stroke:#333
    style G fill:#dfd,stroke:#333
    style H fill:#dfd,stroke:#333
    style I fill:#dfd,stroke:#333
    style J fill:#dfd,stroke:#333
    style K fill:#efe,stroke:#333
    style L fill:#efe,stroke:#333
    style M fill:#efe,stroke:#333
    style N fill:#ffe,stroke:#333
    style O fill:#ffe,stroke:#333
    style P fill:#ffe,stroke:#333
    style Q fill:#ffe,stroke:#333
    style R fill:#ffe,stroke:#333
    style S fill:#ffe,stroke:#333
```

### Core Components

#### 1. HTTP API Layer (`src/server.js`)
- **Responsibility**: Exposes RESTful API endpoints for external interaction
- **Endpoints**:
  - `POST /query`: Main endpoint for question answering
  - `GET /health`: Health check endpoint
  - `GET /status`: Detailed system status (MVP 2 planned)
- **Technology**: Fastify web framework
- **Responsibilities**: Request validation, response formatting, error handling, logging

#### 2. Request Handler
- **Responsibility**: Validates incoming requests, extracts query parameters
- **Validation**: 
  - Checks for required `question` field
  - Validates question length and content
  - Sanitizes input to prevent injection attacks

#### 3. RAG Pipeline Orchestrator (`src/ragPipeline.js`)
- **Responsibility**: Coordinates the end-to-end RAG process
- **Workflow**:
  1. Receive validated query from request handler
  2. Generate query embedding
  3. Retrieve relevant context from vector store
  4. Build prompt with query and context
  5. Generate answer using LLM
  6. Format and return response

#### 4. Query Embedding Generator
- **Responsibility**: Converts text queries into vector embeddings
- **Integration**: Calls NVIDIA NIM Embeddings API
- **Model**: `nvidia/nv-embed-v1` (as specified)
- **Output**: Numerical vector representation of the query

#### 5. Vector Store Manager (`src/vectorStore.js`)
- **Responsibility**: Manages storage and retrieval of document embeddings
- **MVP 1 Implementation**: In-memory vector store (using `@langchain/community` memory vector store)
- **MVP 2 Implementation**: Persistent Qdrant vector database
- **Operations**:
  - Initialize/connect to vector store
  - Insert document chunks with embeddings
  - Search for similar vectors (cosine similarity)
  - Delete/clear collections (for reprocessing)

#### 6. Context Retriever
- **Responsibility**: Finds most relevant document chunks for a query
- **Process**:
  - Receives query embedding from embedding generator
  - Performs similarity search in vector store
  - Returns top-K chunks above similarity threshold
  - Applies re-ranking or filtering if needed

#### 7. Prompt Builder
- **Responsibility**: Constructs prompts for the LLM
- **Template Structure**:
  ```
  You are an helpful assistant that answers questions based on the provided context.
  
  Context:
  {retrieved_chunks}
  
  Question: {user_question}
  
  Answer:
  ```
- **Considerations**: 
  - Token limit management
  - Context relevance weighting
  - Citation inclusion (for MVP 2)

#### 8. LLM Response Generator
- **Responsibility**: Generates answers using the LLM
- **Integration**: Calls NVIDIA NIM LLM API
- **Model**: `nvidia/nemotron-mini-4b-instruct` (as specified)
- **Parameters**: Temperature, max tokens, etc. (configurable)

#### 9. Response Formatter
- **Responsibility**: Structures the final response
- **Output Format**:
  ```json
  {
    "answer": "Generated answer text",
    "sources": [
      {
        "content": "Relevant text chunk",
        "page": 5,
        "score": 0.87
      }
    ],
    "usage": {
      "prompt_tokens": 150,
      "completion_tokens": 50,
      "total_tokens": 200
    }
  }
  ```

#### 10. PDF Processor (Initialization Pipeline)
- **Responsibility**: Processes the source PDF into searchable format
- **Components**:
  - **Text Extractor**: Uses `pdfjs-dist` to extract text from PDF
  - **Text Cleaner**: Normalizes whitespace, removes artifacts
  - **Text Chunker**: Splits text into overlapping chunks
  - **Embedding Generator**: Creates embeddings for each chunk
  - **Vector Store Populator**: Stores chunks with embeddings

## 🔄 Data Flow

### Query Processing Flow
```mermaid
sequenceDiagram
    participant Client as End User
    participant API
    participant Handler
    participant Orchestrator
    participant Embedder
    participant Vector
    participant Retriever
    participant PromptBuilder
    participant LLMGen
    participant Formatter
    participant NIMEmbed
    participant NIMLLM
    participant VectorStore

    Client->>API: POST /query { "question": "..." }
    API->>Handler: Validate request
    Handler->>Orchestrator: Validated question
    Orchestrator->>Embedder: Generate query embedding
    Embedder->>NIMEmbed: Call embedding API
    NIMEmbed-->>Embedder: Query vector
    Embedder->>Orchestrator: Query embedding
    Orchestrator->>Vector: Search similar vectors
    Vector->>VectorStore: Perform similarity search
    VectorStore-->>Vector: Top-K chunks with scores
    Vector->>Orchestrator: Relevant chunks
    Orchestrator->>PromptBuilder: Build prompt with context
    PromptBuilder->>LLMGen: Generate answer
    LLMGen->>NIMLLM: Call LLM API
    NIMLLM-->>LLMGen: Generated answer
    LLMGen->>Formatter: Format response
    Formatter->>Orchestrator: Final response
    Orchestrator->>API: Return response
    API->>Client: JSON response
```

### PDF Ingestion Flow (Startup/Manual)
```mermaid
sequenceDiagram
    participant System as RAG FAQ Bot System
    participant Processor as PDF Processor
    participant Extractor as Text Extractor
    participant Cleaner as Text Cleaner
    participant Chunker as Text Chunker
    participant Embedder as Embedding Generator
    participant Vector as Vector Store Manager
    participant VectorStore as Vector Storage
    participant FS as File System

    System->>Processor: Initialize (startup or manual trigger)
    Processor->>Extractor: Extract text from iso_it.pdf
    Extractor->>FS: Read iso_it.pdf
    FS-->>Extractor: PDF binary data
    Extractor->>Extractor: Extract text using pdfjs-dist
    Extractor-->>Processor: Raw text
    Processor->>Cleaner: Clean and normalize text
    Cleaner-->>Processor: Cleaned text
    Processor->>Chunker: Split into chunks
    Chunker-->>Processor: Text chunks with metadata
    Processor->>Embedder: Generate embeddings for chunks
    Embedder->>NIMEmbed: Call embedding API (batch)
    NIMEmbed-->>Embedder: Chunk vectors
    Embedder->>Processor: Chunks with embeddings
    Processor->>Vector: Store chunks in vector store
    Vector->>VectorStore: Insert vectors with metadata
    VectorStore-->>Vector: Acknowledgement
    Vector->>Processor: Storage complete
    Processor->>System: Initialization complete
```

## 🏗️ Deployment Architecture

### MVP 1 (Development/Local)
```mermaid
graph TD
    subgraph Local Machine
        A[Client Applications] -->|HTTP| B[Node.js/Fastify Server]
        B --> C[In-Memory Vector Store]
        B --> D[PDF Processor]
        D --> E[iso_it.pdf]
        B --> F[External APIs]
        F --> G[NVIDIA NIM Embeddings]
        F --> H[NVIDIA NIM LLM]
    end
    
    style B fill:#f9f,stroke:#333
    style C fill:#bbf,stroke:#333
    style D fill:#bbf,stroke:#333
    style E fill:#efe,stroke:#333
    style F fill:#dfd,stroke:#333
    style G,H fill:#efe,stroke:#333
```

### MVP 2 (Production with Docker)
```mermaid
graph TD
    subgraph Docker Network
        subgraph Services
            A[Client Applications] -->|HTTP| B[API Service]
            B --> C[Qdrant Vector Database]
            B --> D[PDF Processor init only]
            D --> E[iso_it.pdf]
            B --> F[External APIs]
            F --> G[NVIDIA NIM Embeddings]
            F --> H[NVIDIA NIM LLM]
        end
        
        subgraph Volumes
            I[qdrant_storage/] --> C
        end
    end

    style B fill:#f9f,stroke:#333
    style C fill:#bbf,stroke:#333
    style D fill:#bbf,stroke:#333
    style E fill:#efe,stroke:#333
    style F fill:#dfd,stroke:#333
    style G fill:#efe,stroke:#333
    style H fill:#efe,stroke:#333
    style I fill:#efe,stroke:#333,stroke-dasharray: 2 2
```

#### Docker Services (docker-compose.yml)
```yaml
version: '3.8'
services:
  api:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - NVIDIA_NIM_API_KEY=${NVIDIA_NIM_API_KEY}
      - EMBEDDING_MODEL_URL=${EMBEDDING_MODEL_URL}
      - LLM_MODEL_URL=${LLM_MODEL_URL}
      - QDRANT_HOST=qdrant
      - QDRANT_PORT=6333
      - COLLECTION_NAME=faq_documents
    volumes:
      - ./iso_it.pdf:/app/iso_it.pdf:ro
      - ./qdrant_storage:/app/qdrant_storage
    depends_on:
      - qdrant
    restart: unless-stopped

  qdrant:
    image: qdrant/qdrant:v1.7.0
    ports:
      - "6333:6333"
    volumes:
      - ./qdrant_storage:/qdrant/storage
    environment:
      - QDRANT__SERVICE__GRPC_PORT=50051
    restart: unless-stopped
```

## ⚙️ Technology Choices Rationale

### Node.js & Fastify
- **Why**: High performance, low overhead, excellent for I/O-bound APIs
- **Alternatives Considered**: Express (higher overhead), Koa (similar but less mature ecosystem)
- **Benefits**: Schema-based validation, excellent performance, rich plugin ecosystem

### LangChain.js
- **Why**: Provides modular RAG components, abstractions for LLMs and vector stores
- **Alternatives Considered**: Custom implementations (more work), LlamaIndex (less mature in JS)
- **Benefits**: Swappable components, community support, reduces boilerplate

### NVIDIA NIM
- **Why**: Free access to enterprise-grade models, optimized inference
- **Models Selected**:
  - **Embeddings**: `nvidia/nv-embed-v1` - High-quality text embeddings
  - **LLM**: `nvidia/nemotron-mini-4b-instruct` - Efficient instruction-following model
- **Alternatives Considered**: OpenAI API (cost), Hugging Face (self-hosting complexity)
- **Benefits**: No hosting overhead, consistent performance, enterprise support

### Vector Store Options
#### MVP 1: In-Memory Vector Store
- **Why**: Simplicity for development, zero external dependencies
- **Trade-offs**: Data lost on restart, not suitable for production
- **Implementation**: Using LangChain's `MemoryVectorStore`

#### MVP 2: Qdrant
- **Why**: Purpose-built vector database, excellent performance, easy Docker deployment
- **Alternatives Considered**: 
  - Pinecone (excellent but cost)
  - Weaviate (feature-rich but heavier)
  - FAISS (excellent but more complex deployment)
- **Benefits**: 
  - Horizontal scalability
  - Persistent storage
  - Rich query capabilities
  - Docker-friendly
  - Active community

### PDF Processing: pdfjs-dist
- **Why**: Reliable, pure JavaScript PDF parser, no native dependencies
- **Alternatives Considered**: 
  - PDFExtract (tesseract-based, more complex setup)
  - Pdf-poppler/libreoffice (system dependencies)
- **Benefits**: 
  - Works in Node.js without system dependencies
  - Good text extraction quality
  - Actively maintained

## 📈 Scalability & Performance Considerations

### Horizontal Scaling (Future)
- **Stateless API Layer**: Can be scaled behind load balancer
- **Shared Vector Store**: Qdrant supports clustering for HA and scale
- **Challenges**: 
  - Ensuring consistent vector store updates
  - Managing embedding generation costs
  - Handling PDF processing in distributed environment

### Vertical Scaling
- **API Server**: Scale CPU/RAM based on concurrent request volume
- **Vector Store**: Scale based on dataset size and query complexity
- **Bottlenecks**: 
  - External NVIDIA NIM API calls (rate limits, latency)
  - Embedding generation (CPU/GPU bound)
  - LLM inference (typically the slowest part)

### Performance Optimization Strategies
1. **Caching LLM Responses**: Cache frequent queries (with TTL)
2. **Batch Embedding Generation**: Process multiple texts in single API call
3. **Async Processing**: Non-blocking I/O for API calls
4. **Connection Pooling**: Reuse HTTP connections to NVIDIA NIM
5. **Result Streaming**: Stream LLM responses for better perceived performance
6. **Query Optimization**: 
   - Adjust TOP_K based on query complexity
   - Dynamic similarity thresholds
   - Query rewriting for better retrieval

### Resource Requirements
| Component | MVP 1 (Dev) | MVP 2 (Prod) | Notes |
|-----------|-------------|--------------|-------|
| **Memory** | 512MB-1GB | API: 1GB, Qdrant: 2GB+ | Qdrant needs more for indexing |
| **CPU** | 2 cores | API: 2 cores, Qdrant: 2-4 cores | Depends on query volume |
| **Storage** | PDF size only | 2-5x PDF text size (Qdrant) | SSD recommended |
| **Network** | Moderate | Higher (API calls to NIM) | Bandwidth for embedding/LLM calls |

## ⚠️ Failure Modes & Resilience

### Failure Scenarios & Mitigations

#### 1. NVIDIA NIM API Unavailability
- **Impact**: Cannot generate embeddings or answers
- **Detection**: API timeout/error responses
- **Mitigation**:
  - Circuit breaker pattern (temporarily reject requests)
  - Fallback to cached responses for frequent queries
  - Clear error messaging to users
  - Automatic recovery when service restored

#### 2. Vector Store Corruption/Loss
- **Impact**: Inability to retrieve relevant context
- **Detection**: Empty search results, errors during storage/retrieval
- **Mitigation**:
  - MVP 1: Automatic reprocessing of PDF on startup
  - MVP 2: Persistent storage with backup/restore procedures
  - Health checks that detect storage issues
  - Automatic repair/reinitialization procedures

#### 3. PDF Processing Failures
- **Impact**: No knowledge base available
- **Detection**: Errors during startup processing
- **Mitigation**:
  - Validate PDF accessibility at startup
  - Provide clear error messages
  - Allow manual retry via API/admin endpoint
  - Fallback to last known good state (MVP 2)

#### 4. High Latency/Slow Responses
- **Impact**: Poor user experience, timeouts
- **Detection**: Response time monitoring, timeout errors
- **Mitigation**:
  - Request timeout configuration
  - Asynchronous processing where possible
  - Load shedding under high load
  - Performance optimization (caching, batching)

#### 5. Resource Exhaustion (Memory/CPU)
- **Impact**: Service degradation or crash
- **Detection**: Monitoring alerts, health check failures
- **Mitigation**:
  - Resource limits and quotas
  - Horizontal pod autoscaling (K8s)
  - Graceful degradation (reduce TOP_K, increase similarity threshold)
  - Automatic restart policies

### Health Checks & Self-Healing
- **Liveness Probe**: `/health` endpoint - determines if container should be restarted
- **Readiness Probe**: Extended health check - determines if service can accept traffic
- **Startup Probe**: Extended check during initialization - prevents premature traffic
- **Metrics Collection**: Response times, error rates, resource usage
- **Automated Remediation**: Restart on failure, scale on load (orchestrator-dependent)

## 🔒 Security Architecture

### Authentication & Authorization
- **Current State**: No authentication (intended for trusted environments/internal use)
- **Future Considerations**:
  - API key authentication for external access
  - Role-based access control (if multi-tenant)
  - Integration with OAuth/OIDC providers
  - Rate limiting per client/IP

### Data Protection
#### Data in Transit
- **Internal Communication**: 
  - Docker network traffic (MVP 2) - isolated bridge network
  - Localhost communication (MVP 1) - loopback only
- **External Communication**:
  - HTTPS enforced for NVIDIA NIM API calls
  - Certificate validation enabled
  - TLS 1.2+ preferred

#### Data at Rest
- **PDF Document**: 
  - Stored in repository (consider .gitignore for sensitive docs)
  - Optionally encrypted at rest for sensitive deployments
- **Vector Store**:
  - MVP 1: In-memory only (ephemeral)
  - MVP 2: Persistent storage - consider volume encryption
    - Docker volume encryption
    - Filesystem-level encryption (LUKS, etc.)
    - Cloud provider encryption (if applicable)

### Input Validation & Sanitization
- **Input Validation**:
  - Maximum question length (configurable, default 1000 chars)
  - Required field presence checking
  - Basic JSON structure validation
- **Input Sanitization**:
  - HTML/script tag stripping to prevent XSS (if web UI added)
  - SQL injection prevention (not applicable - no SQL DB)
  - Command injection prevention (no shell execution of user input)
  - Path traversal prevention (strict file access to known paths)

### API Security
- **Rate Limiting**: 
  - Per-IP basis to prevent abuse
  - Configurable limits (requests/minute)
  - Graduated responses (warning → delay → rejection)
- **CORS**: 
  - Configurable origins (restrictive by default)
  - Pre-flight request handling
- **Security Headers** (if serving web content):
  - X-Content-Type-Options: nosniff
  - X-Frame-Options: DENY
  - X-XSS-Protection: 1; mode=block
  - Content-Security-Policy: restrictive default

### Dependency Security
- **Dependency Scanning**: Regular `npm audit` and updates
- **Lockfile**: package-lock.json ensures reproducible builds
- **Private Registry**: Option to use internal npm registry for vetted packages
- **Minimal Dependencies**: Only essential packages to reduce attack surface

### Container Security (MVP 2)
- **Base Images**: Official Node.js and Qdrant images
- **Non-Root Users**: Containers run as non-root user
- **Read-Only Filesystem**: Where possible (except for volumes)
- **Drop Privileges**: Remove unnecessary Linux capabilities
- **Resource Limits**: Memory and CPU constraints
- **Secrets Management**: Environment variables or Docker secrets
- **Image Scanning**: Regular vulnerability scanning of images

## 🔌 Integration Points

### External Services
#### 1. NVIDIA NIM Embeddings API
- **Endpoint**: `https://integrate.api.nvidia.com/v1/embeddings`
- **Authentication**: Bearer token (API key)
- **Request Format**:
  ```json
  {
    "input": ["text1", "text2", ...],
    "model": "nvidia/nim-embed"
  }
  ```
- **Response Format**:
  ```json
  {
    "data": [
      {"object": "embedding", "embedding": [...], "index": 0},
      ...
    ],
    "model": "nvidia/nim-embed",
    "usage": {"prompt_tokens": X, "total_tokens": Y}
  }
  ```
- **Failure Handling**: Retry with exponential backoff, circuit breaker

#### 2. NVIDIA NIM LLM API
- **Endpoint**: `https://integrate.api.nvidia.com/v1/chat/completions`
- **Authentication**: Bearer token (API key)
- **Request Format**:
  ```json
  {
    "model": "nvidia/nemotron-mini-4b-instruct",
    "messages": [{"role": "user", "content": "prompt"}],
    "max_tokens": 512,
    "temperature": 0.7
  }
  ```
- **Response Format**:
  ```json
  {
    "id": "chatcmpl-...",
    "object": "chat.completion",
    "created": timestamp,
    "model": "nvidia/nemotron-mini-4b-instruct",
    "choices": [
      {
        "index": 0,
        "message": {"role": "assistant", "content": "generated text"},
        "finish_reason": "stop"
      }
    ],
    "usage": {
      "prompt_tokens": X,
      "completion_tokens": Y,
      "total_tokens": Z
    }
  }
  ```
- **Failure Handling**: Retry with exponential backoff, fallback to simpler responses

### Internal Interfaces
#### Vector Store Interface
```typescript
interface VectorStore {
  initialize(): Promise<void>;
  addVectors(vectors: Vector[]): Promise<void>;
  searchSimilar(queryVector: number[], k: number): Promise<SearchResult[]>;
  deleteCollection(): Promise<void>;
  getCount(): Promise<number>;
  getInfo(): Promise<VectorStoreInfo>;
}
```

#### PDF Processor Interface
```typescript
interface PDFProcessor {
  processPDF(filePath: string): Promise<ProcessedDocument[]>;
  extractText(filePath: string): Promise<string>;
  cleanText(text: string): Promise<string>;
  chunkText(text: string, options?: ChunkingOptions): Promise<TextChunk[]>;
}
```

#### RAG Pipeline Interface
```typescript
interface RAGPipeline {
  initialize(): Promise<void>;
  processQuery(query: string): Promise<RAGResponse>;
  healthCheck(): Promise<HealthStatus>;
}
```

## 🗃️ Data Model

### PDF Document Chunk
Stored in vector store with metadata:
```typescript
interface DocumentChunk {
  id: string;                    // Unique identifier (UUID or hash)
  content: string;              // Text content of chunk
  embedding: number[];          // Vector embedding
  metadata: {
    source: string;             // Filename (iso_it.pdf)
    page_number: number;        // Page where text was extracted
    chunk_index: number;        // Sequence number within document
    char_start: number;         // Character offset in original text
    char_end: number;           // Character offset in original text
    section_title?: string;     // If heading detection implemented
    created_at: Date;           // Processing timestamp
  };
}
```

### Search Result
Returned from vector store similarity search:
```typescript
interface SearchResult {
  id: string;
  content: string;
  score: number;                // Similarity score (0-1, higher=more similar)
  metadata: DocumentChunk['metadata'];
}
```

### RAG Response
Returned by `/query` endpoint:
```typescript
interface RAGResponse {
  answer: string;               // Generated answer from LLM
  sources: Array<{
    content: string;           // Relevant text chunk
    page_number: number;       // Source page
    score: number;             // Relevance score
  }>;
  usage: {                     // Token usage from LLM call
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
  processing_time_ms: number;  // Total request processing time
  model_used: string;          // LLM model identifier
}
```

### Health Status
Returned by `/health` and `/status` endpoints:
```typescript
interface HealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: string;           // ISO timestamp
  version: string;             // Application version
  uptime_seconds: number;
  services: {
    [serviceName: string]: 'healthy' | 'degraded' | 'unhealthy' | 'unknown';
  };
  metrics?: {                  // Detailed metrics (/status endpoint only)
    vector_store: {
      document_count: number;
      index_size_bytes: number;
    };
    performance: {
      avg_response_time_ms: number;
      requests_per_minute: number;
      error_rate_percent: number;
    };
    resource_usage: {
      memory_mb: number;
      cpu_percent: number;
    };
  };
}
```

## 🔌 API Contracts

### Query Endpoint
**POST /query**
- **Content-Type**: application/json
- **Request Body**:
  ```json
  {
    "question": "string (required, 1-1000 characters)",
    "options": {                 // Optional parameters
      "top_k": "number (optional, default: 5)",
      "similarity_threshold": "number (optional, default: 0.7)",
      "include_sources": "boolean (optional, default: true)"
    }
  }
  ```
- **Success Response**:
  - **Status**: 200 OK
  - **Body**: `RAGResponse` (see Data Model section)
- **Error Responses**:
  - **400 Bad Request**: Invalid request (missing question, too long, etc.)
  - **429 Too Many Requests**: Rate limiting
  - **500 Internal Server Error**: Internal processing failure
  - **503 Service Unavailable**: External service (NIM) unavailable
  - **504 Gateway Timeout**: Request processing timeout

### Health Endpoint
**GET /health**
- **Response**:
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
- **Status Codes**:
  - **200 OK**: Service healthy
  - **503 Service Unavailable**: Service unhealthy

### Status Endpoint (MVP 2 Planned)
**GET /status**
- **Response**: Extended `HealthStatus` with metrics
- **Requires**: Monitoring instrumentation implementation

## 🔮 Future Evolution

### Planned Enhancements (MVP 2+)
1. **Multi-turn Conversation** (LangGraph)
   - Conversation state management
   - Contextual follow-up questions
   - Chat history persistence

2. **Enhanced Retrieval**
   - Hybrid search (vector + keyword)
   - Re-ranking models
   - Query expansion techniques
   - Metadata filtering

3. **Observability & Monitoring**
   - Prometheus metrics endpoint
   - Distributed tracing (OpenTelemetry)
   - Structured logging (JSON format)
   - Custom dashboards (Grafana)

4. **Security Enhancements**
   - Authentication (API keys, OAuth)
   - Rate limiting & quotas
   - Request/response encryption options
   - Audit logging

5. **Performance Optimizations**
   - Response caching (Redis/Memory)
   - Batch processing optimizations
   - Async pipeline execution
   - Model quantization/optimization

6. **Deployment & Operations**
   - Kubernetes Helm charts
   - Automated backup/restore
   - Blue/green deployment strategies
   - Chaos engineering testing

7. **Document Processing Enhancements**
   - Table extraction and preservation
   - Image/OEM processing (with vision models)
   - Multi-document support
   - Automatic document versioning

### Technical Debt & Maintenance
- **TypeScript Migration**: Planned for MVP 2
- **Testing Strategy**: Unit, integration, and end-to-end tests
- **CI/CD Pipeline**: Automated testing and deployment
- **Configuration Management**: Externalized config (Consul, etcd, or cloud provider)
- **Feature Flags**: For gradual rollout of new features

---

**Document Version**: 1.0.0  
**Last Updated**: July 7, 2026  
**Architecture Review**: Initial MVP 1 Design  
**Next Review**: Upon MVP 2 Planning  

*This document is part of the RAG FAQ Bot documentation suite. See also:*
- *README.md - Project overview and quick start*
- *RUNBOOK.md - Operational procedures and troubleshooting*
- *DESIGN.md - Detailed technical specifications and implementation details*
- *PLAN.md - Implementation roadmap and tracking*