import pdfMake from 'pdfmake/build/pdfmake';
import pdfFonts from 'pdfmake/build/vfs_fonts';
import { TDocumentDefinitions, Content } from 'pdfmake/interfaces';
export interface QuizData {
  topic: string;
  difficulty: string;
  questions: {
    question: string;
    options: string[];
    correctAnswer: string;
    explanation: string;
  }[];
}

// Initialize fonts
(pdfMake as any).vfs = (pdfFonts as any).pdfMake ? (pdfFonts as any).pdfMake.vfs : (pdfFonts as any).vfs;

export function generateQuizPDF(quizData: QuizData) {
  const content: Content[] = [];

  // --- HALAMAN 1: SOAL KUIS ---
  
  // Header: Judul dan Detail Kuis beserta Logo
  content.push({
    columns: [
      {
        width: '*',
        stack: [
          {
            text: quizData.topic,
            style: 'header',
            margin: [0, 0, 0, 10],
          },
          {
            text: `Jumlah Soal: ${quizData.questions.length} | Tingkat Kesulitan: ${quizData.difficulty.toUpperCase()}`,
            style: 'subheader',
            margin: [0, 0, 0, 20],
          }
        ]
      },
      {
        width: 'auto',
        // SVG Logo Otak Ungu (Brain Circuit)
        svg: `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#A855F7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z"/>
          <path d="M9 13a4.5 4.5 0 0 0 3-4"/>
          <path d="M6.003 5.125A3 3 0 0 0 6.401 6.5"/>
          <path d="M3.477 10.896a4 4 0 0 1 .585-.396"/>
          <path d="M6 18a4 4 0 0 1-1.967-.516"/>
          <path d="M12 13h4"/>
          <path d="M12 18h6a2 2 0 0 1 2 2v1"/>
          <path d="M12 8h8"/>
          <path d="M16 8V5a2 2 0 0 1 2-2"/>
          <circle cx="16" cy="13" r="2"/>
          <circle cx="18" cy="3" r="2"/>
          <circle cx="20" cy="21" r="2"/>
          <circle cx="20" cy="8" r="2"/>
        </svg>`,
        margin: [10, 0, 0, 20],
      }
    ]
  } as any);

  // Render Soal dan Opsi
  quizData.questions.forEach((q, index) => {
    content.push({
      text: `${index + 1}. ${q.question}`,
      style: 'questionText',
      margin: [0, 10, 0, 5],
    });

    // Label opsi A, B, C, D
    const optionLabels = ['A', 'B', 'C', 'D', 'E'];
    
    q.options.forEach((opt, oIndex) => {
      // Hilangkan prefix seperti "A.", "B)", "a.", dll jika terbawa dari AI
      const cleanOpt = opt.replace(/^[a-eA-E][\.\)]\s*/, '');
      content.push({
        text: `${optionLabels[oIndex]}. ${cleanOpt}`,
        style: 'optionText',
        margin: [20, 2, 0, 2],
      });
    });

    content.push({ text: '', margin: [0, 0, 0, 10] }); // spacing
  });

  // --- HALAMAN TERAKHIR: KUNCI JAWABAN & PENJELASAN ---
  
  // Memaksa pindah ke halaman baru
  content.push({
    text: 'Kunci Jawaban dan Penjelasan',
    style: 'header',
    pageBreak: 'before',
    margin: [0, 0, 0, 20],
  });

  quizData.questions.forEach((q, index) => {
    content.push({
      text: `Soal ${index + 1}`,
      style: 'answerTitle',
      margin: [0, 10, 0, 2],
    });

    content.push({
      text: `Jawaban Benar: ${q.correctAnswer}`,
      style: 'correctAnswer',
      margin: [0, 0, 0, 4],
    });

    content.push({
      text: `Penjelasan:\n${q.explanation}`,
      style: 'explanationText',
      margin: [0, 0, 0, 15],
    });
  });

  // Definisi Dokumen
  const docDefinition: TDocumentDefinitions = {
    content: content,
    styles: {
      header: {
        fontSize: 22,
        bold: true,
        color: '#000000',
      },
      subheader: {
        fontSize: 12,
        bold: true,
        color: '#666666',
      },
      questionText: {
        fontSize: 12,
        bold: true,
        color: '#333333',
      },
      optionText: {
        fontSize: 11,
        color: '#000000',
      },
      answerTitle: {
        fontSize: 14,
        bold: true,
        color: '#000000',
      },
      correctAnswer: {
        fontSize: 12,
        bold: true,
        color: '#16a34a', // Hijau (neo-green style)
      },
      explanationText: {
        fontSize: 11,
        color: '#444444',
        italics: true,
      },
    },
    defaultStyle: {
      font: 'Roboto',
      fontSize: 11,
    },
    pageMargins: [40, 60, 40, 60],
  };

  // Buat dan Download PDF
  const filename = `Kuis_${quizData.topic.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.pdf`;
  pdfMake.createPdf(docDefinition).download(filename);
}
