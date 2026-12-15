import { generateHTML } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';

// The schema for post bodies: paragraphs, H2/H3, bold, italic, underline, lists, quotes and links.
// This is the parent app's copy. It must match the staff app's (../Ummed, src/shared/lib/richText.js),
// where posts are written: change both together. A format only the staff side knows makes the post
// page fall back to plain text (see RichBody in PostPage.jsx).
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

/** Plain text of a stored document (the fallback when it can't be drawn as rich text). */
export function richTextToPlain(doc) {
  if (!doc) return '';
  if (doc.text) return doc.text;
  return (doc.content ?? []).map(richTextToPlain).join(doc.type === 'doc' ? '\n' : ' ');
}

