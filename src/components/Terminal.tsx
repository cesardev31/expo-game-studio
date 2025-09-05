import { useState, useRef, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';

interface TerminalProps {
  projectPath?: string;
}

export function Terminal({ projectPath }: TerminalProps) {
  const [output, setOutput] = useState<string[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const outputRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [output]);

  const executeCommand = async (command: string) => {
    if (!command.trim()) return;

    setIsLoading(true);
    setOutput(prev => [...prev, `$ ${command}`]);
    
    // Add to history
    setHistory(prev => [...prev, command]);
    setHistoryIndex(-1);

    try {
      const result = await invoke<string>('execute_terminal_command', {
        command: command.trim(),
        workingDir: projectPath || '.'
      });
      
      setOutput(prev => [...prev, result]);
    } catch (error) {
      setOutput(prev => [...prev, `Error: ${error}`]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim() && !isLoading) {
      executeCommand(input);
      setInput('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length > 0) {
        const newIndex = historyIndex === -1 ? history.length - 1 : Math.max(0, historyIndex - 1);
        setHistoryIndex(newIndex);
        setInput(history[newIndex]);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex >= 0) {
        const newIndex = historyIndex + 1;
        if (newIndex >= history.length) {
          setHistoryIndex(-1);
          setInput('');
        } else {
          setHistoryIndex(newIndex);
          setInput(history[newIndex]);
        }
      }
    }
  };

  const clearTerminal = () => {
    setOutput([]);
  };

  const quickCommands = [
    { label: 'npm install', command: 'npm install' },
    { label: 'expo start', command: 'npx expo start' },
    { label: 'expo build', command: 'npx expo build' },
    { label: 'clear', command: 'clear' }
  ];

  return (
    <div className="terminal">
      <div className="terminal-header">
        <div className="terminal-title">
          <span>Terminal</span>
          {projectPath && <span className="terminal-path">{projectPath}</span>}
        </div>
        <div className="terminal-actions">
          {quickCommands.map((cmd) => (
            <button
              key={cmd.command}
              className="quick-cmd-btn"
              onClick={() => executeCommand(cmd.command)}
              disabled={isLoading}
            >
              {cmd.label}
            </button>
          ))}
          <button className="clear-btn" onClick={clearTerminal}>
            Clear
          </button>
        </div>
      </div>
      
      <div className="terminal-content">
        <div className="terminal-output" ref={outputRef}>
          {output.length === 0 && (
            <div className="terminal-welcome">
              Welcome to Expo Game Studio Terminal
              <br />
              Type commands to interact with your project
            </div>
          )}
          {output.map((line, index) => (
            <div key={index} className="terminal-line">
              {line}
            </div>
          ))}
          {isLoading && (
            <div className="terminal-loading">
              <span className="loading-spinner">⠋</span> Executing...
            </div>
          )}
        </div>
        
        <form onSubmit={handleSubmit} className="terminal-input-form">
          <span className="terminal-prompt">$</span>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            className="terminal-input"
            placeholder="Enter command..."
            disabled={isLoading}
            autoFocus
          />
        </form>
      </div>
    </div>
  );
}
