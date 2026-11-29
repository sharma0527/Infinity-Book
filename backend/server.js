require('dotenv').config();

// Strict ENV Validation
const requiredEnv = ["MONGO_URI", "SMTP_USER", "SMTP_PASS", "JWT_SECRET"];
for (const envVar of requiredEnv) {
  if (!process.env[envVar]) {
    console.error(`[ENV] CRITICAL ERROR: Environment variable ${envVar} is missing.`);
    process.exit(1);
  }
}

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');

const authRoutes = require('./routes/auth');
const historyRoutes = require('./routes/history');

const app = express();

const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:3000",
  "https://infinity-book.pages.dev",
  "https://infinity-book-1.onrender.com",
  process.env.FRONTEND_URL || ""
].filter(Boolean);

// Dynamically add environment defined origins
if (process.env.FRONTEND_URL) {
  process.env.FRONTEND_URL.split(',').forEach(url => {
    const trimmed = url.trim();
    if (trimmed && !allowedOrigins.includes(trimmed)) {
      allowedOrigins.push(trimmed);
    }
  });
}
if (process.env.CORS_ORIGIN) {
  process.env.CORS_ORIGIN.split(',').forEach(url => {
    const trimmed = url.trim();
    if (trimmed && !allowedOrigins.includes(trimmed)) {
      allowedOrigins.push(trimmed);
    }
  });
}

const corsMiddleware = cors({
  origin: function (origin, callback) {
    if (!origin) return callback(null, true);
    // Allow if matches localhost, standard cloudflare pages subdomains, render subdomains, or explicit origins
    const isAllowed = allowedOrigins.includes(origin) || 
                      origin.endsWith(".pages.dev") || 
                      origin.endsWith(".onrender.com") ||
                      origin.includes("localhost:");
    if (isAllowed) {
      return callback(null, true);
    }
    return callback(new Error("Not allowed by CORS"));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: [
    "Origin",
    "X-Requested-With",
    "Content-Type",
    "Accept",
    "Authorization"
  ]
});

// Apply CORS before ANY other middleware
app.use(corsMiddleware);

app.use(helmet({ contentSecurityPolicy: false }));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per window
  message: { error: 'Too many requests from this IP. Please try again after 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false
});

app.use('/api/auth', authLimiter);

app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: function (origin, callback) {
      if (!origin) return callback(null, true);
      const isAllowed = allowedOrigins.includes(origin) || 
                        origin.endsWith(".pages.dev") || 
                        origin.endsWith(".onrender.com") ||
                        origin.includes("localhost:");
      callback(null, isAllowed ? true : false);
    },
    methods: ["GET", "POST", "OPTIONS"],
    credentials: true
  }
});

mongoose.connection.on("connected", () => {
  console.log("[MongoDB] Connected");
});

mongoose.connection.on("disconnected", () => {
  console.warn("[MongoDB] Disconnected");
});

mongoose.connection.on("error", (err) => {
  console.warn("[MongoDB] Error:", err.message || err);
});

// Cache memory for real-time document sync. 
// Note: When server reboots, active ephemeral cache restarts!
const Book = require('./models/Book');
const roomData = new Map();
const activeRooms = new Map(); // roomId -> Map(socketId -> userObj)

