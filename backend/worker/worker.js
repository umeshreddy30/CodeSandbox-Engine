const Queue = require('bull');
const { runCode } = require('./executor');

const redisConfig = {
    redis: { port: 6379, host: process.env.REDIS_HOST || 'localhost' }
};

const executionQueue = new Queue('code-execution', redisConfig);

console.log("🚀 Worker Node Started. Listening for jobs...");

executionQueue.process(async (job) => {
    const { jobId, language, code } = job.data;
    console.log(`[${jobId}] Processing ${language} code...`);

    try {
        const start = Date.now();
        const output = await runCode(language, code);
        const end = Date.now();

        console.log(`[${jobId}] Finished.`);
        
        // Return result to Bull (which publishes 'global:completed')
        return {
            output: output,
            executionTime: `${end - start}ms`
        };

    } catch (err) {
        console.error(`[${jobId}] Error:`, err);
        throw err;
    }
});