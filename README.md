# Base44 App


This app was created automatically by Base44.
It's a Vite+React app that communicates with the Base44 API.

## Running the app

```bash
npm install
npm run dev
```

## Building the app

```bash
npm run build
```

For more information and support, please contact Base44 support at app@base44.com.

## Editor notes (Tiptap GFM WYSIWYG)

- We replaced the legacy textarea-based markdown editor with Tiptap (GFM-friendly) in `src/components/blog/MarkdownEditor.jsx`.
- Key packages installed:
	- `@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/extension-link`, `@tiptap/extension-image`
	- `@tiptap/extension-table`, `@tiptap/extension-table-row`, `@tiptap/extension-table-header`, `@tiptap/extension-table-cell`
	- `@tiptap/extension-task-list`, `@tiptap/extension-task-item`
	- `@tiptap/extension-code-block-lowlight`, `lowlight`
	- `tiptap-markdown` (markdown serialization), `markdown-it`, `markdown-it-task-lists`

### Behavior

- Two-way sync with Markdown:
	- Initialize editor from Markdown via `markdown-it` HTML rendering.
	- Serialize back to Markdown using `editor.storage.markdown.getMarkdown()` from `tiptap-markdown`.
- Image paste upload is supported via Base44 integration.
- Smart quotes toggle preserved.
- Toolbar actions (HR, table, footnote) preserved.
- Preview still uses `WikiMarkdown` and remains unchanged.

If you see a large bundle size warning, consider dynamic imports for heavy pages.