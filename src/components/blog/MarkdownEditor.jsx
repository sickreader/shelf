import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import PropTypes from "prop-types";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Eye,
  Edit3,
  Minus,
  Table as TableIcon,
  FileText,
  HelpCircle,
  Loader2,
} from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import WikiMarkdown from "./WikiLinkParser";
import { base44 } from "@/api/base44Client";
// Tiptap 관련 import
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import HorizontalRule from "@tiptap/extension-horizontal-rule";
import { Table as TiptapTable } from "@tiptap/extension-table";
import TableRow from "@tiptap/extension-table-row";
import TableCell from "@tiptap/extension-table-cell";
import TableHeader from "@tiptap/extension-table-header";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import Placeholder from "@tiptap/extension-placeholder";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import { createLowlight, common } from "lowlight";
import js from "highlight.js/lib/languages/javascript";
import ts from "highlight.js/lib/languages/typescript";
import py from "highlight.js/lib/languages/python";
import bash from "highlight.js/lib/languages/bash";
import json from "highlight.js/lib/languages/json";
import css from "highlight.js/lib/languages/css";
import xml from "highlight.js/lib/languages/xml"; // html
import mdLang from "highlight.js/lib/languages/markdown";
const lowlight = createLowlight({
  ...common,
  javascript: js,
  typescript: ts,
  python: py,
  bash,
  json,
  css,
  xml,
  markdown: mdLang,
});
import { Markdown } from "tiptap-markdown";
import MarkdownIt from "markdown-it";
import taskLists from "markdown-it-task-lists";
const md = new MarkdownIt({ html: true, linkify: true, breaks: true }).use(
  taskLists
);

