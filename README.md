# RAG FAQ Bot

A Retrieval-Augmented Generation (RAG) system for answering frequently asked questions based on the ISO IT PDF document (international standards for IT and cybersecurity). This project uses Node.js, Fastify, LangChain, and NVIDIA NIM free model endpoints to provide accurate, context-aware answers.

## 📋 Table of Contents
- [Overview](#overview)
- [Technology Stack](#technology-stack)
- [Features](#features)
- [MVP Roadmap](#mvp-roadmap)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Usage](#usage)
- [Environment Variables](#environment-variables)
- [Project Structure](#project-structure)
- [Documentation](#documentation)
- [Contributing](#contributing)
- [License](#license)

## 🔍 Overview

This RAG FAQ bot ingests the `iso_it.pdf` document, processes it into searchable chunks, and uses vector similarity search to retrieve relevant context when answering user questions. The system leverages:

- **NVIDIA NIM** for free access to high-quality embedding and LLM models
- **LangChain** for RAG pipeline components
- **Fastify** for a performant Node.js web server
- **Vector storage** (in-memory stub for MVP 1, Qdrant for MVP 2)

## 🛠️ Technology Stack

- **Runtime**: Node.js (JavaScript for MVP 1, TypeScript for MVP 2)
- **Web Framework**: Fastify
- **RAG Framework**: LangChain.js
- **Vector Database**: 
  - MVP 1: In-memory vector store (LangChain community)
  - MVP 2: Qdrant (via Docker)
- **Embeddings**: NVIDIA NV-Embed-v1 (via NVIDIA NIM free endpoint)
- **LLM**: NVIDIA Nemotron-Mini-4B-Instruct (via NVIDIA NIM free endpoint)
- **PDF Processing**: pdfjs-dist
- **Text Splitting**: LangChain's RecursiveCharacterTextSplitter

## ✨ Features

### MVP 1 (Current)
- Single-turn question answering
- PDF text extraction and chunking
- Vector similarity search with in-memory store
- NVIDIA NIM embeddings and LLM integration
- RESTful API endpoint (`POST /query`)
- Health check endpoint (`GET /health`)
- Basic error handling and logging

### MVP 2 (Planned)
- Multi-turn conversation support (via LangGraph)
- Qdrant vector database with Docker persistence
- TypeScript migration
- Chat history management
- Enhanced prompt engineering for context retention
- Performance optimizations and caching
- Comprehensive test suite

## 📋 MVP Roadmap

See [PLAN.md](./PLAN.md) for detailed phase-wise implementation tracking.

## ⚙️ Prerequisites

- Node.js (v18 or higher recommended)
- npm (v9 or higher)
- (For MVP 2) Docker and Docker Compose

## 📦 Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd rag-faq-bot
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up environment variables (see [Environment Variables](#environment-variables)).

## ▶️ Usage

### Development

Start the server in development mode:
```bash
npm start
```

The server will be available at `http://localhost:3000`.

### API Endpoints

#### Ask a Question
```http
POST /query
Content-Type: application/json

{
  "question": "What are the key requirements for IT security management according to ISO standards?"
}
```

#### Health Check
```http
GET /health
```

### Example with curl
```bash
curl -X POST http://localhost:3000/query \
  -H "Content-Type: application/json" \
  -d '{"question": "What is the purpose of ISO 27001?"}'
```

## 🔐 Environment Variables

Create a `.env` file in the root directory with the following variables:

| Variable | Description | Example |
|----------|-------------|---------|
| `PORT` | Server port (optional) | `3000` |
| `NVIDIA_NIM_API_KEY` | API key for NVIDIA NIM endpoints | `your-nim-api-key-here` |
| `EMBEDDING_MODEL` | NVIDIA NIM embedding model endpoint | `https://integrate.api.nvidia.com/v1/embeddings` |
| `LLM_MODEL` | NVIDIA NIM LLM model endpoint | `https://integrate.api.nvidia.com/v1/chat/completions` |
| `CHUNK_SIZE` | Text chunk size for PDF processing (optional) | `1000` |
| `CHUNK_OVERLAP` | Chunk overlap size (optional) | `200` |
| `TOP_K` | Number of top similar chunks to retrieve (optional) | `5` |
| `SIMILARITY_THRESHOLD` | Minimum similarity score for results (optional) | `0.7` |

> **Note**: For NVIDIA NIM free endpoints, you need to sign up at [build.nvidia.com](https://build.nvidia.com/) to get an API key.

## 📂 Project Structure

```
rag-faq-bot/
├── src/
│   ├── server.js          # Fastify server setup
│   ├── config.js          # Environment configuration
│   ├── pdfProcessor.js    # PDF text extraction and chunking
│   ├── vectorStore.js     # Vector store management (stub/Qdrant)
│   ├── ragPipeline.js     # RAG pipeline orchestration
│   └── utils.js           # Utility functions
├── iso_it.pdf             # Source PDF document
├── .env                   # Environment variables (not in repo)
├── package.json           # Project dependencies
├── README.md              # This file
├── RUNBOOK.md             # Operational guide
├── ARCHITECTURE.md        # High-level system design
├── DESIGN.md              # Detailed technical design
└── PLAN.md                # Phase-wise implementation tracking
```

## 📚 Documentation

- [RUNBOOK.md](./RUNBOOK.md) - Operational guide for deployment and maintenance
- [ARCHITECTURE.md](./ARCHITECTURE.md) - High-level system architecture and component interactions
- [DESIGN.md](./DESIGN.md) - Detailed technical design and implementation specifics
- [PLAN.md](./PLAN.md) - Phase-wise implementation tracking checklist

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

Please read [CONTRIBUTING.md](CONTRIBUTING.md) for details on our code of conduct and the process for submitting pull requests.

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [NVIDIA NIM](https://build.nvidia.com/) for providing free access to enterprise-grade models
- [LangChain.js](https://js.langchain.com/) for the RAG framework components
- [Fastify](https://www.fastify.io/) for the high-performance web framework
- The creators of the ISO IT PDF document for the valuable source material

---

**Built with ❤️ using Node.js, Fastify, LangChain, and NVIDIA NIM**