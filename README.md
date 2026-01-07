# Piston Clone: Distributed Code Execution Engine

A scalable, secure Remote Code Execution (RCE) engine capable of running untrusted user code in isolated environments. Built with **Node.js, Docker, Redis, and WebSockets**.

## 🏗 Architecture
1. **API Gateway (Express + Socket.IO):** Receives code, pushes jobs to Redis, and streams results to clients via WebSockets.
2. **Message Queue (Redis + Bull):** Decouples the API from the Execution Engine, handling load spikes and job persistence.
3. **Execution Worker (Dockerode):**
   - Consumes jobs from Redis.
   - Spins up **ephemeral Docker containers** with strict resource limits.
   - Injects code via Base64 environment variables (preventing shell injection).
   - Captures stdout/stderr streams.
   - Enforces 5s timeouts and destroys containers post-execution.

## 🔐 Security Model
- **Network Isolation:** Containers run with `NetworkMode: "none"`.
- **Resource Limiting:** Max 128MB RAM, 0.5 vCPUs.
- **No Persistence:** Containers are `AutoRemove: true`.
- **Injection Protection:** Code is passed via Base64 encoding, never raw shell strings.

## 🚀 Supported Languages
- Python 3.11 (Alpine)
- JavaScript (Node 20 Alpine)
- C++ (GCC 13)

## 🛠 Tech Stack
- **Backend:** Node.js, Express, BullMQ
- **Infrastructure:** Docker, Docker Compose, Redis
- **Frontend:** Next.js 14, React, Socket.IO Client