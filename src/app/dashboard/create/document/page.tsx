'use client';

import { FileText, Loader2, Upload } from 'lucide-react';
import { useState, useRef } from 'react';
import { useToast } from '@/lib/toast-context';

export default function CreateDocumentPage() {
  const [file, setFile] = useState<File | null>(null);
  const [questionCount, setQuestionCount] = useState(5);
  const [difficulty, setDifficulty] = useState('sedang');
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { error: showError, info: showInfo } = useToast();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    try {
      setLoading(true);
      // Di tahap selanjutnya: 
      // 1. Upload file ke Firebase Storage
      // 2. Dapatkan URL
      // 3. Kirim URL ke API /api/generate-quiz
      
      console.log('File disiapkan:', file.name);
      showInfo('Sistem upload sedang dibangun. File ready: ' + file.name);
      
    } catch (error) {
      console.error(error);
      showError('Terjadi kesalahan saat memproses dokumen.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <h1 className="text-4xl font-black mb-2 uppercase flex items-center gap-3">
          <FileText className="text-neo-orange" size={40} />
          Upload Dokumen
        </h1>
        <p className="font-bold text-lg text-gray-700">Punya materi PDF/TXT? Upload aja, AI akan baca dan buat kuisnya!</p>
      </div>

      <form onSubmit={handleGenerate} className="neo-card bg-white space-y-6">
        
        {/* Upload Area */}
        <div 
          className="border-4 border-dashed border-black bg-neo-bg p-8 rounded-xl text-center cursor-pointer hover:bg-neo-yellow transition-colors"
          onClick={() => fileInputRef.current?.click()}
        >
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange}
            accept=".pdf,.txt,.docx" 
            className="hidden" 
          />
          
          {file ? (
            <div className="space-y-4">
              <FileText size={48} className="mx-auto text-neo-fg" />
              <p className="font-black text-xl">{file.name}</p>
              <p className="font-bold text-sm text-gray-600">Klik untuk mengganti file</p>
            </div>
          ) : (
            <div className="space-y-4">
              <Upload size={48} className="mx-auto text-neo-fg" />
              <p className="font-black text-xl">Klik untuk upload dokumen</p>
              <p className="font-bold text-sm text-gray-600">Format yang didukung: PDF, TXT, DOCX (Maks 5MB)</p>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="font-black text-lg block">Jumlah Soal</label>
            <select 
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="neo-input w-full cursor-pointer bg-white"
              disabled={loading}
            >
              <option value={5}>5 Soal</option>
              <option value={10}>10 Soal</option>
              <option value={15}>15 Soal</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="font-black text-lg block">Tingkat Kesulitan</label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="neo-input w-full cursor-pointer bg-white"
              disabled={loading}
            >
              <option value="mudah">Mudah</option>
              <option value="sedang">Sedang</option>
              <option value="sulit">Sulit</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading || !file}
          className="neo-button w-full bg-neo-green text-xl flex items-center justify-center gap-3 mt-8 py-4 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? (
            <>
              <Loader2 className="animate-spin" size={28} />
              Menganalisis Dokumen...
            </>
          ) : (
            <>
              <FileText size={28} />
              Ekstrak & Generate Kuis!
            </>
          )}
        </button>
      </form>
    </div>
  );
}
