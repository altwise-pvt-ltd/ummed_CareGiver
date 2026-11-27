import { generateHTML } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';

// One schema for the staff editor and the parent post page: paragraphs, H2/H3, bold, italic,
// underline, lists, quotes and links. Nothing else can be stored or shown.
export const richTextExtensions = [
  StarterKit.configure({
    heading: { levels: [2, 3] },
    code: false,
    codeBlock: false,
    horizontalRule: false,
    strike: false,
    link: {
      openOnClick: false,
      autolink: true,
      defaultProtocol: 'https',
      HTMLAttributes: { target: '_blank', rel: 'noopener noreferrer nofollow' },
    },
  }),
];

const SAFE_HREF = /^(https?:\/\/|mailto:)/i;

// Drops links whose address isn't http(s) or mailto (e.g. javascript:), keeping their text.
function cleanLinks(node) {
  if (!node || typeof node !== 'object') return node;
  const marks = node.marks?.filter((m) => m.type !== 'link' || SAFE_HREF.test(m.attrs?.href ?? ''));
  return {
    ...node,
    ...(node.marks && { marks }),
    ...(node.content && { content: node.content.map(cleanLinks) }),
  };
}

/** HTML for a stored TipTap document. Text is escaped by TipTap; only schema nodes are rendered. */
export const renderRichText = (doc) => generateHTML(cleanLinks(doc), richTextExtensions);

/** Plain text of a stored document (for word counts and search). */
export function richTextToPlain(doc) {
  if (!doc) return '';
  if (doc.text) return doc.text;
  return (doc.content ?? []).map(richTextToPlain).join(doc.type === 'doc' ? '\n' : ' ');
}

export const countWords = (text) => (text.trim() ? text.trim().split(/\s+/).length : 0);
