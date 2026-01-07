"use client";
import { useState, useEffect, useRef } from 'react';
import io from 'socket.io-client';
import axios from 'axios';

let socket;

export default function Home() {
  const [language, setLanguage] = useState('python');
  const [code, setCode] = useState('print("Hello World from Piston Clone!")');
  const [output, setOutput] = useState('');
  const [status, setStatus] = useState('Idle');
  const [jobId, setJobId] = useState(null);

  useEffect(() => {
    socket = io('http://localhost:4000');

    socket.on('connect', () => {
      console.log('Connected to WebSocket');
    });

    socket.on('job-update', (data) => {
      setStatus(data.status);
      if (data.output) setOutput(data.output);
      if (data.error) setOutput(data.error);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const runCode = async () => {
    setOutput('Queuing...');
    setStatus('Queued');
    
    try {
      const { data } = await axios.post('http://localhost:4000/execute', {
        language,
        code
      });

      setJobId(data.jobId);
      
      // Subscribe to this specific Job ID via WebSocket
      socket.emit('subscribe', data.jobId);

    } catch (err) {
      setOutput('Failed to send request');
      setStatus('Error');
    }
  };

  return (
    <div style={{ padding: '2rem', fontFamily: 'monospace', maxWidth: '800px', margin: '0 auto' }}>
      <h1>⚡ Piston Clone (Remote Code Execution)</h1>
      
      <div style={{ marginBottom: '1rem' }}>
        <label>Language: </label>
        <select 
            value={language} 
            onChange={(e) => setLanguage(e.target.value)}
            style={{ padding: '5px' }}
        >
          <option value="python">Python 3</option>
          <option value="javascript">JavaScript (Node)</option>
          <option value="cpp">C++ (GCC)</option>
        </select>
      </div>

      <textarea
        rows={15}
        style={{ width: '100%', backgroundColor: '#1e1e1e', color: '#fff', padding: '1rem', borderRadius: '5px' }}
        value={code}
        onChange={(e) => setCode(e.target.value)}
        spellCheck="false"
      />

      <button 
        onClick={runCode}
        style={{ 
            marginTop: '1rem', padding: '10px 20px', backgroundColor: '#0070f3', 
            color: 'white', border: 'none', cursor: 'pointer', borderRadius: '5px' 
        }}
      >
        Run Code
      </button>

      <div style={{ marginTop: '2rem' }}>
        <h3>Output ({status}):</h3>
        <pre style={{ backgroundColor: '#eee', padding: '1rem', borderRadius: '5px', minHeight: '100px' }}>
          {output}
        </pre>
      </div>
    </div>
  );
}