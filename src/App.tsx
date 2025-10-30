import React, { useCallback, useMemo, useRef, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import type { Editor } from "@tiptap/react";
import { Card, CardContent, CardHeader } from "./components/ui/card.js";
import { Button } from "./components/ui/button.js";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./components/ui/dropdown-menu.js";
import BarsIcon from "./icons/barsIcon.js";
import ChevronIcon from "./icons/chevronIcon.js";
import MessageIcon from "./icons/messageIcon.js";
import Layout2Icon from "./icons/Layout2Icon.js";
import SparkleIcon from "./icons/sparkleIcon.js";
import UndoIcon from "./icons/undoIcon.js";
import RedoIcon from "./icons/redoIcon.js";
import DotsIcon from "./icons/dotsIcon.js";
import PinIcon from "./icons/pinIcon.js";
import ArrowsIcon from "./icons/arrowsIcon.js";
import LayoutIcon from "./icons/layoutIcon.js";
import PenIcon from "./icons/penIcon.js";
import SearchIcon from "./icons/searchIcon.js";
import CheckIcon from "./icons/checkIcon.js";
import TemplatesIcon from "./icons/templatesIcon.js";
import ImportIcon from "./icons/importIcon.js";
import ActivePinIcon from "./icons/activePinIcon.js";

type CommandOption = {
  title: string;
  action: (editor: Editor) => void;
};

function insertTodoList(editor: Editor) {
  editor
    .chain()
    .focus()
    .insertContent({
      type: "bulletList",
      content: [
        { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: " • Example to-do" }] }] },
        { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: " • Another task" }] }] },
      ],
    })
    .run();
}

