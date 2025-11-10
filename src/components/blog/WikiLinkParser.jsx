import React from "react";
import { createPageUrl } from "@/utils";

// [[제목]] 형식의 위키 링크를 파싱하여 실제 링크로 변환
export function parseWikiLinks(content, allPosts) {
  if (!content) return content;
  
  const wikiLinkRegex = /\[\[([^\]]+)\]\]/g;
  
  return content.replace(wikiLinkRegex, (match, title) => {
    const linkedPost = allPosts.find(post => 
      post.title.toLowerCase() === title.toLowerCase()
    );
    
    if (linkedPost) {
      return `<a href="${createPageUrl("BlogPostDetail")}?slug=${linkedPost.slug}" class="wiki-link">${title}</a>`;
    } else {
      return `<span class="wiki-link-broken">${title}</span>`;
    }
  });
}

// 본문에서 참조하는 게시글 slug 목록 추출
export function extractLinkedSlugs(content, allPosts) {
  if (!content) return [];
  
  const wikiLinkRegex = /\[\[([^\]]+)\]\]/g;
  const linkedSlugs = [];
  let match;
  
  while ((match = wikiLinkRegex.exec(content)) !== null) {
    const title = match[1];
    const linkedPost = allPosts.find(post => 
      post.title.toLowerCase() === title.toLowerCase()
    );
    
    if (linkedPost && !linkedSlugs.includes(linkedPost.slug)) {
      linkedSlugs.push(linkedPost.slug);
    }
  }
  
  return linkedSlugs;
}

