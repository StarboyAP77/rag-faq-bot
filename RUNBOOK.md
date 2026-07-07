# RAG FAQ Bot - Runbook

Operational guide for deploying, maintaining, and troubleshooting the RAG FAQ Bot system.

## 📋 Table of Contents
- [Overview](#overview)
- [Getting Started](#getting-started)
- [Environment Configuration](#environment-configuration)
- [PDF Ingestion Process](#pdf-ingestion-process)
- [Service Operations](#service-operations)
- [Health Checks & Monitoring](#health-checks--monitoring)
- [Troubleshooting](#troubleshooting)
- [Performance Tuning](#performance-tuning)
- [Backup & Recovery](#backup--recovery)
- [Security Considerations](#security-considerations)
- [Version Upgrade Path](#version-upgrade-path)
- [Appendix](#appendix)

## 🔍 Overview

This runbook provides operational procedures for the RAG FAQ Bot system, covering deployment, configuration, maintenance, and troubleshooting procedures for both MVP 1 (development) and MVP 2 (production) deployments.

## 🚀 Getting Started

### Initial Setup

1. **Clone Repository**
   ```bash
   git clone <repository-url>
   cd rag-faq-bot
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   - Copy `.env.example` to `.env` (create if doesn't exist)
   - Fill in required environment variables (see [Environment Configuration](#environment-configuration))
   - Place `iso_it.pdf` in the project root directory

4. **First-Time PDF Processing**
   ```bash
   npm run process-pdf
   ```
   This extracts and processes the PDF into the vector store.

### Development Mode (MVP 1)
```bash
npm run dev
# or
npm start
```

### Production Mode (MVP 2 - with Docker)
```bash
docker-compose up -d
```

## ⚙️ Environment Configuration

Create a `.env` file in the project root with these variables:

| Variable | Required | Description | Default/MVP 1 | MVP 2 |
|----------|----------|-------------|---------------|-------|
| `PORT` | No | Server port | `3000` | `3000` |
| `NODE_ENV` | No | Node environment | `development` | `production` |
| `NVIDIA_NIM_API_KEY` | **Yes** | NVIDIA NIM API key | *(required)* | *(required)* |
| `EMBEDDING_MODEL_URL` | No | Embedding endpoint | `https://integrate.api.nvidia.com/v1/embeddings` | Same |
| `LLM_MODEL_URL` | No | LLM endpoint | `https://integrate.api.nvidia.com/v1/chat/completions` | Same |
| `CHUNK_SIZE` | No | Text chunk size | `1000` | `1000` |
| `CHUNK_OVERLAP` | No | Chunk overlap | `200` | `200` |
| `TOP_K` | No | Retrieval count | `5` | `5` |
| `SIMILARITY_THRESHOLD` | No | Similarity threshold | `0.7` | `0.7` |
| `QDRANT_HOST` | No | Qdrant host (MVP 2) | `localhost` | `localhost` |
| `QDRANT_PORT` | No | Qdrant port (MVP 2) | `6333` | `6333` |
| `QDRANT_API_KEY` | No | Qdrant API key (if auth enabled) | *(optional)* | *(optional)* |
| `COLLECTION_NAME` | No | Vector collection name | `faq_documents` | `faq_documents` |

### NVIDIA NIM API Key Setup
1. Visit [build.nvidia.com](https://build.nvidia.com/)
2. Sign up for a free account
3. Navigate to API Keys section
4. Generate a new API key
5. Copy the key to your `.env` file as `NVIDIA_NIM_API_KEY`

## 📄 PDF Ingestion Process

The system processes the `iso_it.pdf` document on startup or via manual trigger:

### Automatic Processing (on startup)
- When the server starts, it checks if vector store data exists
- If not found or if `FORCE_REPROCESS=true` is set, it processes the PDF
- Processing includes: text extraction, cleaning, chunking, and embedding generation

### Manual Processing
```bash
# Process PDF and rebuild vector store
npm run process-pdf

# Force reprocessing (ignore cache)
FORCE_REPROCESS=true npm run process-pdf
```

### Processing Steps
1. **Text Extraction**: Uses `pdfjs-dist` to extract text from `iso_it.pdf`
2. **Text Cleaning**: Removes extra whitespace, normalizes unicode
3. **Text Chunking**: Splits text into chunks using `RecursiveCharacterTextSplitter`
   - Configurable chunk size (`CHUNK_SIZE`, default 1000)
   - Configurable overlap (`CHUNK_OVERLAP`, default 200)
4. **Embedding Generation**: Generates embeddings via NVIDIA NIM API
5. **Vector Storage**: Stores chunks with embeddings in vector store
   - MVP 1: In-memory store (reset on restart)
   - MVP 2: Persistent Qdrant collection

### Monitoring Processing
Check logs for processing progress:
```
[INFO] Starting PDF processing...
[INFO] Extracted 45 pages from iso_it.pdf
[INFO] Created 127 text chunks
[INFO] Generating embeddings for 127 chunks...
[INFO] Successfully stored 127 vectors in vector store
[INFO] PDF processing completed successfully
```

## 🔧 Service Operations

### Starting the Service

#### Development (MVP 1)
```bash
npm start
# or with nodemon for development
npm run dev
```

#### Production (MVP 2 with Docker)
```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down

# Stop and remove volumes (fresh start)
docker-compose down -v
```

### Service Management Commands

| Command | Description |
|---------|-------------|
| `npm start` | Start server in production mode |
| `npm run dev` | Start server with nodemon (dev) |
| `npm run process-pdf` | Process PDF and update vector store |
| `npm test` | Run test suite (when implemented) |
| `npm run lint` | Run ESLint (when implemented) |
| `docker-compose up -d` | Start MVP 2 services (MongoDB, Qdrant, API) |
| `docker-compose down` | Stop all services |

### Checking Service Status

#### HTTP Health Check
```bash
curl http://localhost:3000/health
```
Expected response:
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

#### Detailed Status Endpoint (MVP 2)
```bash
curl http://localhost:3000/status
```
Returns detailed system metrics including vector store stats, memory usage, etc.

## ❤️ Health Checks & Monitoring

### Built-in Health Endpoints

#### Basic Health Check
- **Endpoint**: `GET /health`
- **Response**: Simple JSON status
- **Frequency**: Can be polled every 30s by monitoring systems

#### Detailed System Status
- **Endpoint**: `GET /status` (MVP 2 planned)
- **Response**: Detailed metrics including:
  - Vector store document count
  - Average query response time
  - Memory/CPU usage
  - Error rates
  - Last PDF processing timestamp

### Logging

The service outputs structured logs to stdout/stderr:

```
[INFO] 2024-01-15T10:30:00.000Z Server started on port 3000
[INFO] 2024-01-15T10:30:05.000Z Processing PDF: iso_it.pdf
[INFO] 2024-01-15T10:30:10.000Z PDF processing complete: 127 chunks processed
[INFO] 2024-01-15T10:30:15.000Z Received query: "What is ISO 27001?"
[INFO] 2024-01-15T10:30:16.000Z Query processed in 1.2s
[ERROR] 2024-01-15T10:30:20.000Z Failed to connect to NVIDIA NIM: API key invalid
```

### External Monitoring Integration

For production deployments, consider:
- **Prometheus**: Export metrics via `/metrics` endpoint (planned for MVP 2)
- **ELK Stack**: Forward logs to Elasticsearch for analysis
- **Health Checks**: Configure Kubernetes liveness/readiness probes to hit `/health`

## 🔧 Troubleshooting

### Common Issues and Solutions

#### 1. PDF Processing Failures
**Symptoms**: 
- Errors in logs during startup about PDF processing
- Service starts but returns "no context available" for queries

**Solutions**:
- Verify `iso_it.pdf` exists in project root
- Check file permissions (should be readable by Node process)
- Try manual processing: `FORCE_REPROCESS=true npm run process-pdf`
- Check if PDF is corrupted or password-protected
- Ensure sufficient memory for large PDFs

#### 2. NVIDIA NIM API Connection Issues
**Symptoms**:
- Errors like "Failed to connect to NVIDIA NIM" or "API key invalid"
- Embedding or LLM generation failures

**Solutions**:
- Verify `NVIDIA_NIM_API_KEY` is correct in `.env`
- Check network connectivity to `integrate.api.nvidia.com`
- Validate API key has not expired or been revoked
- Check NVIDIA NIM service status at [status.nvidia.com](https://www.nvidia.com/en-us/about-nvidia/investor-relations/)
- Try regenerating API key in NVIDIA dashboard

#### 3. Vector Store Issues
**Symptoms**:
- Empty search results
- High latency in queries
- Service fails to start with vector store errors

**Solutions**:
- **MVP 1 (In-memory)**: Restart service to clear corrupted state
- **MVP 2 (Qdrant)**:
  ```bash
  # Check Qdrant status
  curl http://localhost:6333/collections
  
  # Restart Qdrant container
  docker-compose restart qdrant
  
  # Reset collection (data loss!)
  docker-compose exec qdrant curl -X DELETE http://localhost:6333/collections/faq_documents
  ```
- Check vector store logs for detailed errors
- Verify sufficient disk space for persistent storage

#### 4. Performance Issues
**Symptoms**:
- Slow query responses (>5 seconds)
- High CPU/memory usage
- Request timeouts

**Solutions**:
- Check `TOP_K` and `SIMILARITY_THRESHOLD` settings
- Monitor NVIDIA NIM API response times (may be external bottleneck)
- Consider reducing chunk size for faster processing
- For MVP 2: Monitor Qdrant resource usage and scale if needed
- Enable response caching (planned for MVP 2)

#### 5. Docker-specific Issues (MVP 2)
**Symptoms**:
- Containers fail to start
- Network connectivity issues between containers
- Volume permission problems

**Solutions**:
```bash
# Check container status
docker-compose ps

# View logs for specific service
docker-compose logs [service-name]

# Rebuild containers
docker-compose build --no-cache

# Prune unused Docker resources (caution: removes unused volumes!)
docker system prune -f

# Check volume permissions
ls -la ./qdrant_storage/
```

### Diagnostic Commands

```bash
# Check environment variables (without exposing secrets)
node -e "console.log(JSON.stringify({ 
  PORT: process.env.PORT, 
  NODE_ENV: process.env.NODE_ENV, 
  hasNvidiaKey: !!process.env.NVIDIA_NIM_API_KEY,
  embeddingUrl: process.env.EMBEDDING_MODEL_URL,
  llmUrl: process.env.LLM_MODEL_URL
}, null, 2))"

# Test NVIDIA NIM connectivity (requires curl and jq)
curl -s -X POST "$EMBEDDING_MODEL_URL" \
  -H "Authorization: Bearer $NVIDIA_NIM_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"input": ["test"], "model": "nvidia/nim-embed"}' | jq '.'

# Test vector store directly (Node REPL)
node -e "
  const { VectorStore } = require('./src/vectorStore');
  const store = new VectorStore();
  store.info().then(console.log).catch(console.error);
"
```

## ⚡ Performance Tuning

### Configuration Tuning Parameters

| Parameter | Purpose | Recommended Range | Impact |
|-----------|---------|-------------------|--------|
| `CHUNK_SIZE` | Text chunk size for PDF processing | 500-2000 | Larger = more context but fewer chunks, slower embedding |
| `CHUNK_OVERLAP` | Overlap between chunks | 50-400 | Higher = better context preservation but more duplicates |
| `TOP_K` | Number of chunks to retrieve | 3-10 | Higher = more context but slower LLM processing |
| `SIMILARITY_THRESHOLD` | Minimum similarity score | 0.5-0.9 | Higher = more relevant but possibly fewer results |
| `PORT` | Server port | Any valid port | No performance impact |

### Resource Allocation Guidelines

#### Development / MVP 1
- **Memory**: 512MB-1GB sufficient
- **CPU**: 2 cores adequate
- **Storage**: Minimal (PDF size + temporary processing)

#### Production / MVP 2
- **Memory**: 
  - API Service: 1GB
  - Qdrant: 2GB+ (depends on document volume)
  - Total: 3GB+ recommended
- **CPU**: 
  - API Service: 2 cores
  - Qdrant: 2-4 cores
  - Total: 4+ cores recommended
- **Storage**: 
  - Qdrant data directory: Plan for 2-5x PDF text size
  - SSD recommended for better query performance

### Scaling Recommendations

#### Vertical Scaling (MVP 2)
1. Increase Qdrant resources first (memory and CPU)
2. Increase API service resources if handling high concurrent requests
3. Consider separating API and vector store to different servers

#### Horizontal Scaling (Future)
- Not currently implemented but planned for future versions
- Would require shared vector store (Qdrant supports clustering)
- API layer is stateless and can be scaled behind load balancer

## 💾 Backup & Recovery

### MVP 1 (In-memory Store)
- **Backup Strategy**: Not applicable (data lost on restart)
- **Recovery**: Re-process PDF on startup
- **Recommendation**: Only use for development/testing

### MVP 2 (Qdrant Persistent Storage)
- **Persistent Volume**: `./qdrant_storage/` directory mapped to container
- **Backup Procedure**:
  ```bash
  # Stop services
  docker-compose down
  
  # Backup vector store data
  tar -czf qdrant-backup-$(date +%Y%m%d-%H%M%S).tar.gz qdrant_storage/
  
  # Restart services
  docker-compose up -d
  ```
- **Recovery Procedure**:
  ```bash
  # Stop services
  docker-compose down
  
  # Restore backup (replace newer data)
  rm -rf qdrant_storage/
  tar -xzf qdrant-backup-<timestamp>.tar.gz
  
  # Restart services
  docker-compose up -d
  ```
- **Automated Backup** (suggested cron job):
  ```bash
  # Daily backup at 2 AM
  0 2 * * * cd /path/to/rag-faq-bot && \
    docker-compose down && \
    tar -czf /backups/qdrant-$(date +\%Y\%m\%d\%H\%M\%S).tar.gz qdrant_storage/ && \
    docker-compose up -d
  ```

### Configuration Backup
- Backup `.env` file (contains secrets - store securely!)
- Backup `docker-compose.yml` if modified
- Documentation is in Git repository

## 🔒 Security Considerations

### API Key Protection
- **Never commit `.env` to version control**
- Use environment-specific `.env` files (`.env.dev`, `.env.prod`)
- Consider using secrets management tools (HashiCorp Vault, AWS Secrets Manager) for production
- Rotate NVIDIA NIM API keys periodically

### Network Security
- MVP 1: Service binds to localhost by default (safe for development)
- MVP 2: Consider using Docker networks to isolate services
- In production, place API behind reverse proxy (NGINX, Traefik) with:
  - SSL/TLS termination
  - Request rate limiting
  - IP allowlisting if appropriate
  - Request/response logging

### Input Validation
- The API validates and sanitizes user input
- Question length is limited (configurable, default 1000 characters)
- Basic HTML/script tag stripping applied to prevent injection

### Data Privacy
- The `iso_it.pdf` document is processed locally
- No document content is sent to external services except:
  - Text chunks sent to NVIDIA NIM for embedding generation
  - Context + query sent to NVIDIA NIM for LLM inference
- Consider data processing agreements if using sensitive documents

### Container Security (MVP 2)
- Run containers as non-root user
- Regularly update base images
- Scan images for vulnerabilities
- Use Docker content trust or similar image signing

## 🔄 Version Upgrade Path (MVP 1 → MVP 2)

### Pre-Upgrade Checklist
1. ✅ Backup current `.env` file
2. ✅ Verify current deployment is stable
3. ✅ Review breaking changes in release notes
4. ✅ Test upgrade in staging environment first
5. ✅ Schedule maintenance window

### Upgrade Steps

#### 1. Prepare Environment
```bash
# Backup current configuration
cp .env .env.backup

# Pull latest code
git pull origin main

# Review any new configuration requirements
cat .env.example
```

#### 2. Update Dependencies
```bash
npm install
# If using Docker MVP 2:
docker-compose pull
```

#### 3. Database Migration (if applicable)
- Currently no database migrations planned for MVP 1→2
- Vector data will be migrated via re-processing PDF

#### 4. Deploy New Version
```bash
# For direct installation (not recommended for production)
npm install
npm run build  # if TypeScript build step added

# For Docker deployment
docker-compose up -d --build
```

#### 5. Post-Verification
```bash
# Wait for services to start
sleep 10

# Check health
curl http://localhost:3000/health

# Test PDF processing (will re-process and re-embed)
FORCE_REPROCESS=true npm run process-pdf

# Test basic functionality
curl -X POST http://localhost:3000/query \
  -H "Content-Type: application/json" \
  -d '{"question": "Test question to verify system"}'
```

#### 6. Rollback Procedure
```bash
# Stop new version
docker-compose down

# Restore previous code (if using git)
git checkout <previous-tag-or-commit>
# OR restore from backup

# Restore configuration
cp .env.backup .env

# Restart previous version
docker-compose up -d
```

## 📅 Maintenance Schedule

### Daily
- [ ] Check service health (`curl /health`)
- [ ] Review error logs for anomalies
- [ ] Verify PDF processing timestamp is current

### Weekly
- [ ] Review performance metrics (response times, throughput)
- [ ] Check disk space usage (especially for MVP 2 Qdrant storage)
- [ ] Verify backup completion and integrity
- [ ] Update OS and Docker security patches

### Monthly
- [ ] Test backup restore procedure
- [ ] Review and rotate API keys if required by policy
- [ ] Check for dependency updates (`npm outdated`)
- [ ] Review error trends and frequency
- [ ] Validate disaster recovery documentation

### Quarterly
- [ ] Perform full disaster recovery drill
- [ ] Review capacity planning and resource utilization
- [ ] Update documentation based on operational learnings
- [ ] Penetration test or security review (if handling sensitive data)

## 📚 Appendix

### Useful Commands Reference

#### Development
```bash
# Start dev server with auto-restart
npm run dev

# Run tests (when implemented)
npm test

# Lint code (when implemented)
npm run lint

# Format code (when implemented)
npm run format

# Process PDF manually
npm run process-pdf

# Force PDF reprocessing
FORCE_REPROCESS=true npm run process-pdf
```

#### Docker (MVP 2)
```bash
# Start all services
docker-compose up -d

# Start with build
docker-compose up -d --build

# View logs
docker-compose logs -f

# View logs for specific service
docker-compose logs -f api
docker-compose logs -f qdrant

# Stop services
docker-compose down

# Stop and remove volumes
docker-compose down -v

# Rebuild specific service
docker-compose build api

# View running containers
docker-compose ps

# Execute shell in container
docker-compose exec api sh
docker-compose exec qdrant sh
```

#### Health Check Endpoints
```bash
# Basic health
curl -s http://localhost:3000/health | jq

# Detailed status (planned)
curl -s http://localhost:3000/status | jq

# Metrics (planned for MVP 2)
curl -s http://localhost:3000/metrics
```

#### PDF Processing Verification
```bash
# Check if vector store has data
node -e "
  const { VectorStore } = require('./src/vectorStore');
  const store = new VectorStore();
  store.count().then(count => console.log(`Vector count: ${count}`)).catch(console.error);
"

# List collection info (Qdrant MVP 2)
curl -s http://localhost:6333/collections/faq_documents | jq
```

### Environment Variable Reference

| Variable | Example | Description |
|----------|---------|-------------|
| `PORT` | `3000` | HTTP server port |
| `NODE_ENV` | `production` | Node.js environment |
| `NVIDIA_NIM_API_KEY` | `nvapi-abcdef1234567890` | NVIDIA NIM authentication |
| `EMBEDDING_MODEL_URL` | `https://integrate.api.nvidia.com/v1/embeddings` | Embedding endpoint |
| `LLM_MODEL_URL` | `https://integrate.api.nvidia.com/v1/chat/completions` | LLM endpoint |
| `CHUNK_SIZE` | `1000` | Characters per text chunk |
| `CHUNK_OVERLAP` | `200` | Overlap between chunks |
| `TOP_K` | `5` | Number of chunks to retrieve |
| `SIMILARITY_THRESHOLD` | `0.7` | Minimum similarity score |
| `QDRANT_HOST` | `localhost` | Qdrant host (MVP 2) |
| `QDRANT_PORT` | `6333` | Qdrant port (MVP 2) |
| `QDRANT_API_KEY` | `optional-key` | Qdrant auth (if enabled) |
| `COLLECTION_NAME` | `faq_documents` | Vector collection name |

### Troubleshooting Flowchart

```
Start
  |
  V
Service Not Responding?
  |
  Yes --> Check: docker-compose ps (if MVP 2) or ps aux | grep node
  |
  No --> Check Health Endpoint: curl /health
  |
  V
Health Check Fails?
  |
  Yes --> Check Logs: docker-compose logs or stdout/stderr
  |
  No --> Service Healthy
  |
  V
Check Logs for Errors
  |
  V
Error Type?
  |
  |--> PDF Processing: Verify iso_it.pdf exists, check permissions
  |
  |--> NVIDIA NIM: Verify API key, network connectivity, service status
  |
  |--> Vector Store: Check Qdrant logs, disk space, connection
  |
  |--> General: Check Node version, dependencies, port conflicts
  |
  V
Apply Specific Solution from Troubleshooting Section
  |
  V
Restart Service and Verify
  |
  V
Issue Resolved?
  |
  Yes --> Done
  |
  No --> Escalate or Contact Support
```

---

**Last Updated**: July 7, 2026  
**Version**: 1.0.0 (MVP 1 Release)  
**Documentation Maintainer**: DevOps Team  
**Contact**: devops@example.com (replace with actual contact)

*This document is part of the RAG FAQ Bot documentation suite. See also:*
- *README.md - Project overview and quick start*
- *ARCHITECTURE.md - High-level system design*
- *DESIGN.md - Detailed technical specifications*
- *PLAN.md - Implementation roadmap and tracking*