
export interface GmlFile {
  id: string;
  file: File;
  objectName: string;
  event: string;
  content: string | null;
  status: 'reading' | 'ready' | 'error';
}
