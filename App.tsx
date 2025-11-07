import React, { useState, useCallback, ChangeEvent, useMemo } from 'react';
import type { GmlFile } from './types';
import FileCard from './components/FileCard';
import { UploadIcon, CodeIcon, CopyIcon, CheckIcon } from './components/Icons';

// Helper to extract event name from filename
const getEventNameFromFile = (fileName: string): string => {
  const name = fileName.toLowerCase();
  if (name.startsWith('create_')) return 'Create Event';
  if (name.startsWith('step_')) return 'Step Event';
  if (name.startsWith('draw_')) return 'Draw Event';
  if (name.startsWith('alarm_')) return 'Alarm Event';
  if (name.startsWith('collision_')) return 'Collision Event';
  if (name.startsWith('keypress_')) return 'Key Press Event';
  if (name.startsWith('keyrelease_')) return 'Key Release Event';
  if (name.startsWith('mouse_')) return 'Mouse Event';
  if (name.startsWith('other_')) return 'Other Event';
  if (name.startsWith('cleanup_')) return 'Clean Up Event';
  return '';
};

// Helper to extract object name from file path.
// The object name is the name of the immediate parent folder of the GML file.
const getObjectNameFromFilePath = (filePath: string): string => {
  if (!filePath) return '';
  // e.g., "my_project/objects/obj_player/Create_0.gml" or just "obj_player/Create_0.gml"
  const parts = filePath.split('/');
  // The object name is the parent directory of the file.
  if (parts.length >= 2) {
    return parts[parts.length - 2];
  }
  return '';
};