export default function MarkdownEditor({ value, onChange, allPosts = [] }) {
  const [activeTab, setActiveTab] = useState("edit");
  const [smartQuotes, setSmartQuotes] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const textareaRef = useRef(null); // fallback 용
  const [editorFailed, setEditorFailed] = useState(false);

  const OPEN_DOUBLE_QUOTE = String.fromCharCode(8220);
  const CLOSE_DOUBLE_QUOTE = String.fromCharCode(8221);
  const OPEN_SINGLE_QUOTE = String.fromCharCode(8216);
  const CLOSE_SINGLE_QUOTE = String.fromCharCode(8217);

  // 공용 삽입 유틸 (Tiptap 사용시 명령 체인, 실패시 textarea)
  const insertAtCursor = useCallback(
    (text) => {
      if (editor && !editorFailed) {
        editor.chain().focus().insertContent(text).run();
        return;
      }
      const textarea = textareaRef.current;
      if (!textarea) return;
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const before = value.substring(0, start);
      const after = value.substring(end);
      const newValue = before + text + after;
      onChange(newValue);
      setTimeout(() => {
        textarea.focus();
        const newCursorPos = start + text.length;
        textarea.setSelectionRange(newCursorPos, newCursorPos);
      }, 0);
    },
    [editor, editorFailed, value, onChange]
  );

  const insertHorizontalRule = () => {
    if (editor && !editorFailed) {
      editor.chain().focus().setHorizontalRule().run();
    } else {
      insertAtCursor("\n\n---\n\n");
    }
  };

  const insertTableTemplate = () => {
    if (editor && !editorFailed) {
      editor
        .chain()
        .focus()
        .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
        .run();
    } else {
      const tableTemplate = `\n| 헤더1 | 헤더2 | 헤더3 |\n|:---|:---:|---:|\n| 왼쪽 정렬 | 가운데 정렬 | 오른쪽 정렬 |\n| 내용1 | 내용2 | 내용3 |\n`;
      insertAtCursor(tableTemplate);
    }
  };

  const insertFootnoteTemplate = () => {
    const footnoteTemplate = `본문에 각주 참조[^1]를 추가합니다.\n\n[^1]: 여기에 각주 내용을 작성하세요.`;
    insertAtCursor("\n\n" + footnoteTemplate + "\n\n");
  };

  // Tiptap 에디터 초기화 (메모이즈)
  const extensions = useMemo(
    () => [
      StarterKit.configure({
        codeBlock: false, // CodeBlockLowlight로 대체
      }),
      CodeBlockLowlight.configure({ lowlight }),
      Link.configure({ openOnClick: false }),
      Image,
      HorizontalRule,
      TiptapTable.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      TaskList,
      TaskItem,
      Placeholder.configure({ placeholder: "마크다운을 작성하세요..." }),
      Markdown.configure({
        html: true,
        linkify: true,
        breaks: true,
        transformCopiedText: true,
        transformPastedText: true,
        tightLists: true,
      }),
    ],
    []
  );

  const editor = useEditor({
    extensions,
    autofocus: false,
    editable: true,
    content: value ? md.render(value) : "",
    onUpdate: ({ editor }) => {
      const nextMarkdown =
        editor.storage.markdown?.getMarkdown?.() ?? editor.getText();
      if (nextMarkdown !== value) {
        onChange(nextMarkdown);
      }
    },
    onCreate: () => {
      // 성공적으로 생성됨 (추가 로직 없음)
    },
  });

  // 외부 value 변경시 동기화 (예: 폼 리셋)
  useEffect(() => {
    if (!editor || editorFailed) return;
    const currentMd =
      editor.storage.markdown?.getMarkdown?.() ?? editor.getText();
    if (value !== currentMd) {
      // 업데이트 필요
      try {
        editor.commands.setContent(value ? md.render(value) : "");
      } catch (e) {
        console.warn("외부 value 적용 실패, plain HTML 사용", e);
        editor.commands.setContent(value || "");
      }
    }
  }, [value, editor, editorFailed]);

  // 에디터 실패 감지 (간단한 timeout 체크)
  useEffect(() => {
    const t = setTimeout(() => {
      if (!editor) {
        setEditorFailed(true);
      }
    }, 2000);
    return () => clearTimeout(t);
  }, [editor]);

  const handlePaste = useCallback(
    async (e) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.type.indexOf("image") !== -1) {
          e.preventDefault();
          const file = item.getAsFile();
          if (!file) continue;
          setIsUploading(true);
          try {
            const { file_url } = await base44.integrations.Core.UploadFile({
              file,
            });
            if (editor && !editorFailed) {
              editor
                .chain()
                .focus()
                .setImage({ src: file_url, alt: "이미지" })
                .run();
            } else {
              const markdownImage = `![이미지](${file_url})`;
              insertAtCursor("\n" + markdownImage + "\n");
            }
          } catch (error) {
            console.error("Image upload failed:", error);
            alert("이미지 업로드에 실패했습니다.");
          } finally {
            setIsUploading(false);
          }
          break;
        }
      }
    },
    [editor, editorFailed, insertAtCursor]
  );

  const handleSmartQuotes = useCallback(
    (e) => {
      if (!smartQuotes) return;
      if (e.key !== '"' && e.key !== "'") return;
      const isEditor = editor && !editorFailed;

      // 코드(인라인/블럭) 내에서는 스마트 따옴표 비활성화
      if (
        isEditor &&
        (editor.isActive("code") || editor.isActive("codeBlock"))
      ) {
        return;
      }

      const getBefore = () => {
        if (isEditor) {
          const { from } = editor.state.selection;
          return editor.state.doc.textBetween(0, from, "\n");
        } else {
          const textarea = textareaRef.current;
          if (!textarea) return "";
          const start = textarea.selectionStart;
          return value.substring(0, start);
        }
      };
      const before = getBefore();

      // 백슬래시로 일반 따옴표 강제 입력
      if (before.endsWith("\\")) {
        e.preventDefault();
        const ascii = e.key; // ' 또는 "
        if (isEditor) editor.chain().focus().insertContent(ascii).run();
        else insertAtCursor(ascii);
        return;
      }

      const lastChar = before.slice(-1);
      const isAfterSpace =
        lastChar === "" ||
        lastChar === " " ||
        lastChar === "\n" ||
        lastChar === "\t";

      if (e.key === '"') {
        e.preventDefault();
        const quote =
          isAfterSpace || ["(", "["].includes(lastChar)
            ? OPEN_DOUBLE_QUOTE
            : CLOSE_DOUBLE_QUOTE;
        if (isEditor) editor.chain().focus().insertContent(quote).run();
        else insertAtCursor(quote);
      } else if (e.key === "'") {
        e.preventDefault();
        const quote =
          isAfterSpace || ["(", "["].includes(lastChar)
            ? OPEN_SINGLE_QUOTE
            : CLOSE_SINGLE_QUOTE;
        if (isEditor) editor.chain().focus().insertContent(quote).run();
        else insertAtCursor(quote);
      }
    },
    [
      smartQuotes,
      editor,
      editorFailed,
      value,
      insertAtCursor,
      OPEN_DOUBLE_QUOTE,
      CLOSE_DOUBLE_QUOTE,
      OPEN_SINGLE_QUOTE,
      CLOSE_SINGLE_QUOTE,
    ]
  );

  return (
    <div className="space-y-3">
      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        className="w-full"
      >
        <div className="flex items-center justify-between mb-3">
          <TabsList
            className="grid grid-cols-2 p-1"
            style={{ backgroundColor: "#EFEAE6" }}
          >
            <TabsTrigger
              value="edit"
              className="flex items-center gap-2 data-[state=active]:shadow-sm data-[state=active]:font-semibold"
              style={{
                backgroundColor: activeTab === "edit" ? "white" : "transparent",
                color: activeTab === "edit" ? "#6E9C83" : "#7A7070",
              }}
            >
              <Edit3 className="w-4 h-4" />
              편집
            </TabsTrigger>
            <TabsTrigger
              value="preview"
              className="flex items-center gap-2 data-[state=active]:shadow-sm data-[state=active]:font-semibold"
              style={{
                backgroundColor:
                  activeTab === "preview" ? "white" : "transparent",
                color: activeTab === "preview" ? "#6E9C83" : "#7A7070",
              }}
            >
              <Eye className="w-4 h-4" />
              미리보기
            </TabsTrigger>
          </TabsList>

          <div className="flex items-center gap-2">
            <div
              className="flex items-center gap-2 px-3 py-1 rounded-lg"
              style={{
                backgroundColor: "#EFEAE6",
                border: "1px solid #CFC7C3",
              }}
            >
              <Switch
                id="smart-quotes"
                checked={smartQuotes}
                onCheckedChange={setSmartQuotes}
                className="data-[state=checked]:bg-purple-600"
              />
              <Label
                htmlFor="smart-quotes"
                className="text-xs font-medium cursor-pointer whitespace-nowrap"
                style={{ color: "#2B2B2B" }}
              >
                스마트 따옴표
              </Label>
            </div>

            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  style={{ borderColor: "#CFC7C3", color: "#7A7070" }}
                >
                  <HelpCircle className="w-4 h-4 mr-2" />
                  가이드
                </Button>
              </PopoverTrigger>
              <PopoverContent
                className="w-96 max-h-96 overflow-y-auto"
                align="end"
              >
                <div className="space-y-4">
                  <div>
                    <h4
                      className="font-semibold mb-2"
                      style={{ color: "#BFB0BD" }}
                    >
                      🖼️ 이미지 붙여넣기
                    </h4>
                    <div
                      className="text-sm"
                      style={{ color: "#2B2B2B" }}
                    >
                      <p className="mb-2">
                        클립보드에서 직접 이미지 붙여넣기 가능
                      </p>
                      <ul
                        className="text-xs space-y-1"
                        style={{ color: "#7A7070" }}
                      >
                        <li>
                          • 에디터에서{" "}
                          <kbd
                            className="px-1 py-0.5 rounded text-xs"
                            style={{ backgroundColor: "#EFEAE6" }}
                          >
                            Ctrl+V
                          </kbd>{" "}
                          (Mac: Cmd+V)
                        </li>
                        <li>• 자동으로 업로드되고 마크다운으로 삽입됩니다</li>
                      </ul>
                    </div>
                  </div>

                  <div
                    className="border-t pt-3"
                    style={{ borderColor: "#CFC7C3" }}
                  >
                    <h4
                      className="font-semibold mb-2"
                      style={{ color: "#BFB0BD" }}
                    >
                      🔗 위키링크 (상호참조)
                    </h4>
                    <div
                      className="text-sm"
                      style={{ color: "#2B2B2B" }}
                    >
                      <pre
                        className="p-2 rounded text-xs overflow-x-auto"
                        style={{ backgroundColor: "#EFEAE6" }}
                      >
                        {`[[다른 게시글 제목]]`}
                      </pre>
                      <p
                        className="mt-2 text-xs"
                        style={{ color: "#7A7070" }}
                      >
                        다른 게시글과 연결됩니다. 제목이 정확히 일치해야 합니다.
                        <br />
                        연결된 글은 자동으로 이 글을 참조한 글 섹션에
                        표시됩니다.
                      </p>
                    </div>
                  </div>

                  <div
                    className="border-t pt-3"
                    style={{ borderColor: "#CFC7C3" }}
                  >
                    <h4
                      className="font-semibold mb-2"
                      style={{ color: "#BFB0BD" }}
                    >
                      📝 스마트 따옴표
                    </h4>
                    <div
                      className="text-sm"
                      style={{ color: "#2B2B2B" }}
                    >
                      <p className="mb-2">
                        토글을 켜면 자동으로 예쁜 따옴표로 변환됩니다
                      </p>
                      <ul
                        className="text-xs space-y-1"
                        style={{ color: "#7A7070" }}
                      >
                        <li>• 대화문에 곡선형 따옴표 자동 적용</li>
                        <li>• 코드 블록 안에서는 일반 따옴표 유지</li>
                        <li>• 백슬래시로 일반 따옴표 강제 입력</li>
                      </ul>
                    </div>
                  </div>

                  <div
                    className="border-t pt-3"
                    style={{ borderColor: "#CFC7C3" }}
                  >
                    <h4
                      className="font-semibold mb-2"
                      style={{ color: "#6E9C83" }}
                    >
                      📝 기본 문법
                    </h4>
                    <div
                      className="text-sm space-y-1"
                      style={{ color: "#2B2B2B" }}
                    >
                      <p>
                        <code
                          className="px-1 rounded"
                          style={{ backgroundColor: "#EFEAE6" }}
                        >
                          # 제목1
                        </code>{" "}
                        - 큰 제목
                      </p>
                      <p>
                        <code
                          className="px-1 rounded"
                          style={{ backgroundColor: "#EFEAE6" }}
                        >
                          ## 제목2
                        </code>{" "}
                        - 중간 제목
                      </p>
                      <p>
                        <code
                          className="px-1 rounded"
                          style={{ backgroundColor: "#EFEAE6" }}
                        >
                          **굵게**
                        </code>{" "}
                        - 굵은 글씨
                      </p>
                      <p>
                        <code
                          className="px-1 rounded"
                          style={{ backgroundColor: "#EFEAE6" }}
                        >
                          *기울임*
                        </code>{" "}
                        - 기울임체
                      </p>
                      <p>
                        <code
                          className="px-1 rounded"
                          style={{ backgroundColor: "#EFEAE6" }}
                        >
                          `코드`
                        </code>{" "}
                        - 인라인 코드
                      </p>
                      <p>
                        <code
                          className="px-1 rounded"
                          style={{ backgroundColor: "#EFEAE6" }}
                        >
                          [링크](URL)
                        </code>{" "}
                        - 링크
                      </p>
                      <p>
                        <code
                          className="px-1 rounded"
                          style={{ backgroundColor: "#EFEAE6" }}
                        >
                          ![이미지](URL)
                        </code>{" "}
                        - 이미지
                      </p>
                    </div>
                  </div>

                  <div
                    className="border-t pt-3"
                    style={{ borderColor: "#CFC7C3" }}
                  >
                    <h4
                      className="font-semibold mb-2"
                      style={{ color: "#6E9C83" }}
                    >
                      📊 테이블
                    </h4>
                    <div
                      className="text-sm"
                      style={{ color: "#2B2B2B" }}
                    >
                      <pre
                        className="p-2 rounded text-xs overflow-x-auto"
                        style={{ backgroundColor: "#EFEAE6" }}
                      >
                        {`| 헤더1 | 헤더2 | 헤더3 |
|:---|:---:|---:|
| 왼쪽 | 중앙 | 오른쪽 |`}
                      </pre>
                    </div>
                  </div>

                  <div
                    className="border-t pt-3"
                    style={{ borderColor: "#CFC7C3" }}
                  >
                    <h4
                      className="font-semibold mb-2"
                      style={{ color: "#6E9C83" }}
                    >
                      📌 각주
                    </h4>
                    <div
                      className="text-sm"
                      style={{ color: "#2B2B2B" }}
                    >
                      <pre
                        className="p-2 rounded text-xs overflow-x-auto"
                        style={{ backgroundColor: "#EFEAE6" }}
                      >
                        {`본문에 각주[^1]를 추가

[^1]: 각주 내용`}
                      </pre>
                    </div>
                  </div>
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </div>

        <TabsContent
          value="edit"
          className="mt-4"
        >
          <div
            className="flex flex-wrap gap-2 mb-3 p-3 rounded-lg"
            style={{ backgroundColor: "#EFEAE6", border: "1px solid #CFC7C3" }}
          >
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={insertHorizontalRule}
              style={{ borderColor: "#CFC7C3", color: "#7A7070" }}
            >
              <Minus className="w-4 h-4 mr-2" />
              구분선
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={insertTableTemplate}
              style={{ borderColor: "#BACDD1", color: "#7A7070" }}
            >
              <TableIcon className="w-4 h-4 mr-2" />
              테이블 템플릿
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={insertFootnoteTemplate}
              style={{ borderColor: "#BFB0BD", color: "#7A7070" }}
            >
              <FileText className="w-4 h-4 mr-2" />
              각주 템플릿
            </Button>
          </div>
          <div className="relative">
            {isUploading && (
              <div className="absolute inset-0 bg-white/80 backdrop-blur-sm z-10 flex items-center justify-center rounded-lg">
                <div
                  className="flex items-center gap-2 px-4 py-2 rounded-lg shadow-lg"
                  style={{ backgroundColor: "#6E9C83", color: "white" }}
                >
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span className="font-medium">이미지 업로드 중...</span>
                </div>
              </div>
            )}
            {(!editor || editorFailed) && (
              <textarea
                ref={textareaRef}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onKeyDown={handleSmartQuotes}
                onPaste={handlePaste}
                className="w-full min-h-[400px] p-4 border-2 rounded-lg focus:outline-none focus:ring-2 resize-y font-mono text-base leading-relaxed"
                style={{
                  borderColor: "#CFC7C3",
                  backgroundColor: "white",
                  color: "#2B2B2B",
                }}
                placeholder="마크다운으로 작성하세요... (이미지 복사-붙여넣기 가능)"
              />
            )}
            {editor && !editorFailed && (
              <div
                onKeyDown={handleSmartQuotes}
                onPaste={handlePaste}
                className="tiptap-wrapper border-2 rounded-lg p-4 min-h-[400px] focus-within:ring-2"
                style={{
                  borderColor: "#CFC7C3",
                  backgroundColor: "white",
                  color: "#2B2B2B",
                }}
              >
                <EditorContent
                  editor={editor}
                  className="prose max-w-none"
                />
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent
          value="preview"
          className="mt-4"
        >
          <Card
            className="min-h-[400px] p-6 border-2"
            style={{ backgroundColor: "white", borderColor: "#CFC7C3" }}
          >
            {value ? (
              <WikiMarkdown
                content={value}
                allPosts={allPosts}
              />
            ) : (
              <p
                className="italic"
                style={{ color: "#7A7070" }}
              >
                미리보기가 여기에 표시됩니다...
              </p>
            )}
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

MarkdownEditor.propTypes = {
  value: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired,
  allPosts: PropTypes.arrayOf(
    PropTypes.shape({
      title: PropTypes.string,
      slug: PropTypes.string,
    })
  ),
};

MarkdownEditor.defaultProps = {
  value: "",
  allPosts: [],
};
