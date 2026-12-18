const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { randomUUID } = require('crypto');
const { authenticate } = require('../../middleware/auth.middleware');
const { asyncHandler, AppError } = require('../../middleware/errorHandler');
const prisma = require('../../lib/prisma');
const { isMock, getOpenAI, getChatModel, getEmbeddingModel, MOCK_RESPONSES } = require('../../lib/openai');
const logger = require('../../lib/logger');

const uploadDir = path.join(__dirname, '..', '..', '..', 'uploads', 'rag');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`),
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

// GET /api/rag/documents
router.get('/documents', authenticate, asyncHandler(async (req, res) => {
  const docs = await prisma.knowledgeDocument.findMany({
    orderBy: { createdAt: 'desc' },
    include: { _count: { select: { chunks: true } } },
  });
  res.json(docs);
}));

// POST /api/rag/documents - Upload and process document
router.post('/documents', authenticate, upload.single('file'), asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError('No file uploaded', 400);

  const doc = await prisma.knowledgeDocument.create({
    data: {
      title: req.body.title || req.file.originalname,
      filename: req.file.filename,
      mimeType: req.file.mimetype,
      size: req.file.size,
      status: 'processing',
    },
  });

  // Process async (don't await — respond immediately)
  processDocument(doc.id, req.file.path, req.file.mimetype).catch((err) => {
    logger.error('RAG document processing failed:', err);
  });

  res.status(201).json({ ...doc, message: 'Document uploaded. Processing in background...' });
}));

async function processDocument(docId, filePath, mimeType) {
  try {
    let text = '';
    if (mimeType === 'application/pdf') {
      const pdfParse = require('pdf-parse');
      const buffer = fs.readFileSync(filePath);
      const parsed = await pdfParse(buffer);
      text = parsed.text;
    } else {
      text = fs.readFileSync(filePath, 'utf-8');
    }

    // Chunk text
    const chunks = chunkText(text, 1000, 200);

    if (isMock()) {
      // In mock mode, store chunks without real embeddings
      await prisma.$transaction(
        chunks.map((content, i) =>
          prisma.documentChunk.create({
            data: { content, documentId: docId, chunkIndex: i },
          })
        )
      );
    } else {
      const openai = getOpenAI();
      const embeddingModel = getEmbeddingModel();
      // Embed chunks in batches
      const batchSize = 20;
      for (let i = 0; i < chunks.length; i += batchSize) {
        const batch = chunks.slice(i, i + batchSize);
        const embedResp = await openai.embeddings.create({
          model: embeddingModel,
          input: batch,
        });
        for (let j = 0; j < batch.length; j++) {
          const vector = embedResp.data[j].embedding;
          await prisma.$executeRaw`
            INSERT INTO document_chunks (id, content, embedding, "documentId", "chunkIndex", "createdAt")
            VALUES (${randomUUID()}::uuid, ${batch[j]}, ${JSON.stringify(vector)}::vector, ${docId}::uuid, ${i + j}, NOW())
          `;
        }
      }
    }

    await prisma.knowledgeDocument.update({
      where: { id: docId },
      data: { status: 'ready', chunkCount: chunks.length },
    });
  } catch (err) {
    await prisma.knowledgeDocument.update({
      where: { id: docId },
      data: { status: 'error' },
    });
    throw err;
  }
}

function chunkText(text, chunkSize = 1000, overlap = 200) {
  const words = text.split(/\s+/);
  const chunks = [];
  for (let i = 0; i < words.length; i += chunkSize - overlap) {
    chunks.push(words.slice(i, i + chunkSize).join(' '));
    if (i + chunkSize >= words.length) break;
  }
  return chunks.filter(c => c.trim().length > 50);
}

// POST /api/rag/query - Ask a question
router.post('/query', authenticate, asyncHandler(async (req, res) => {
  const { question } = req.body;
  if (!question) throw new AppError('Question required', 400);

  if (isMock()) {
    return res.json(MOCK_RESPONSES.ragAnswer(question));
  }

  const openai = getOpenAI();

  // Embed the question
  const qEmbedding = await openai.embeddings.create({
    model: getEmbeddingModel(),
    input: question,
  });
  const queryVector = qEmbedding.data[0].embedding;

  // Find top-k similar chunks using pgvector cosine similarity
  const similarChunks = await prisma.$queryRaw`
    SELECT dc.content, kd.title, dc."chunkIndex",
           1 - (dc.embedding <=> ${JSON.stringify(queryVector)}::vector) AS similarity
    FROM document_chunks dc
    JOIN knowledge_documents kd ON kd.id = dc."documentId"
    WHERE kd.status = 'ready'
      AND dc.embedding IS NOT NULL
      AND vector_dims(dc.embedding) = ${queryVector.length}
    ORDER BY dc.embedding <=> ${JSON.stringify(queryVector)}::vector
    LIMIT 5
  `;

  if (!similarChunks.length) {
    return res.json({ answer: "I couldn't find relevant information in the uploaded documents.", sources: [] });
  }

  const context = similarChunks.map(c => c.content).join('\n\n---\n\n');
  const sources = [...new Set(similarChunks.map(c => c.title))];

  const completion = await openai.chat.completions.create({
    model: getChatModel(),
    messages: [
      {
        role: 'system',
        content: `You are a knowledge assistant. Answer the user's question based ONLY on the provided context. If the answer isn't in the context, say so clearly. Be concise and accurate.

Context:
${context}`,
      },
      { role: 'user', content: question },
    ],
    temperature: 0.3,
    max_tokens: 600,
  });

  res.json({
    answer: completion.choices[0].message.content,
    sources,
  });
}));

// DELETE /api/rag/documents/:id
router.delete('/documents/:id', authenticate, asyncHandler(async (req, res) => {
  await prisma.knowledgeDocument.delete({ where: { id: req.params.id } });
  res.json({ message: 'Document deleted' });
}));

module.exports = router;
