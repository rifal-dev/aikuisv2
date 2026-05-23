import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { a11yDark } from 'react-syntax-highlighter/dist/cjs/styles/prism';

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

export default function MarkdownRenderer({ content, className = '' }: MarkdownRendererProps) {
  return (
    <div className={`markdown-body ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          // Pre formatted block
          pre({ children, ...props }) {
            // Pass a flag to the child `code` to indicate it's a block
            if (React.isValidElement(children)) {
              return (
                <div className="relative my-4 rounded-xl overflow-hidden border-4 border-black shadow-[4px_4px_0px_#000]">
                  <div className="bg-neo-blue border-b-4 border-black px-4 py-2 flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-neo-pink border-2 border-black" />
                    <div className="w-3 h-3 rounded-full bg-neo-yellow border-2 border-black" />
                    <div className="w-3 h-3 rounded-full bg-neo-green border-2 border-black" />
                  </div>
                  <pre className="p-4 bg-[#1C1C1C] text-white font-mono text-sm overflow-x-auto m-0" {...props}>
                    {React.cloneElement(children as any, { isBlock: true })}
                  </pre>
                </div>
              );
            }
            return <pre {...props}>{children}</pre>;
          },
          
          // Code Blocks and Inline Code
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          code({ className, children, isBlock, ...props }: any) {
            const match = /language-(\w+)/.exec(className || '');

            // Block code with language
            if (match && isBlock) {
              return (
                <SyntaxHighlighter
                  style={a11yDark}
                  language={match[1]}
                  PreTag="div"
                  customStyle={{
                    margin: 0,
                    padding: 0,
                    background: 'transparent',
                    fontSize: '0.875rem',
                  }}
                  {...props}
                >
                  {String(children).replace(/\n$/, '')}
                </SyntaxHighlighter>
              );
            }
            
            // Block code without language
            if (isBlock) {
              return <code {...props}>{children}</code>;
            }

            // Inline code
            return (
              <code className="bg-neo-yellow/30 text-neo-purple font-black px-1.5 py-0.5 rounded border-2 border-black/20 text-xs sm:text-sm" {...props}>
                {children}
              </code>
            );
          },
          
          // Tables
          table({ children, ...props }) {
            return (
              <div className="overflow-x-auto my-6 rounded-xl border-4 border-black shadow-[4px_4px_0px_#000]">
                <table className="w-full text-left border-collapse bg-white" {...props}>
                  {children}
                </table>
              </div>
            );
          },
          thead({ children, ...props }) {
            return <thead className="bg-neo-yellow text-black border-b-4 border-black" {...props}>{children}</thead>;
          },
          th({ children, ...props }) {
            return <th className="p-3 font-black text-sm uppercase tracking-wider border-r-4 border-black last:border-r-0" {...props}>{children}</th>;
          },
          td({ children, ...props }) {
            return <td className="p-3 font-bold text-sm border-r-4 border-b-4 border-black/10 last:border-r-0" {...props}>{children}</td>;
          },
          
          // Links
          a({ children, href, ...props }) {
            return (
              <a href={href} className="text-neo-blue font-black underline decoration-2 hover:text-blue-700 transition-colors" target="_blank" rel="noopener noreferrer" {...props}>
                {children}
              </a>
            );
          },
          
          // Lists
          ul({ children, ...props }) {
            return <ul className="list-disc list-inside space-y-1 my-4 ml-2 font-medium" {...props}>{children}</ul>;
          },
          ol({ children, ...props }) {
            return <ol className="list-decimal list-inside space-y-1 my-4 ml-2 font-medium" {...props}>{children}</ol>;
          },
          li({ children, ...props }) {
            return <li className="marker:text-neo-purple marker:font-black" {...props}>{children}</li>;
          },
          
          // Headings
          h1({ children, ...props }) {
            return <h1 className="text-2xl font-black mb-4 mt-6 uppercase" {...props}>{children}</h1>;
          },
          h2({ children, ...props }) {
            return <h2 className="text-xl font-black mb-3 mt-5" {...props}>{children}</h2>;
          },
          h3({ children, ...props }) {
            return <h3 className="text-lg font-bold mb-2 mt-4" {...props}>{children}</h3>;
          },
          
          // Paragraphs
          p({ children, ...props }) {
            return <p className="mb-4 last:mb-0 leading-relaxed whitespace-pre-wrap" {...props}>{children}</p>;
          },
          
          // Blockquotes
          blockquote({ children, ...props }) {
            return (
              <blockquote className="border-l-8 border-neo-pink bg-neo-pink/10 p-4 rounded-r-xl my-4 font-bold text-gray-800 italic" {...props}>
                {children}
              </blockquote>
            );
          }
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
