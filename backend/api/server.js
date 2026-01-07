const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const Queue = require('bull');
const { v4: uuidv4 } = require('uuid');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
    cors: { origin: "*", methods: ["GET", "POST"] }
});

// Redis Configuration
const redisConfig = {
    redis: { port: 6379, host: process.env.REDIS_HOST || 'localhost' }
};

// 1. Setup Job Queue (Producer)
const executionQueue = new Queue('code-execution', redisConfig);

// 2. Setup REST API
app.post('/execute', async (req, res) => {
    const { language, code } = req.body;
    
    if (!language || !code) {
        return res.status(400).json({ error: 'Language and Code are required' });
    }

    const jobId = uuidv4();
    
    // Add to Queue
    await executionQueue.add({ jobId, language, code });

    res.json({ jobId, status: 'queued' });
});

// 3. Setup Global Queue Event Listeners (For WebSockets)
// This listens to the Queue running inside Redis
executionQueue.on('global:completed', (jobId, result) => {
    const resultObj = JSON.parse(result); // Worker sends JSON string
    io.to(jobId).emit('job-update', { 
        status: 'completed', 
        output: resultObj.output,
        executionTime: resultObj.executionTime 
    });
});

executionQueue.on('global:failed', (jobId, err) => {
    io.to(jobId).emit('job-update', { 
        status: 'failed', 
        error: "Execution Failed or Timed Out" 
    });
});

// 4. WebSocket Connection
io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);

    // Client subscribes to their specific Job ID
    socket.on('subscribe', (jobId) => {
        socket.join(jobId);
        console.log(`Socket ${socket.id} joined room ${jobId}`);
    });

    socket.on('disconnect', () => {
        console.log('Client disconnected');
    });
});

server.listen(4000, () => {
    console.log('API Gateway running on port 4000');
});