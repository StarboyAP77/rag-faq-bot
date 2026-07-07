# RAG FAQ Bot - Implementation Plan

Phase-wise implementation tracking for the RAG FAQ Bot system.

## 📋 Table of Contents
- [Overview](#overview)
- [MVP 1: Single-Turn Q&A (Current)](#mvp-1-single-turn-qa-current)
- [MVP 2: Multi-Turn Conversation & Production](#mvp-2-multi-turn-conversation--production)
- [Dependencies & Prerequisites](#dependencies--prerequisites)
- [Acceptance Criteria](#acceptance-criteria)
- [Definition of Done](#definition-of-done)
- [Tracking & Updates](#tracking--updates)

## 🔍 Overview

This plan outlines the implementation phases for the RAG FAQ Bot system, breaking down the work into manageable increments with clear acceptance criteria. The plan follows the agreed-upon scope:

- **MVP 1**: Single-turn question answering with in-memory vector store (JavaScript)
- **MVP 2**: Multi-turn conversation with Qdrant vector database and TypeScript migration

Each phase includes specific tasks, dependencies, and acceptance criteria to ensure measurable progress.

## 🎯 MVP 1: Single-Turn Q&A (Current)

**Objective**: Implement a basic RAG system that can answer single questions based on the ISO IT PDF document using an in-memory vector store.

### Phase 1.1: Project Foundation
- [x] Initialize Node.js project (`npm init -y`)
- [x] Set up ESLint for code quality (`npm init @eslint/config`)
- [x] Configure Prettier for code formatting
- [x] Create basic directory structure (`src/`, `tests/`, `docs/`)
- [x] Add `.gitignore` file
- [x] Initialize git repository

### Phase 1.2: Core Dependencies
- [x] Install Fastify (`npm install fastify`)
- [x] Install LangChain core (`npm install langchain`)
- [x] Install LangChain community (`npm install @langchain/community`)
- [x] Install pdfjs-dist for PDF processing (`npm install pdfjs-dist`)
- [x] Install dotenv for environment variables (`npm install dotenv`)
- [x] Install Pino logger (comes with Fastify)

### Phase 1.3: Configuration & Setup
- [x] Create `src/config.js` for environment variable management
- [x] Implement configuration validation and type safety
- [x] Create `.env.example` template
- [x] Set up basic error handling middleware
- [x] Configure request/response logging

### Phase 1.4: PDF Processing Pipeline
- [ ] Implement `src/pdfProcessor.js` with:
  - Text extraction using pdfjs-dist
  - Text cleaning and normalization
  - Recursive character text splitting
  - Metadata preservation (page numbers, character positions)
- [ ] Create PDF processing utilities
- [ ] Add error handling for corrupted/inaccessible PDFs

### Phase 1.5: Vector Store (In-Memory)
- [ ] Implement `src/vectorStore.js` using LangChain's MemoryVectorStore
- [ ] Add vector initialization, insertion, and similarity search
- [ ] Implement cosine similarity for vector comparison
- [ ] Add collection clearing for reprocessing
- [ ] Include vector store info and count methods

### Phase 1.6: NVIDIA NIM Integration
- [ ] Create embedding client for NVIDIA NIM API
- [ ] Create LLM client for NVIDIA NIM API
- [ ] Implement retry logic with exponential backoff
- [ ] Add request timeout handling
- [ ] Include proper authentication header management

### Phase 1.7: RAG Pipeline Orchestration
- [ ] Implement `src/ragPipeline.js] to coordinate:
  - Query embedding generation
  - [ ] Implement `src/ragPipeline.js` to coordinate:
  - Query embedding generation
  - Context retrieval from vector store
  - Prompt construction with context
  - Answer generation via LLM
  - Response formatting with sources and usage
- [ ] Add fallback responses for no-context scenarios
- [ ] Implement basic health checking for pipeline components

### Phase 1.8: HTTP API Layer
- [ ] Implement `src/server.js` with Fastify:
  - POST `/query` endpoint for question answering
  - GET `/health` endpoint for health checks
  - Request validation and sanitization
  - Response formatting and error handling
  - Timeout handling for route handlers
  - Graceful shutdown handling

### Phase 1.9: Initial Processing & Testing
- [ ] Implement automatic PDF processing on startup
- [ ] Add manual PDF reprocessing capability (`npm run process-pdf`)
- [ ] Create basic test questions for validation
- [ ] Implement development startup script (`npm run dev`)
- [ ] Add production startup script (`npm start`)

### Phase 1.10: Documentation (Completed)
- [x] Create README.md (project overview)
- [x] Create RUNBOOK.md (operational procedures)
- [x] Create ARCHITECTURE.md (high-level design)
- [x] Create DESIGN.md (detailed technical design)
- [x] Create this PLAN.md file

## 🚀 MVP 2: Multi-Turn Conversation & Production

**Objective**: Enhance the system with multi-turn conversation capabilities, persistent vector storage (Qdrant), and TypeScript migration for improved maintainability.

### Phase 2.1: TypeScript Migration
- [ ] Initialize TypeScript (`npm init -y` + `npx tsc --init`)
- [ ] Rename `.js` files to `.ts` and update imports
- [ ] Install TypeScript dependencies:
  - `npm install --save-dev typescript @types/node @types/express`
- [ ] Update package.json scripts for TypeScript compilation
- [ ] Add `tsconfig.json` with appropriate settings
- [ ] Implement type definitions for all components
- [ ] Migrate JSDoc comments to TypeScript types where appropriate
- [ ] Ensure all existing functionality works after migration

### Phase 2.2: Qdrant Integration
- [ ] Install Qdrant client (`npm install qdrant-client`)
- [ ] Install Docker and Docker Compose (if not present)
- [ ] Create `docker-compose.yml` for Qdrant service
- [ ] Refactor `src/vectorStore.ts` to use Qdrant backend:
  - Implement Qdrant vector store initialization
  - Add collection creation and management
  - Implement vector insertion with proper payload structure
  - Add similarity search with Qdrant's API
  - Implement collection clearing/recreation
  - Add persistence and backup/restore considerations
- [ ] Add environment variables for Qdrant configuration
- [ ] Implement health checking for Qdrant connection

### Phase 2.3: Multi-Turn Conversation (LangGraph)
- [ ] Install LangGraph (`npm install @langchain/langgraph`)
- [ ] Design conversation state schema:
  - Conversation ID
  - Message history (user/assistant turns)
  - Context window management
  - Session timeout handling
- [ ] Implement conversation state management:
  - In-memory storage for MVP 2 (consider Redis for future)
  - Conversation creation, retrieval, update, deletion
  - History truncation based on token limits
- [ ] Enhance RAG pipeline to:
  - Accept conversation ID in requests
  - Retrieve and incorporate chat history
  - Build context-aware prompts with history
  - Store new exchanges in conversation history
- [ ] Add new API endpoints:
  - POST `/conversation` - Create new conversation
  - GET `/conversation/:id` - Get conversation history
  - POST `/conversation/:id/query` - Ask question in context
  - DELETE `/conversation/:id` - End conversation

### Phase 2.4: Enhanced Retrieval & Ranking
- [ ] Implement hybrid search (vector + keyword):
  - Add BM25 or TF-IDF keyword matching
  - Combine vector and keyword scores
- [ ] Add re-ranking with cross-encoders (experimental)
- [ ] Implement query expansion techniques
- [ ] Add metadata-based filtering and boosting
- [ ] Implement semantic caching for frequent queries

### Phase 2.5: Observability & Monitoring
- [ ] Add Prometheus metrics endpoint (`/metrics`)
- [ ] Implement request latency histograms
- [ ] Add business metrics (queries/minute, cache hit ratio)
- [ ] Include resource usage metrics (memory, CPU)
- [ ] Add external service latency tracking (NVIDIA NIM)
- [ ] Implement structured JSON logging with trace IDs
- [ ] Add health check endpoint with detailed status (`/status`)

### Phase 2.6: Security Enhancements
- [ ] Implement optional API key authentication:
  - Add `REQUIRE_API_KEY` environment variable
  - Create authentication middleware
  - Support `X-API-Key` and `Authorization: Bearer` headers
- [ ] Add rate limiting:
  - Install and configure `fastify-rate-limit`
  - Set configurable limits (requests/minute)
  - Implement graduated responses (warning → delay → rejection)
- [ ] Enhance CORS configuration:
  - Restrict origins by default
  - Allow configuration via environment variable
  - Implement proper pre-flight handling
- [ ] Add security headers (if serving web content):
  - X-Content-Type-Options, X-Frame-Options, etc.

### Phase 2.7: Performance Optimizations
- [ ] Implement response caching:
  - Add in-memory cache (LRU) for frequent queries
  - Consider Redis for distributed caching (future)
  - Implement cache invalidation strategies
- [ ] Add request/response compression:
  - Implement gzip/decompression middleware
  - Set appropriate compression thresholds
- [ ] Optimize connection pooling:
  - Reuse HTTP connections to NVIDIA NIM APIs
  - Implement keep-alive for external API calls
- [ ] Add batch processing capabilities:
  - Batch embedding generation when beneficial
  - Process multiple queries in parallel when safe

### Phase 2.8: Production Readiness
- [ ] Add comprehensive error handling:
  - Distinguish between different error types
  - Implement circuit breaker for external services
  - Add graceful degradation strategies
- [ ] Enhance logging and monitoring:
  - Add correlation IDs for request tracing
  - Implement log sampling for high-volume scenarios
  - Add alerting thresholds for key metrics
- [ ] Implement backup and restore procedures:
  - Document Qdrant backup process
  - Add automated backup suggestions (cron jobs)
  - Test restore procedures
- [ ] Add container optimization:
  - Create multi-stage Docker build
  - Implement non-root user execution
  - Add resource limits and requests
  - Implement proper signal handling

### Phase 2.9: Testing & Quality Assurance
- [ ] Implement unit testing framework:
  - Install Jest or Vitest
  - Create test structure matching src/
  - Write unit tests for all components
- [ ] Add integration testing:
  - Test API endpoints with Supertest
  - Test component interactions
  - Test error scenarios and edge cases
- [ ] Add end-to-end testing scenarios:
  - Happy path validation
  - Error condition handling
  - Performance under load
- [ ] Implement CI/CD pipeline:
  - Add GitHub Actions or similar
  - Automated testing on pull requests
  - Code coverage reporting
  - Security scanning integration
- [ ] Add code quality tools:
  - Configure ESLint with TypeScript rules
  - Set up Prettier for consistent formatting
  - Add TypeScript compiler checking in CI

### Phase 2.10: Documentation Updates
- [ ] Update README.md with MVP 2 features
- [ ] Update RUNBOOK.md with Docker procedures
- [ ] Update ARCHITECTURE.md with MVP 2 components
- [ ] Update DESIGN.md with TypeScript and LangGraph details
- [ ] Create API reference documentation
- [ ] Create troubleshooting guide for production issues

## 🔗 Dependencies & Prerequisites

### MVP 1 Dependencies
| Package | Purpose | Version |
|---------|---------|---------|
| `fastify` | High-performance web framework | ^4.0.0 |
| `langchain` | Core RAG framework | ^0.1.0 |
| `@langchain/community` | Community integrations (vector stores) | ^0.0.50 |
| `pdfjs-dist` | PDF text processing | ^3.4.0 |
| `dotenv` | Environment variable loading | ^16.0.0 |
| `pino` | Structured logging (bundled with Fastify) | ^8.0.0 |

### MVP 2 Additional Dependencies
| Package | Purpose | Version |
|---------|---------|---------|
| `typescript` | Type-safe JavaScript | ^5.0.0 |
| `@types/node` | Node.js type definitions | ^18.0.0 |
| `qdrant-client` | Qdrant vector database client | ^1.0.0 |
| `@langchain/langgraph` | Multi-turn conversation framework | ^0.0.10 |
| `fastify-rate-limit` | Rate limiting middleware | ^2.0.0 |
| `supertest` | HTTP assertion testing | ^6.0.0 |
| `jest` or `vitest` | Testing framework | ^29.0.0 |

### Development Tools
| Tool | Purpose |
|------|---------|
| `docker` | Containerization for Qdrant (MVP 2) |
| `docker-compose` | Multi-container orchestration |
| `git` | Version control |
| `npm` | Package management |
| `node` | JavaScript runtime (v18+) |

## ✅ Acceptance Criteria

### MVP 1 Acceptance Criteria
1. **Core Functionality**:
   - [ ] System starts successfully with `npm start`
   - [ ] PDF is automatically processed on first startup
   - [ ] Manual PDF reprocessing works via `npm run process-pdf`
   - [ ] Single questions can be asked via POST `/query`
   - [ ] Answers are relevant to the ISO IT PDF content
   - [ ] Sources are returned with page numbers and relevance scores
   - [ ] Health endpoint returns proper status

2. **RAG Pipeline**:
   - [ ] Query embeddings are generated via NVIDIA NIM
   - [ ] Vector similarity search returns relevant chunks
   - [ ] Context is properly constructed from retrieved chunks
   - [ ] LLM generates answers based on provided context
   - [ ] Responses include token usage and processing time

3. **Error Handling**:
   - [ ] Missing API key returns clear error message
   - [ ] Invalid requests return 400 with validation details
   - [ ] External service failures return 503
   - [ ] Internal errors return 500 with generic message in prod
   - [ ] Request timeouts return 504

4. **Performance & Reliability**:
   - [ ] Health checks respond within 100ms
   - [ ] Query processing completes within 5 seconds for typical questions
   - [ ] Memory usage stable under repeated queries
   - [ ] Graceful handling of malformed PDFs

### MVP 2 Acceptance Criteria
1. **Multi-Turn Conversation**:
   - [ ] New conversations can be created via API
   - [ ] Chat history is maintained and accessible
   - [ ] Follow-up questions consider conversation context
   - [ ] Conversations can be retrieved and continued
   - [ ] Old conversations can be cleaned up (timeout-based)

2. **Production Features**:
   - [ ] System runs successfully via `docker-compose up -d`
   - [ ] Qdrant persists data between container restarts
   - [ ] TypeScript compilation succeeds without errors
   - [ ] All MVP 1 functionality preserved in MVP 2
   - [ ] Rate limiting protects against abuse
   - [ ] Optional API key authentication works when enabled

3. **Observability**:
   - [ ] Health endpoint shows detailed component status
   - [ ] Metrics endpoint provides performance data
   - [ ] Logging includes trace IDs for request tracking
   - [ ] Error logs contain sufficient diagnostic information

4. **Quality & Maintainability**:
   - [ ] TypeScript compiles with strict mode
   - [ ] Code follows consistent style (ESLint/Prettier)
   - [ ] Unit test coverage ≥ 80%
   - [ ] Integration tests cover core user flows
   - [ ] Documentation matches implementation

## 📏 Definition of Done

A phase is considered "Done" when:
1. All tasks in the phase are completed
2. All acceptance criteria are met
3. Code has been reviewed and meets quality standards
4. Documentation is updated to reflect changes
5. Tests pass (unit, integration, and where applicable, end-to-end)
6. The system can be built and run successfully in the target environment
7. Any created artifacts (Docker images, build outputs) are functional

## 📊 Tracking & Updates

### How to Update This Plan
1. When starting a task, change `- [ ]` to `- [~]` (in progress)
2. When completing a task, change `- [~]` to `- [x]` (done)
3. If a task is blocked, add a comment explaining the blockage
4. If scope changes, update the plan with explanations
5. Review and update the plan at the end of each work session

### Current Status Overview
```
MVP 1: Single-Turn Q&A (JavaScript)
- [x] Project Foundation
- [x] Core Dependencies
- [x] Configuration & Setup
- [ ] PDF Processing Pipeline
- [ ] Vector Store (In-Memory)
- [ ] NVIDIA NIM Integration
- [ ] RAG Pipeline Orchestration
- [ ] HTTP API Layer
- [ ] Initial Processing & Testing
- [x] Documentation (README, RUNBOOK, ARCHITECTURE, DESIGN, PLAN)

MVP 2: Multi-Turn Conversation & Production
- [ ] TypeScript Migration
- [ ] Qdrant Integration
- [ ] Multi-Turn Conversation (LangGraph)
- [ ] Enhanced Retrieval & Ranking
- [ ] Observability & Monitoring
- [ ] Security Enhancements
- [ ] Performance Optimizations
- [ ] Production Readiness
- [ ] Testing & Quality Assurance
- [ ] Documentation Updates
```

### Progress Milestones
- **Milestone 1**: Project initialized and dependencies installed
- **Milestone 2**: PDF processing and vector store working
- **Milestone 3**: NVIDIA NIM integration and RAG pipeline functional
- **Milestone 4**: Complete MVP 1 with API endpoints
- **Milestone 5**: MVP 2 foundation (TypeScript + Qdrant)
- **Milestone 6**: Multi-turn conversation implemented
- **Milestone 7**: Production-ready system with monitoring and security

---

**Last Updated**: July 7, 2026
**Current Phase**: MVP 1 Configuration & Setup (Complete)
**Next Step**: Begin PDF Processing Pipeline

*Update this file as work progresses to reflect the current state of implementation.*