// 완전한 마크다운 to HTML 파서
function markdownToHtml(md) {
  if (!md) return '';
  
  let html = md;
  
  // 1. 코드 블록 보호 (```)
  const codeBlocks = [];
  html = html.replace(/```(\w*)\n([\s\S]*?)```/g, (match, lang, code) => {
    const id = `__CODE_BLOCK_${codeBlocks.length}__`;
    codeBlocks.push(`<pre><code>${escapeHtml(code)}</code></pre>`);
    return id;
  });
  
  // 2. 인라인 코드 보호 (`)
  const inlineCodes = [];
  html = html.replace(/`([^`]+)`/g, (match, code) => {
    const id = `__INLINE_CODE_${inlineCodes.length}__`;
    inlineCodes.push(`<code>${escapeHtml(code)}</code>`);
    return id;
  });
  
  // 3. 테이블 파싱
  html = parseTablesInContent(html);
  
  // 4. 제목
  html = html.replace(/^### (.+)$/gm, '<h3>$1</h3>');
  html = html.replace(/^## (.+)$/gm, '<h2>$1</h2>');
  html = html.replace(/^# (.+)$/gm, '<h1>$1</h1>');
  
  // 5. 구분선
  html = html.replace(/^---+$/gm, '<hr>');
  
  // 6. 굵은 글씨
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/__(.+?)__/g, '<strong>$1</strong>');
  
  // 7. 기울임
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');
  html = html.replace(/_(.+?)_/g, '<em>$1</em>');
  
  // 8. 이미지
  html = html.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1">');
  
  // 9. 링크
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
  
  // 10. 목록 파싱
  html = parseListsInContent(html);
  
  // 11. 인용구
  html = html.replace(/^> (.+)$/gm, '<blockquote>$1</blockquote>');
  
  // 12. 연속된 blockquote 합치기
  html = html.replace(/<\/blockquote>\n<blockquote>/g, '\n');
  
  // 13. 문단 처리
  const lines = html.split('\n');
  const processed = [];
  let inParagraph = false;
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    
    if (!line) {
      if (inParagraph) {
        processed.push('</p>');
        inParagraph = false;
      }
      continue;
    }
    
    // 블록 레벨 요소는 문단으로 감싸지 않음
    if (line.match(/^<(h[1-6]|hr|pre|table|ul|ol|li|blockquote|div)/)) {
      if (inParagraph) {
        processed.push('</p>');
        inParagraph = false;
      }
      processed.push(line);
    } else if (line.match(/^<\/(h[1-6]|hr|pre|table|ul|ol|li|blockquote|div)/)) {
      processed.push(line);
    } else {
      if (!inParagraph) {
        processed.push('<p>');
        inParagraph = true;
      }
      processed.push(line + '<br>');
    }
  }
  
  if (inParagraph) {
    processed.push('</p>');
  }
  
  html = processed.join('\n');
  
  // 14. 불필요한 br 제거
  html = html.replace(/<br>\n<\/(p|blockquote)>/g, '</$1>');
  
  // 15. 코드 블록 복원
  codeBlocks.forEach((code, i) => {
    html = html.replace(`__CODE_BLOCK_${i}__`, code);
  });
  
  // 16. 인라인 코드 복원
  inlineCodes.forEach((code, i) => {
    html = html.replace(`__INLINE_CODE_${i}__`, code);
  });
  
  return html;
}

function parseTablesInContent(content) {
  const lines = content.split('\n');
  const result = [];
  let i = 0;
  
  while (i < lines.length) {
    const line = lines[i];
    
    // 테이블 헤더 감지
    if (line.trim().startsWith('|') && line.trim().endsWith('|')) {
      const nextLine = lines[i + 1];
      
      // 구분선 확인 (|:---|:---:|---:|)
      if (nextLine && /^\s*\|[\s\-:|]+\|\s*$/.test(nextLine)) {
        const tableLines = [line, nextLine];
        i += 2;
        
        // 본문 행 수집
        while (i < lines.length && lines[i].trim().startsWith('|') && lines[i].trim().endsWith('|')) {
          tableLines.push(lines[i]);
          i++;
        }
        
        result.push(buildHtmlTable(tableLines));
        continue;
      }
    }
    
    result.push(line);
    i++;
  }
  
  return result.join('\n');
}

function buildHtmlTable(tableLines) {
  if (tableLines.length < 2) return tableLines.join('\n');
  
  const headerLine = tableLines[0];
  const separatorLine = tableLines[1];
  const bodyLines = tableLines.slice(2);
  
  // 헤더 파싱
  const headers = headerLine.split('|').slice(1, -1).map(h => h.trim());
  
  // 정렬 파싱
  const alignments = separatorLine.split('|').slice(1, -1).map(sep => {
    const s = sep.trim();
    if (s.startsWith(':') && s.endsWith(':')) return 'center';
    if (s.endsWith(':')) return 'right';
    return 'left';
  });
  
  let html = '<table>\n<thead>\n<tr>\n';
  headers.forEach((h, idx) => {
    html += `<th style="text-align:${alignments[idx]}">${h}</th>\n`;
  });
  html += '</tr>\n</thead>\n<tbody>\n';
  
  bodyLines.forEach(line => {
    const cells = line.split('|').slice(1, -1).map(c => c.trim());
    html += '<tr>\n';
    cells.forEach((cell, idx) => {
      html += `<td style="text-align:${alignments[idx]}">${cell}</td>\n`;
    });
    html += '</tr>\n';
  });
  
  html += '</tbody>\n</table>';
  return html;
}

function parseListsInContent(content) {
  const lines = content.split('\n');
  const result = [];
  let inList = null;
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const ulMatch = line.match(/^(\s*)[-*+]\s+(.+)$/);
    const olMatch = line.match(/^(\s*)\d+\.\s+(.+)$/);
    
    if (ulMatch) {
      if (inList !== 'ul') {
        if (inList) result.push(`</${inList}>`);
        result.push('<ul>');
        inList = 'ul';
      }
      result.push(`<li>${ulMatch[2]}</li>`);
    } else if (olMatch) {
      if (inList !== 'ol') {
        if (inList) result.push(`</${inList}>`);
        result.push('<ol>');
        inList = 'ol';
      }
      result.push(`<li>${olMatch[2]}</li>`);
    } else {
      if (inList) {
        result.push(`</${inList}>`);
        inList = null;
      }
      result.push(line);
    }
  }
  
  if (inList) {
    result.push(`</${inList}>`);
  }
  
  return result.join('\n');
}

function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// 각주 처리
function processFootnotes(content) {
  if (!content) return { content, footnotes: [] };
  
  const footnoteDefinitions = {};
  const lines = content.split('\n');
  const contentLines = [];
  
  for (const line of lines) {
    const match = line.match(/^\[\^(\w+)\]:\s*(.+)$/);
    if (match) {
      footnoteDefinitions[match[1]] = match[2].trim();
    } else {
      contentLines.push(line);
    }
  }
  
  let processedContent = contentLines.join('\n');
  const usedFootnotes = [];
  const footnoteRefRegex = /\[\^(\w+)\]/g;
  let refMatch;
  
  while ((refMatch = footnoteRefRegex.exec(processedContent)) !== null) {
    const id = refMatch[1];
    if (footnoteDefinitions[id] && !usedFootnotes.includes(id)) {
      usedFootnotes.push(id);
    }
  }
  
  const footnoteMap = {};
  usedFootnotes.forEach((id, index) => {
    footnoteMap[id] = index + 1;
  });
  
  processedContent = processedContent.replace(/\[\^(\w+)\]/g, (match, id) => {
    if (footnoteMap[id]) {
      return `<sup class="fn-ref" id="fnref-${id}" data-fn="${id}">${footnoteMap[id]}</sup>`;
    }
    return match;
  });
  
  return {
    content: processedContent,
    footnotes: usedFootnotes.map(id => ({
      id,
      number: footnoteMap[id],
      text: footnoteDefinitions[id]
    }))
  };
}

export default function WikiMarkdown({ content, allPosts = [] }) {
  const { content: contentWithoutFootnotes, footnotes } = processFootnotes(content);
  const contentWithLinks = parseWikiLinks(contentWithoutFootnotes, allPosts);
  const html = markdownToHtml(contentWithLinks);
  
  React.useEffect(() => {
    document.querySelectorAll('.fn-ref').forEach(el => {
      el.onclick = () => {
        const fnId = el.getAttribute('data-fn');
        document.getElementById(`fn-${fnId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      };
    });
  }, [html]);
  
  return (
    <div className="wiki-content">
      <style>{`
        .wiki-content {
          color: #2B2B2B;
          font-size: 18px;
          line-height: 1.8;
        }
        .wiki-content h1 {
          font-size: 2em;
          font-weight: 800;
          margin: 2em 0 0.8em;
          border-bottom: 2px solid #E5E5E5;
          padding-bottom: 0.3em;
        }
        .wiki-content h2 {
          font-size: 1.6em;
          font-weight: 700;
          margin: 2em 0 0.8em;
        }
        .wiki-content h3 {
          font-size: 1.3em;
          font-weight: 600;
          margin: 1.6em 0 0.6em;
        }
        .wiki-content p {
          margin: 1.5em 0;
        }
        .wiki-content a, .wiki-content .wiki-link {
          color: #6E9C83;
          text-decoration: underline;
          font-weight: 500;
        }
        .wiki-content a:hover, .wiki-content .wiki-link:hover {
          opacity: 0.7;
        }
        .wiki-content .wiki-link-broken {
          color: #D9A4AD;
          font-weight: 500;
        }
        .wiki-content strong {
          font-weight: 700;
        }
        .wiki-content em {
          font-style: italic;
        }
        .wiki-content code {
          background: #FEFDFB;
          padding: 0.2em 0.5em;
          border-radius: 0.3em;
          font-size: 0.9em;
          font-family: 'Consolas', 'Monaco', monospace;
          color: #6E9C83;
          border: 1px solid #E5E5E5;
        }
        .wiki-content pre {
          background: #FEFDFB;
          padding: 1.5em;
          border-radius: 0.5em;
          overflow-x: auto;
          border: 1px solid #E5E5E5;
          margin: 2em 0;
        }
        .wiki-content pre code {
          background: transparent;
          padding: 0;
          color: #2B2B2B;
          border: none;
        }
        .wiki-content ul {
          margin: 1.5em 0;
          padding-left: 2em;
          list-style: disc;
        }
        .wiki-content ol {
          margin: 1.5em 0;
          padding-left: 2em;
          list-style: decimal;
        }
        .wiki-content li {
          margin: 0.5em 0;
        }
        .wiki-content blockquote {
          border-left: 4px solid #6E9C83;
          margin: 2em 0;
          padding: 1em 1.5em;
          background: #FEFDFB;
          border-radius: 0 0.5em 0.5em 0;
          color: #7A7070;
          font-style: italic;
        }
        .wiki-content img {
          max-width: 100%;
          height: auto;
          border-radius: 0.5em;
          margin: 2.5em auto;
          display: block;
        }
        .wiki-content table {
          width: 100%;
          border-collapse: collapse;
          margin: 2em 0;
          border: 2px solid #E5E5E5;
          border-radius: 0.5em;
          overflow: hidden;
        }
        .wiki-content thead {
          background: #F5F5F5;
        }
        .wiki-content th {
          padding: 0.75em 1em;
          font-weight: 600;
          border: 1px solid #E5E5E5;
        }
        .wiki-content td {
          padding: 0.75em 1em;
          border: 1px solid #E5E5E5;
        }
        .wiki-content tbody tr:nth-child(even) {
          background: #FCFCFC;
        }
        .wiki-content tbody tr:hover {
          background: #F9F7F5;
        }
        .wiki-content hr {
          border: 0;
          border-top: 2px solid #E5E5E5;
          margin: 3em 0;
        }
        .wiki-content .fn-ref {
          color: #6E9C83;
          cursor: pointer;
          font-weight: 600;
          font-size: 0.75em;
          vertical-align: super;
          text-decoration: none;
        }
        .wiki-content .fn-ref:hover {
          opacity: 0.7;
        }
        .footnotes-section {
          margin-top: 3em;
          padding-top: 1.5em;
          border-top: 2px solid #E5E5E5;
        }
        .footnotes-list {
          list-style: decimal;
          padding-left: 2em;
          font-size: 0.9em;
          color: #7A7070;
        }
        .fn-back {
          margin-left: 0.5em;
          color: #6E9C83;
          cursor: pointer;
          font-weight: 600;
        }
        .fn-back:hover {
          opacity: 0.7;
        }
      `}</style>
      
      <div dangerouslySetInnerHTML={{ __html: html }} />
      
      {footnotes.length > 0 && (
        <div className="footnotes-section">
          <ol className="footnotes-list">
            {footnotes.map(({ id, number, text }) => (
              <li key={id} id={`fn-${id}`}>
                {text}
                <a
                  className="fn-back"
                  onClick={() => {
                    document.getElementById(`fnref-${id}`)?.scrollIntoView({ 
                      behavior: 'smooth', 
                      block: 'center' 
                    });
                  }}
                >
                  ↩
                </a>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}