const App: React.FC = () => {
  const [files, setFiles] = useState<GmlFile[]>([]);
  const [compiledCode, setCompiledCode] = useState<string>('');
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied'>('idle');
  const [dragActive, setDragActive] = useState(false);

  const readFileAsText = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(reader.error);
      reader.readAsText(file);
    });
  };

  const processAndAddFiles = useCallback(async (incomingFiles: File[]) => {
    // Add a type assertion for webkitRelativePath
    type FileWithRelativePath = File & { webkitRelativePath?: string };

    const newGmlFiles: GmlFile[] = incomingFiles
      .filter(file => file.name.endsWith('.gml'))
      .map((file: FileWithRelativePath) => ({
        id: `${file.webkitRelativePath || file.name}-${file.lastModified}`,
        file,
        objectName: getObjectNameFromFilePath(file.webkitRelativePath || ''),
        event: getEventNameFromFile(file.name),
        content: null,
        status: 'reading',
      }));

    if (newGmlFiles.length === 0) return;

    setFiles(prev => {
      const existingIds = new Set(prev.map(f => f.id));
      const uniqueNewFiles = newGmlFiles.filter(f => !existingIds.has(f.id));
      return [...prev, ...uniqueNewFiles];
    });

    for (const gmlFile of newGmlFiles) {
      try {
        const content = await readFileAsText(gmlFile.file);
        setFiles(prev => prev.map(f => f.id === gmlFile.id ? { ...f, content, status: 'ready' } : f));
      } catch (error) {
        console.error('Error reading file:', error);
        setFiles(prev => prev.map(f => f.id === gmlFile.id ? { ...f, status: 'error' } : f));
      }
    }
  }, []);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = event.target.files;
    if (!selectedFiles) return;
    processAndAddFiles(Array.from(selectedFiles));
    // Reset the input value to allow re-uploading the same folder/files
    event.target.value = '';
  };

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      // The browser provides a FileList with all files from the folder,
      // and each File object has its `webkitRelativePath` property set.
      // This is the same behavior as the file input with `webkitdirectory`.
      processAndAddFiles(Array.from(e.dataTransfer.files));
    }
  }, [processAndAddFiles]);
  
  const handleDrag = (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.type === "dragenter" || e.type === "dragover") {
          setDragActive(true);
      } else if (e.type === "dragleave") {
          setDragActive(false);
      }
  };

  const updateFileData = useCallback((id: string, field: 'objectName' | 'event', value: string) => {
    setFiles(prev => prev.map(f => f.id === id ? { ...f, [field]: value } : f));
  }, []);

  const removeFile = useCallback((id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id));
  }, []);

  const handleCompile = useCallback(() => {
    const compiled = files
      .filter(f => f.status === 'ready' && f.content)
      .map(f => {
        const objectName = f.objectName.trim() || 'N/A';
        const eventName = f.event.trim() || 'N/A';
        const header = [
          `//==================================================`,
          `// Object: ${objectName}`,
          `// Event: ${eventName}`,
          `// File: ${f.file.name}`,
          `//==================================================`
        ].join('\n');
        
        return `${header}\n\n${f.content}`;
      })
      .join('\n\n\n');
    setCompiledCode(compiled);
  }, [files]);
  
  const handleCopyToClipboard = useCallback(() => {
    if (!compiledCode) return;
    navigator.clipboard.writeText(compiledCode).then(() => {
      setCopyStatus('copied');
      setTimeout(() => setCopyStatus('idle'), 2000);
    });
  }, [compiledCode]);

  const hasFiles = files.length > 0;
  const isReadyToCompile = useMemo(() => files.some(f => f.status === 'ready'), [files]);

  return (
    <div className="min-h-screen bg-navy-dark flex flex-col">
      <header className="bg-indigo-dark/80 backdrop-blur-sm border-b border-violet sticky top-0 z-10">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
                <div className="flex items-center space-x-3">
                    <CodeIcon className="w-8 h-8 text-mauve" />
                    <h1 className="text-xl font-bold text-ivory">GML Code Compiler</h1>
                </div>
            </div>
        </div>
      </header>

      <main className="container mx-auto p-4 sm:p-6 lg:p-8 flex-grow">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Left Column: File Management */}
          <div className="flex flex-col space-y-6">
            <div 
              onDragEnter={handleDrag} 
              onDragLeave={handleDrag} 
              onDragOver={handleDrag} 
              onDrop={handleDrop}
              className={`bg-indigo-dark border-2 border-dashed border-violet rounded-lg p-6 text-center transition-colors ${dragActive ? 'border-sand bg-indigo-dark/90' : 'hover:border-mauve'}`}
            >
              <label htmlFor="file-upload" className="cursor-pointer flex flex-col items-center justify-center space-y-2 text-ivory/70 hover:text-sand transition-colors">
                <UploadIcon className="w-10 h-10" />
                <span className="font-semibold">Click to upload .gml files or select a folder</span>
                <span className="text-sm">or drag and drop files/folders</span>
              </label>
              <input 
                id="file-upload" 
                name="file-upload" 
                type="file" 
                className="sr-only" 
                multiple 
                accept=".gml"
                onChange={handleFileChange}
                // @ts-ignore
                webkitdirectory=""
              />
            </div>
            
            {hasFiles ? (
              <div className="space-y-4">
                {files.map(fileData => (
                  <FileCard 
                    key={fileData.id} 
                    fileData={fileData}
                    onUpdate={updateFileData}
                    onRemove={removeFile}
                  />
                ))}
              </div>
            ) : (
                <div className="text-center py-10">
                    <p className="text-ivory/50">No files uploaded yet.</p>
                </div>
            )}
          </div>
          
          {/* Right Column: Output */}
          <div className="flex flex-col space-y-4 lg:sticky lg:top-24 h-fit">
            <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-ivory">Compiled Output</h2>
                <div className="flex space-x-2">
                    <button 
                      onClick={handleCompile}
                      disabled={!isReadyToCompile}
                      className="px-4 py-2 text-sm font-semibold text-ivory bg-violet rounded-md hover:bg-mauve disabled:bg-indigo-dark disabled:text-ivory/50 disabled:cursor-not-allowed transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-navy-dark focus:ring-mauve"
                    >
                      Compile
                    </button>
                    <button
                        onClick={handleCopyToClipboard}
                        disabled={!compiledCode}
                        className="flex items-center justify-center px-4 py-2 text-sm font-semibold text-navy-dark bg-sand rounded-md hover:bg-ivory disabled:bg-indigo-dark disabled:text-ivory/50 disabled:cursor-not-allowed transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-navy-dark focus:ring-sand"
                    >
                        {copyStatus === 'idle' ? (
                            <><CopyIcon className="w-4 h-4 mr-2" /> Copy</>
                        ) : (
                            <><CheckIcon className="w-4 h-4 mr-2" /> Copied!</>
                        )}
                    </button>
                </div>
            </div>

            <textarea
              readOnly
              value={compiledCode}
              placeholder="Your compiled GML code will appear here..."
              className="w-full h-96 min-h-[24rem] lg:min-h-[calc(100vh-15rem)] bg-indigo-dark border border-violet rounded-lg p-4 font-mono text-sm text-ivory/90 focus:ring-2 focus:ring-mauve focus:border-mauve transition"
            />
          </div>
        </div>
      </main>
      <footer className="text-center py-6 mt-auto text-sm text-violet">
        Developed by <a href="https://github.com/luisfpatrocinio" target="_blank" rel="noopener noreferrer" className="font-semibold text-mauve hover:text-sand transition-colors">
            Luis Felipe Patrocinio
        </a>
      </footer>
    </div>
  );
};

export default App;