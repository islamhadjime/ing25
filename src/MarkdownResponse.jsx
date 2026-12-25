import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
const components = {
  a: ({node, ...props}) => <a {...props} target="_blank" rel="noopener noreferrer"/>,
  table: ({node, ...props}) => <div className="markdown-table-scroll" tabIndex={0} role="region" aria-label="Таблица"><table {...props}/></div>,
  img: ({alt}) => <span className="markdown-image-note">{alt || 'Изображение не загружается автоматически'}</span>
};
export default function MarkdownResponse({content,animate}) {
  return <div className={'markdown-body' + (animate ? ' markdown-reveal' : '')}>
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={components} skipHtml>{content}</ReactMarkdown>
  </div>;
}