io.on('connection', (socket) => {
  console.log('User joined server stream:', socket.id);

  socket.on('join_document', async (data) => {
    let roomId, user;
    if (data && typeof data === 'object') {
      roomId = data.roomId;
      user = data.user;
    } else {
      roomId = data;
    }

    if (!roomId) return;

    socket.join(roomId);
    socket.roomId = roomId;

    // Presence tracking
    if (!activeRooms.has(roomId)) {
      activeRooms.set(roomId, new Map());
    }
    const roomUsers = activeRooms.get(roomId);
    
    const userProfile = {
      id: socket.id,
      name: user?.name || 'Guest',
      email: user?.email || 'guest@infinity.book',
      picture: user?.picture || '',
      avatar: (user?.name || 'G').charAt(0).toUpperCase()
    };
    roomUsers.set(socket.id, userProfile);
    
    console.log(`Client ${socket.id} (${userProfile.name}) manifested Document ${roomId}`);

    // Broadcast updated presence list
    io.to(roomId).emit('presence_change', Array.from(roomUsers.values()));

    // Push the active collaborative state back to the newly joined member instantly
    if (roomData.has(roomId)) {
      socket.emit('init_sync', roomData.get(roomId));
    } else {
      try {
        const book = await Book.findById(roomId);
        if (book && book.content && book.content.length > 0) {
          roomData.set(roomId, book.content);
          socket.emit('init_sync', book.content);
        } else {
          const initialPages = [{ html: "", strokes: [] }];
          roomData.set(roomId, initialPages);
          socket.emit('init_sync', initialPages);
        }
      } catch (err) {
        console.error("Error loading book on join:", err);
        const initialPages = [{ html: "", strokes: [] }];
        socket.emit('init_sync', initialPages);
      }
    }
  });

  socket.on('update_pages', async (latestPagesArray) => {
    if (socket.roomId) {
      // Overwrite ephemeral document storage so late joiners don't miss data
      roomData.set(socket.roomId, latestPagesArray);

      // Blast changes directly to all other collaborators in the room
      socket.to(socket.roomId).emit('sync_pages', latestPagesArray);

      // Asynchronously persist the changes to MongoDB
      try {
        await Book.findOneAndUpdate(
          { _id: socket.roomId },
          { content: latestPagesArray },
          { upsert: true, new: true }
        );
      } catch (err) {
        console.error("Error autosaving book content to DB:", err);
      }
    }
  });

  socket.on('join_chat', (chatId) => {
    socket.join(chatId);
    socket.chatId = chatId;
    console.log(`Client ${socket.id} entered collaborative AI Chat ${chatId}`);

    if (roomData.has(chatId)) {
      socket.emit('init_chat_sync', roomData.get(chatId));
    }
  });

  socket.on('update_chat', ({ chatId, messages }) => {
    if (chatId) {
      roomData.set(chatId, messages);
      socket.to(chatId).emit('sync_chat', messages);
    }
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected from stream:', socket.id);
    if (socket.roomId && activeRooms.has(socket.roomId)) {
      const roomUsers = activeRooms.get(socket.roomId);
      roomUsers.delete(socket.id);
      if (roomUsers.size === 0) {
        activeRooms.delete(socket.roomId);
      } else {
        io.to(socket.roomId).emit('presence_change', Array.from(roomUsers.values()));
      }
    }
  });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/history', historyRoutes);

// Health Route for keep-warm pings
app.get('/health', (req, res) => {
  res.json({ status: "ok", timestamp: Date.now() });
});

const Chat = require('./models/Chat');

// Local Intelligent Fallback Engine when no OpenRouter API keys are configured or all keys fail
function streamMockResponse(res, messages) {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const answer = `Hello! I am Infinity AI, your intelligent copilot. I am here to help you brainstorm and organize your book. You can:\n- Write and sketch collaboratively in real-time.\n- Manage multiple pages using the navigation arrows.\n- Export your work at any time.\n\nWhat would you like to build or discuss next?`;

  const words = answer.split(' ');
  let wordIndex = 0;

  const interval = setInterval(() => {
    if (wordIndex < words.length) {
      const chunk = words[wordIndex] + (wordIndex === words.length - 1 ? '' : ' ');
      const data = {
        choices: [
          {
            delta: {
              content: chunk
            }
          }
        ]
      };
      res.write(`data: ${JSON.stringify(data)}\n\n`);
      wordIndex++;
    } else {
      res.write('data: [DONE]\n\n');
      res.end();
      clearInterval(interval);
    }
  }, 50); // 50ms per word is perfect, speedy and feels very premium!
}


// Provider streaming handler
async function streamFromProvider(res, messages, provider) {
  const isGroq = provider === 'groq';
  const apiKey = isGroq ? process.env.GROQ_API_KEY : process.env.OPENROUTER_API_KEY;
  const endpoint = isGroq ? 'https://api.groq.com/openai/v1/chat/completions' : 'https://openrouter.ai/api/v1/chat/completions';
  const model = isGroq ? 'llama-3.3-70b-versatile' : 'meta-llama/llama-3.3-70b-instruct:free';

  if (!apiKey) {
    throw new Error(`No API key configured for ${provider}`);
  }

  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${apiKey}`
  };

  if (!isGroq) {
    headers['HTTP-Referer'] = 'https://infinity-book.pages.dev';
    headers['X-Title'] = 'Infinity Book';
  }

  console.log(`[${provider.toUpperCase()}] Attempting streaming chat completion using model ${model}...`);
  const response = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: model,
      messages: messages,
      temperature: 0.7,
      stream: true
    })
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    throw new Error(`${provider.toUpperCase()} HTTP error ${response.status}: ${errorText}`);
  }

  // Configure SSE response headers (if not already sent)
  if (!res.headersSent) {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let done = false;
  let fullResponseText = "";

  while (!done) {
    const { value, done: doneReading } = await reader.read();
    done = doneReading;
    if (value) {
      res.write(value);
      const chunkStr = decoder.decode(value, { stream: true });
      const lines = chunkStr.split('\n');
      for (const line of lines) {
        if (line.startsWith('data: ') && line !== 'data: [DONE]') {
          try {
            const parsed = JSON.parse(line.substring(6));
            if (parsed.choices && parsed.choices[0].delta && parsed.choices[0].delta.content) {
              fullResponseText += parsed.choices[0].delta.content;
            }
          } catch (e) {
            // Ignore parse errors on partial chunks
          }
        }
      }
    }
  }

  res.end();
  return fullResponseText;
}


// Streaming Chat Endpoint with Groq API Failover Pool and Local Mock Fallback
app.post('/api/chat', async (req, res) => {
  let { messages, chatId, userId } = req.body;
  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: "Invalid messages array." });
  }

  // Save the latest user message to DB
  const lastUserMsg = messages[messages.length - 1];
  if (lastUserMsg && lastUserMsg.role === 'user' && chatId && userId && mongoose.connection.readyState === 1) {
      try {
          await Chat.create({
              userId,
              chatId,
              role: 'user',
              message: lastUserMsg.content
          });
      } catch (err) {
          console.error("DB Save Error:", err);
      }
  }

  // Inject the required Infinity AI System Persona if not already present
  const systemPrompt = `You are Infinity AI, an advanced AI assistant specialized in education, programming, research, productivity, writing, and problem solving.

Provide accurate, detailed, well-structured answers.

When explaining concepts:
* Start with a simple explanation.
* Then provide technical details.
* Give examples whenever useful.

For coding questions:
* Provide complete working code.
* Explain important parts.
* Suggest best practices.

For career and learning questions:
* Give practical step-by-step guidance.

Always prioritize correctness, clarity, and usefulness.`;

  if (messages.length === 0 || messages[0].role !== 'system') {
    messages = [{ role: 'system', content: systemPrompt }, ...messages];
  }

  let fullResponseText = "";
  let success = false;

  // 1. Try OpenRouter First
  if (process.env.OPENROUTER_API_KEY) {
    try {
      fullResponseText = await streamFromProvider(res, messages, 'openrouter');
      success = true;
    } catch (err) {
      console.error(`[OpenRouter] Failover trigger:`, err.message);
    }
  }

  // 2. Try Groq Second (if OpenRouter skipped or failed)
  if (!success && process.env.GROQ_API_KEY) {
    try {
      fullResponseText = await streamFromProvider(res, messages, 'groq');
      success = true;
    } catch (err) {
      console.error(`[Groq] Failover trigger:`, err.message);
    }
  }

  // 3. Fallback to Local Mock response if both providers failed
  if (!success) {
    console.warn(`[Failover] Both providers failed or keys are missing. Streaming local mock response.`);
    const mockAnswer = `Hello! I am Infinity AI, your intelligent copilot. I am here to help you brainstorm and organize your book. You can:\n- Write and sketch collaboratively in real-time.\n- Manage multiple pages using the navigation arrows.\n- Export your work at any time.\n\nWhat would you like to build or discuss next?`;
    if (chatId && userId && mongoose.connection.readyState === 1) {
        Chat.create({ userId, chatId, role: 'assistant', message: mockAnswer }).catch(console.error);
    }
    return streamMockResponse(res, messages);
  }

  // Save successful AI response to DB
  if (chatId && userId && fullResponseText && mongoose.connection.readyState === 1) {
      Chat.create({
          userId,
          chatId,
          role: 'assistant',
          message: fullResponseText
      }).catch(err => console.error("Failed to save assistant msg:", err));
  }

  return;
});

// Serve static files from the React frontend build
app.use(express.static(path.join(__dirname, '../frontend/dist')));

// Test Route for deployment verification
app.get('/test', (req, res) => {
  res.json({
    success: true,
    message: "Backend working correctly"
  });
});

// Test Email Route for deployment verification
app.get('/test-email', async (req, res) => {
  try {
    const { transporter } = require('./services/emailService');
    const recipient = req.query.to || "yourpersonalemail@gmail.com";

    await transporter.sendMail({
      from: process.env.EMAIL_FROM || "Infinity AI",
      to: recipient,
      subject: "Test Email",
      text: "Brevo is working!"
    });

    res.send("Email sent successfully.");
  } catch (err) {
    console.error("Test Email Error:", err);
    res.status(500).send(err.message);
  }
});

// Fallback Route for Single Page Application
app.use((req, res) => {
  const indexPath = path.join(__dirname, '../frontend/dist/index.html');
  require('fs').stat(indexPath, (err) => {
    if (err) {
      return res.status(200).send("Backend is running. API endpoints are available.");
    }
    res.sendFile(indexPath);
  });
});

const PORT = process.env.PORT || 5000;

console.log("Checking ENV");
console.log("MONGO_URI:", process.env.MONGO_URI ? "FOUND" : "MISSING");
console.log("SMTP_USER:", process.env.SMTP_USER ? "FOUND" : "MISSING");
console.log("SMTP_PASS:", process.env.SMTP_PASS ? "FOUND" : "MISSING");
console.log("JWT_SECRET:", process.env.JWT_SECRET ? "FOUND" : "MISSING");

async function startServer() {
  try {
    console.log("Connecting to MongoDB...");
    let conn = null;
    try {
      conn = await connectDB();
    } catch (dbErr) {
      console.warn("⚠️ MongoDB connection error:", dbErr.message);
    }
    if (conn) {
      console.log("[MongoDB] Connected successfully.");
    } else {
      console.warn("[MongoDB] Unavailable — running without MongoDB persistence (local/Firebase mode).");
    }

    // Bind the port immediately so health checks and /api/chat succeed.
    server.listen(PORT, () => {
      console.log(`[Server] Running on port ${PORT}`);
    });

    // Verify SMTP in the background — never block server startup on this.
    (async () => {
      try {
        const { transporter } = require('./services/emailService');
        console.log("[SMTP] Verifying connection pool...");
        await transporter.verify();
        console.log("[SMTP] Connection pool ready.");
      } catch (err) {
        console.warn("[SMTP] Verification skipped/failed (update SMTP_USER/SMTP_PASS in .env to enable emails):", err.message);
      }
    })();
  } catch (err) {
    console.error("[Server] CRITICAL: Failed to start:", err);
    process.exit(1);
  }
}

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(`Γ¥î Port ${PORT} is already in use`);
    process.exit(1);
  } else {
    console.error(err);
  }
});

startServer();