const STATIC_TEMPLATES = [
  {
    id: "meeting-notes",
    title: "Meeting notes",
    json: {
      type: "doc",
      content: [
        { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Meeting notes" }] },
        { type: "paragraph", content: [{ type: "text", text: "Attendees: \n- " }] },
        {
          type: "bulletList",
          content: [
            { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Action item 1" }] }] },
          ],
        },
      ],
    },
  },
  {
    id: "blog-outline",
    title: "Blog outline",
    json: {
      type: "doc",
      content: [
        { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Blog title" }] },
        { type: "paragraph", content: [{ type: "text", text: "Intro paragraph..." }] },
        { type: "heading", attrs: { level: 3 }, content: [{ type: "text", text: "Section 1" }] },
        { type: "paragraph", content: [{ type: "text", text: "Notes..." }] },
      ],
    },
  },
];

export default function TiptapCustomEditor({ autoFocus = true }) {
  const [showTemplateUI, setShowTemplateUI] = useState(true);
  const [templates] = useState(STATIC_TEMPLATES);
  const [inputText, setInputText] = useState("");
  const [isActivePin, setIsActivePin] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Slash menu state
  const [slashQuery, setSlashQuery] = useState("");
  const [slashVisible, setSlashVisible] = useState(false);
  const [slashPosition, setSlashPosition] = useState({ left: 0, top: 0 });

  const commandOptions = [
    { title: "Paragraph", action: (editor: Editor) => editor.chain().focus().setParagraph().run() },
    { title: "Heading 1", action: (editor: Editor) => editor.chain().focus().toggleHeading({ level: 1 }).run() },
    { title: "Heading 2", action: (editor: Editor) => editor.chain().focus().toggleHeading({ level: 2 }).run() },
    { title: "Bullet List", action: (editor: Editor) => editor.chain().focus().toggleBulletList().run() },
    { title: "Numbered List", action: (editor: Editor) => editor.chain().focus().toggleOrderedList().run() },
    { title: "To-Do List", action: (editor: Editor) => insertTodoList(editor) },
  ];

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] }
      }),
      Placeholder.configure({ placeholder: "Write, or '/' for commands" }),
    ],
    content: inputText,
    autofocus: autoFocus ? "end" : false,
    onUpdate: ({ editor }) => {
      console.log(editor.getHTML())
      console.log(editor.getJSON())

      setInputText(editor.state.doc.textContent);
      const text = editor.state.doc.textContent.trim();
      setShowTemplateUI(text.length === 0);
    },
    onTransaction: ({ editor }) => {
      const { state } = editor;
      const { from } = state.selection;
      const textBefore = state.doc.textBetween(from - 50, from, "\n");
    
      const slashMatch = textBefore.match(/\/([a-zA-Z0-9]*)$/);
      if (slashMatch) {
        const query = slashMatch[1];
        const coords = editor.view.coordsAtPos(from);
    
        // Get editor container position
        const editorEl = editor.view.dom.closest(".editor-wrapper");
        if (!editorEl) return;
    
        const editorRect = editorEl.getBoundingClientRect();
        const left = coords.left - editorRect.left;
        const top = coords.bottom - editorRect.top;
    
        setSlashQuery(query ?? "");
        setSlashPosition({ left, top });
        setSlashVisible(true);
      } else {
        setSlashVisible(false);
      }
    },
  });

  const filteredCommands = useMemo(() => {
    if (!slashQuery) return commandOptions;
    return commandOptions.filter((cmd) =>
      cmd.title.toLowerCase().includes(slashQuery.toLowerCase())
    );
  }, [slashQuery]);

  const handleCommandSelect = (cmd: CommandOption) => {
    if (!editor) return;
    cmd.action(editor);
    setSlashVisible(false);
    editor.commands.deleteRange({
      from: editor.state.selection.from - (slashQuery.length + 1),
      to: editor.state.selection.from,
    });
  };

  const insertTemplateById = useCallback(
    (id: string) => {
      const t = templates.find((x) => x.id === id);
      if (!t || !editor) return;
      editor.commands.setContent(t.json);
      setShowTemplateUI(false);
      setTimeout(() => editor.commands.focus("end"), 20);
    },
    [editor, templates]
  );

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editor) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result;
      if (typeof text === "string") {
        editor.commands.setContent(`<p>${text}</p>`);
        setShowTemplateUI(false);
      }
    };
    reader.readAsText(file);
  };

  const handleAskAI = () => alert("Ask AI");
  const handleMakeResearch = () => alert("Make research");
  const handleCreateTodo = () => editor && insertTodoList(editor);

  const renderTemplateUI = () => (
    <div className="w-fit flex flex-col gap-6">
      <div className="w-fit flex flex-col gap-1">
        <p className="font-medium text-base leading-[20px] text-[#C8C8D0]">AI Prompts & Shortcuts</p>
        <div className="flex flex-col">
          <Button variant="ghost" className="justify-start" style={{ paddingInlineStart: 0 }} onClick={handleAskAI}><SparkleIcon /> Ask AI</Button>
          <Button variant="ghost" className="justify-start" style={{ paddingInlineStart: 0 }} onClick={handleMakeResearch}><SearchIcon /> Make Research</Button>
          <Button variant="ghost" className="justify-start" style={{ paddingInlineStart: 0 }} onClick={handleCreateTodo}><CheckIcon /> Create To-Do List</Button>
        </div>
      </div>

      <div className="w-fit flex flex-col gap-1">
        <p className="font-medium text-base leading-[20px] text-[#C8C8D0]">AI Prompts & Shortcuts</p>
        <div className="flex flex-col">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" style={{ paddingInlineStart: 0 }} className="justify-start"><TemplatesIcon /> Templates</Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              {templates.map((t) => (
                <DropdownMenuItem key={t.id} onClick={() => insertTemplateById(t.id)}>
                  {t.title}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <Button variant="ghost" style={{ paddingInlineStart: 0 }} className="justify-start" onClick={() => fileInputRef.current?.click()}>
            <ImportIcon />
            Import
            <input ref={fileInputRef} type="file" accept=".txt,.doc,.docx" onChange={handleImport} className="hidden" />
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col h-screen">
      {/* Header */}
      <div className="flex items-center justify-between w-full pr-3 pl-2 py-1">
        <div className="flex items-center gap-2">
          <BarsIcon />
          <span className="font-medium text-sm">Godfather</span>
          <ChevronIcon />
          <Button variant="outline" size="sm" className="gap-1 h-[36px]"><PenIcon /> Draft</Button>
          <Button className="gap-1 bg-[#353342] text-white"><LayoutIcon /> Board</Button>
          {isActivePin && <Button variant="outline" size="sm" className="h-[36px]">Untitled Doc</Button>}
        </div>
        <div className="flex items-center gap-4">
          <MessageIcon />
          <Layout2Icon />
          <SparkleIcon />
        </div>
      </div>

      {/* Editor */}
      <Card className="mx-1 flex-1 flex flex-col">
        <CardHeader className="flex items-center justify-between flex-row border-b">
          <div className="flex items-center gap-4">
            <UndoIcon />
            <RedoIcon />
            <span className="text-sm font-medium">Untitled Doc</span>
          </div>
          <div className="flex items-center gap-4">
            <DotsIcon />
            <button onClick={() => setIsActivePin((prev) => !prev)}>
              {isActivePin ? <ActivePinIcon /> : <PinIcon />}
            </button>
            <ArrowsIcon />
          </div>
        </CardHeader>

        <CardContent className="flex justify-center w-full">
          <div className="flex flex-col gap-8 w-[40vw] py-6 relative">
            <h1 className="text-3xl font-semibold">Untitled doc</h1>

            <div className="editor-wrapper relative">
              <EditorContent editor={editor} />
              {slashVisible && (
                <div
                  style={{
                    position: "absolute",
                    left: slashPosition.left,
                    top: slashPosition.top,
                    zIndex: 50,
                  }}
                  className="w-64 bg-white border shadow-md rounded-lg p-2"
                >
                  <div className="text-xs text-gray-500 mb-2">Commands</div>
                  {filteredCommands.length > 0 ? (
                    filteredCommands.map((cmd) => (
                      <div
                        key={cmd.title}
                        onClick={() => handleCommandSelect(cmd)}
                        className="p-2 hover:bg-gray-100 cursor-pointer text-sm rounded"
                      >
                        {cmd.title}
                      </div>
                    ))
                  ) : (
                    <div className="p-2 text-sm text-gray-400">No results</div>
                  )}
                </div>
              )}
            </div>

            {showTemplateUI && renderTemplateUI()}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
