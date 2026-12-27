import { Check, Copy } from 'lucide-react';
import { tokenizePythonLine, PythonTokenType } from '../utils/scriptGenerator';

interface PythonCodeViewerProps {
  code: string;
  filename: string;
  copied: boolean;
  onCopy: () => void;
  compact?: boolean;
}

const TOKEN_CLASSES: Record<PythonTokenType, string> = {
  keyword: 'text-[#ff7b72]',
  builtin: 'text-[#79c0ff]',
  func: 'text-[#d2a8ff]',
  string: 'text-[#a5d6ff]',
  comment: 'text-[#8b9bb0] italic',
  number: 'text-[#ffa657]',
  plain: 'text-[#e6edf3]',
};

export function PythonCodeViewer({
  code,
  filename,
  copied,
  onCopy,
  compact = false,
}: PythonCodeViewerProps) {
  const lines = code.split('\n');

  return (
    <div className="rounded-lg border border-[#242f3d] bg-[#0a0e14] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#131922] border-b border-[#242f3d]">
        <div className="flex items-center gap-2 text-xs text-[#93a1b3] min-w-0">
          <span className="font-mono font-medium text-[#e6edf3] truncate">{filename}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums whitespace-nowrap shrink-0">{lines.length} lines</span>
          <span aria-hidden="true">·</span>
          <span className="whitespace-nowrap shrink-0">Python 3.10+</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-white bg-[#16a34a] hover:bg-[#15803d] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 shrink-0" />
                <span>Copy Code</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div
        className={`overflow-x-auto overflow-y-auto font-mono text-[13px] leading-6 ${
          compact ? 'max-h-[420px]' : 'max-h-[620px]'
        }`}
        tabIndex={0}
        aria-label={`${filename} source code`}
      >
        <table className="w-full border-collapse">
          <tbody>
            {lines.map((line, idx) => {
              const tokens = tokenizePythonLine(line);
              return (
                <tr key={idx} className="hover:bg-[#131922]/70">
                  <td className="select-none text-right pr-4 pl-4 py-0 text-[#6e7f96] tabular-nums w-12 align-top">
                    {idx + 1}
                  </td>
                  <td className="pr-5 py-0 whitespace-pre">
                    {tokens.length === 0 ? (
                      ' '
                    ) : (
                      tokens.map((tok, tIdx) => (
                        <span key={tIdx} className={TOKEN_CLASSES[tok.type]}>
                          {tok.text}
                        </span>
                      ))
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
