const Docker = require('dockerode');
const docker = new Docker({ socketPath: '/var/run/docker.sock' });

const LANGUAGE_CONFIG = {
    python: {
        image: 'python:3.11-alpine',
        filename: 'script.py',
        // Decode base64 to file, then run
        cmd: (file) => ['sh', '-c', `echo "$CODE_B64" | base64 -d > ${file} && python3 ${file}`]
    },
    javascript: {
        image: 'node:20-alpine',
        filename: 'script.js',
        cmd: (file) => ['sh', '-c', `echo "$CODE_B64" | base64 -d > ${file} && node ${file}`]
    },
    cpp: {
        image: 'gcc:13', // Heavier image, but needed for compilation
        filename: 'main.cpp',
        // Compile -> Run
        cmd: (file) => ['sh', '-c', `echo "$CODE_B64" | base64 -d > ${file} && g++ -o app ${file} && ./app`]
    }
};

async function runCode(language, code) {
    if (!LANGUAGE_CONFIG[language]) throw new Error("Unsupported Language");

    const config = LANGUAGE_CONFIG[language];
    
    // 1. Encode code to base64 to avoid shell injection/escaping issues
    const codeB64 = Buffer.from(code).toString('base64');
    
    // 2. Create Stream for Logs
    const logStream = new require('stream').PassThrough();
    let output = '';

    logStream.on('data', (chunk) => {
        output += chunk.toString();
    });

    let container;
    
    try {
        // 3. Create Container
        container = await docker.createContainer({
            Image: config.image,
            Cmd: config.cmd(config.filename),
            Env: [`CODE_B64=${codeB64}`], // Pass code as Env Var
            Tty: false,
            // SECURITY: Resource Limits
            HostConfig: {
                Memory: 128 * 1024 * 1024, // 128MB
                NanoCpus: 500000000,       // 0.5 CPU
                NetworkMode: "none",       // Disable Internet
                AutoRemove: true           // Destroy on exit
            }
        });

        // 4. Start & Attach
        await container.start();
        
        const stream = await container.logs({
            follow: true,
            stdout: true,
            stderr: true
        });
        
        container.modem.demuxStream(stream, logStream, logStream);

        // 5. Wait for finish or Timeout
        const exitCode = await new Promise((resolve, reject) => {
            let timeout = setTimeout(() => {
                container.stop(); // Kill container if too slow
                reject(new Error("Time Limit Exceeded"));
            }, 5000); // 5 Second Timeout

            container.wait((err, data) => {
                clearTimeout(timeout);
                if (err) reject(err);
                resolve(data.StatusCode);
            });
        });

        return output.trim();

    } catch (error) {
        // If timeout, we still want to return what we captured so far + error
        return output + `\n[System]: ${error.message}`;
    }
}

module.exports = { runCode };