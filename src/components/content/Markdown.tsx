import { memo, type ReactNode } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { Link } from 'react-router-dom';
import { Callout, type CalloutKind } from '@/components/ui';
import { createSlugger } from '@/content/markdown';
import { Widget } from './Widget';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Node = { type: string; tagName?: string; value?: string; children?: Node[]; properties?: Record<string, unknown>; data?: any };

const CALLOUT_TYPES: Record<string, CalloutKind> = {
  NOTE: 'note',
  TIP: 'tip',
  WARNING: 'warning',
  CAUTION: 'warning',
  MISCONCEPTION: 'misconception',
  EXAMPLE: 'example',
  VERIFIED: 'verified-spec',
  PRINCIPLE: 'principle',
  MODEL: 'simplified-model',
  CALCULATED: 'calculated',
  ASSUMPTION: 'assumption',
  ESTIMATE: 'estimate',
  MEASURED: 'measured',
};

/**
 * remark plugin: `> [!TYPE] Optional title` blockquotes become callouts.
 * The marker is removed and the type/title passed via hProperties.
 */
function remarkCallouts() {
  return (tree: Node) => {
    const walk = (node: Node) => {
      if (node.type === 'blockquote') {
        const para = node.children?.[0];
        const first = para?.type === 'paragraph' ? para.children?.[0] : undefined;
        if (first?.type === 'text' && first.value) {
          const m = /^\[!([A-Z]+)\][ \t]*([^\n]*)\n?/.exec(first.value);
          if (m && CALLOUT_TYPES[m[1]]) {
            first.value = first.value.slice(m[0].length);
            node.data = { ...(node.data ?? {}), hProperties: { 'data-callout': CALLOUT_TYPES[m[1]], 'data-title': m[2] || undefined } };
            if (!first.value && para!.children!.length > 1 && para!.children![1].type === 'break') para!.children!.splice(1, 1);
          }
        }
      }
      node.children?.forEach(walk);
    };
    walk(tree);
  };
}

function textOf(node: Node): string {
  if (node.type === 'text') return node.value ?? '';
  // KaTeX output: use the annotation (TeX source) only, to match extractSections().
  if (node.tagName === 'annotation') return '';
  if (node.properties && Array.isArray(node.properties.className) && (node.properties.className as string[]).includes('katex-mathml')) return '';
  return (node.children ?? []).map(textOf).join('');
}

/** rehype plugin: id attributes on headings using the same slugger as the TOC. */
function rehypeHeadingIds() {
  return (tree: Node) => {
    const slug = createSlugger();
    const walk = (node: Node) => {
      // Display math scrolls horizontally when wide: make it keyboard-focusable.
      if (node.type === 'element' && Array.isArray(node.properties?.className) && (node.properties!.className as string[]).includes('katex-display')) {
        node.properties = { ...node.properties, tabIndex: 0 };
      }
      if (node.type === 'element' && /^h[1-6]$/.test(node.tagName ?? '')) {
        node.properties = { ...(node.properties ?? {}), id: slug(textOf(node).trim()) };
      }
      node.children?.forEach(walk);
    };
    walk(tree);
  };
}

const components: Components = {
  a({ href, children, ...rest }) {
    if (href && href.startsWith('/')) return <Link to={href}>{children}</Link>;
    if (href && href.startsWith('#/')) return <Link to={href.slice(1)}>{children}</Link>;
    const external = href && /^https?:/.test(href);
    return (
      <a href={href} {...(external ? { target: '_blank', rel: 'noreferrer noopener' } : {})} {...rest}>
        {children}
      </a>
    );
  },
  blockquote({ node: _n, children, ...props }) {
    const p = props as Record<string, unknown>;
    const kind = p['data-callout'] as CalloutKind | undefined;
    if (kind) return <Callout kind={kind} title={(p['data-title'] as string) || undefined}>{children}</Callout>;
    return <blockquote>{children}</blockquote>;
  },
  table({ children }) {
    return (
      <div className="not-prose-table my-5 overflow-x-auto rounded-md border border-line">
        <table className="w-full">{children}</table>
      </div>
    );
  },
  pre({ children, node }) {
    const code = node?.children?.[0] as Node | undefined;
    const cls = (code?.properties?.className as string[] | undefined) ?? [];
    if (cls.includes('language-widget')) {
      const spec = textOf(code!).trim();
      return <Widget spec={spec} />;
    }
    return <pre>{children}</pre>;
  },
  img({ src, alt }) {
    return (
      <figure className="my-6">
        <img src={typeof src === 'string' ? src : undefined} alt={alt ?? ''} className="mx-auto rounded-md border border-line" loading="lazy" />
        {alt && <figcaption className="mt-2 text-center text-xs text-muted">{alt}</figcaption>}
      </figure>
    );
  },
};

export const Markdown = memo(function Markdown({ children, className, compact }: { children: string; className?: string; compact?: boolean }): ReactNode {
  return (
    <div className={`vl-prose prose ${compact ? 'prose-sm' : 'prose-slate'} max-w-none dark:prose-invert ${className ?? ''}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath, remarkCallouts]}
        rehypePlugins={[[rehypeKatex, { throwOnError: false, strict: 'ignore' }], rehypeHeadingIds]}
        components={components}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
});
