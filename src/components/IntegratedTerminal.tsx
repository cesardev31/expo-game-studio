import { useState, useEffect, useRef } from 'react';
import { invoke } from '@tauri-apps/api/core';

interface TerminalProps {
  workingDirectory?: string;
}

interface TerminalLine {
  text: string;
  type: 'command' | 'output' | 'error';
}

interface TerminalSession {
  id: string;
  name: string;
  output: TerminalLine[];
  isActive: boolean;
  currentCommand?: string;
  processId?: string;
}

export function IntegratedTerminal({ workingDirectory }: TerminalProps) {
  const [sessions, setSessions] = useState<TerminalSession[]>([
    { id: '1', name: 'Terminal 1', output: [], isActive: true }
  ]);
  const [currentWorkingDir, setCurrentWorkingDir] = useState(workingDirectory || '~');
  const [activeSessionId, setActiveSessionId] = useState('1');
  const [currentInput, setCurrentInput] = useState('');
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [isExecuting, setIsExecuting] = useState(false);
  const outputRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const activeSession = sessions.find(s => s.id === activeSessionId);

  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [activeSession?.output]);

  useEffect(() => {
    // Focus input when terminal becomes active
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, [activeSessionId]);

  useEffect(() => {
    // Update working directory when prop changes
    if (workingDirectory) {
      setCurrentWorkingDir(workingDirectory);
    }
  }, [workingDirectory]);

  const executeCommand = async (command: string) => {
    if (!command.trim() || isExecuting) return;

    setIsExecuting(true);
    const trimmedCommand = command.trim();

    // Add command to history
    if (!commandHistory.includes(trimmedCommand)) {
      setCommandHistory(prev => [...prev, trimmedCommand]);
    }
    setHistoryIndex(-1);

    // Add command to output
    updateSessionOutput(activeSessionId, `$ ${trimmedCommand}`, 'command');

    try {
      // Handle built-in commands
      if (trimmedCommand === 'clear') {
        clearSession(activeSessionId);
        setIsExecuting(false);
        return;
      }

      if (trimmedCommand === 'exit') {
        closeSession(activeSessionId);
        setIsExecuting(false);
        return;
      }

      // Handle process killing commands
      if (trimmedCommand.includes('kill') && (trimmedCommand.includes('3000') || trimmedCommand.includes('8081'))) {
        updateSessionOutput(activeSessionId, 'Killing processes on development ports...', 'output');
      }

      // Handle cd command to update working directory
      if (trimmedCommand.startsWith('cd ')) {
        const newDir = trimmedCommand.substring(3).trim();
        if (newDir) {
          setCurrentWorkingDir(prev => {
            if (newDir === '..') {
              const parts = prev.split('/');
              parts.pop();
              return parts.join('/') || '/';
            } else if (newDir.startsWith('/')) {
              return newDir;
            } else {
              return `${prev}/${newDir}`.replace('//', '/');
            }
          });
        }
      }

      // Execute command via Tauri
      const result = await invoke<string>('execute_terminal_command', {
        command: trimmedCommand,
        workingDir: currentWorkingDir
      });

      if (result && result.trim()) {
        updateSessionOutput(activeSessionId, result, 'output');
      }
    } catch (error) {
      updateSessionOutput(activeSessionId, `Error: ${error}`, 'error');
    }

    setIsExecuting(false);
  };

  const updateSessionOutput = (sessionId: string, text: string, type: 'command' | 'output' | 'error') => {
    setSessions(prev => prev.map(session => {
      if (session.id === sessionId) {
        const lines = text.split('\n').filter(line => line.trim() !== '');
        const newOutput = [...session.output, ...lines.map(line => ({ text: line, type }))];
        return { ...session, output: newOutput };
      }
      return session;
    }));
  };

  const clearSession = (sessionId: string) => {
    setSessions(prev => prev.map(session => 
      session.id === sessionId ? { ...session, output: [] } : session
    ));
  };

  const createNewSession = () => {
    const newId = (sessions.length + 1).toString();
    const newSession: TerminalSession = {
      id: newId,
      name: `Terminal ${newId}`,
      output: [],
      isActive: true
    };
    setSessions(prev => [...prev, newSession]);
    setActiveSessionId(newId);
  };

  const closeSession = (sessionId: string) => {
    if (sessions.length === 1) return; // Don't close last session
    
    setSessions(prev => {
      const filtered = prev.filter(s => s.id !== sessionId);
      if (activeSessionId === sessionId && filtered.length > 0) {
        setActiveSessionId(filtered[0].id);
      }
      return filtered;
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      executeCommand(currentInput);
      setCurrentInput('');
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (commandHistory.length > 0) {
        const newIndex = historyIndex === -1 ? commandHistory.length - 1 : Math.max(0, historyIndex - 1);
        setHistoryIndex(newIndex);
        setCurrentInput(commandHistory[newIndex]);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex !== -1) {
        const newIndex = historyIndex < commandHistory.length - 1 ? historyIndex + 1 : -1;
        setHistoryIndex(newIndex);
        setCurrentInput(newIndex === -1 ? '' : commandHistory[newIndex]);
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      // TODO: Implement tab completion
    } else if (e.ctrlKey && e.key === 'c') {
      e.preventDefault();
      // Cancel current command
      if (isExecuting) {
        setIsExecuting(false);
        updateSessionOutput(activeSessionId, '^C', 'output');
      }
    } else if (e.ctrlKey && e.key === 'l') {
      e.preventDefault();
      clearSession(activeSessionId);
    }
  };

  return (
    <div className="integrated-terminal">
      <div className="terminal-header">
        <div className="terminal-tabs">
          {sessions.map(session => (
            <div
              key={session.id}
              className={`terminal-tab ${session.id === activeSessionId ? 'active' : ''}`}
              onClick={() => setActiveSessionId(session.id)}
            >
              <span className="tab-name">{session.name}</span>
              {sessions.length > 1 && (
                <button
                  className="tab-close"
                  onClick={(e) => {
                    e.stopPropagation();
                    closeSession(session.id);
                  }}
                >
                  ×
                </button>
              )}
            </div>
          ))}
          <button className="new-terminal-btn" onClick={createNewSession}>
            +
          </button>
        </div>
        <div className="terminal-controls">
          <button 
            className="terminal-control-btn"
            onClick={() => clearSession(activeSessionId)}
            title="Clear Terminal"
          >
            🗑️
          </button>
          <button 
            className="terminal-control-btn"
            onClick={() => setIsExecuting(false)}
            title="Kill Process"
            disabled={!isExecuting}
          >
            ⏹️
          </button>
        </div>
      </div>
      
      <div className="terminal-content">
        <div className="terminal-output" ref={outputRef}>
          {activeSession?.output.map((line, index) => (
            <div
              key={index}
              className={`terminal-line ${line.type}`}
            >
              {line.text}
            </div>
          ))}
          {isExecuting && (
            <div className="terminal-line executing">
              <span className="executing-indicator">⏳ Executing...</span>
            </div>
          )}
        </div>
        
        <div className="terminal-input-line">
          <span className="terminal-prompt">{currentWorkingDir.replace(workingDirectory || '~', '~')}$ </span>
          <input
            ref={inputRef}
            type="text"
            value={currentInput}
            onChange={(e) => setCurrentInput(e.target.value)}
            onKeyDown={handleKeyDown}
            className="terminal-input"
            disabled={isExecuting}
            placeholder="Type a command..."
          />
        </div>
      </div>
    </div>
  );
}
