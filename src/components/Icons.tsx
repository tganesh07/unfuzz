import type { SVGProps } from "react";
import type { ToolSlug } from "@/tools/types";

type IconProps = SVGProps<SVGSVGElement>;

const baseProps: IconProps = {
  width: 16,
  height: 16,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.9,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
};

export function BrandLogoIcon(props: IconProps) {
  return (
    <svg {...baseProps} width={18} height={18} {...props}>
      <path d="M8 6 4 12l4 6" />
      <path d="m16 6 4 6-4 6" />
      <path d="m13.5 5-3 14" />
    </svg>
  );
}

export function SqlIcon(props: IconProps) {
  return (
    <svg {...baseProps} width={20} height={20} {...props}>
      <ellipse cx="12" cy="5.5" rx="7.5" ry="3" />
      <path d="M4.5 5.5v6.5c0 1.66 3.36 3 7.5 3s7.5-1.34 7.5-3V5.5" />
      <path d="M4.5 12v6.5c0 1.66 3.36 3 7.5 3s7.5-1.34 7.5-3V12" />
    </svg>
  );
}

export function JsonIcon(props: IconProps) {
  return (
    <svg {...baseProps} width={20} height={20} {...props}>
      <path d="M9 4H7a2 2 0 0 0-2 2v3.5a2 2 0 0 1-2 2 2 2 0 0 1 2 2V18a2 2 0 0 0 2 2h2" />
      <path d="M15 4h2a2 2 0 0 1 2 2v3.5a2 2 0 0 0 2 2 2 2 0 0 0-2 2V18a2 2 0 0 1-2 2h-2" />
      <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function XmlIcon(props: IconProps) {
  return (
    <svg {...baseProps} width={20} height={20} {...props}>
      <path d="m7 8-4 4 4 4" />
      <path d="m17 8 4 4-4 4" />
      <path d="m14 5-4 14" />
    </svg>
  );
}

export function UrlIcon(props: IconProps) {
  return (
    <svg {...baseProps} width={20} height={20} {...props}>
      <path d="M10 13a5 5 0 0 0 7.07 0l2.12-2.12a5 5 0 0 0-7.07-7.07L10.7 5.22" />
      <path d="M14 11a5 5 0 0 0-7.07 0L4.8 13.12a5 5 0 0 0 7.07 7.07l1.42-1.41" />
    </svg>
  );
}

export function CompareIcon(props: IconProps) {
  return (
    <svg {...baseProps} width={20} height={20} {...props}>
      <rect x="3" y="4" width="7" height="16" rx="1.5" />
      <rect x="14" y="4" width="7" height="16" rx="1.5" />
      <path d="M5.5 9h2M5.5 13h2M16.5 9h2M17.5 8v2M16.5 13h2" />
    </svg>
  );
}

export function JwtIcon(props: IconProps) {
  return (
    <svg {...baseProps} width={20} height={20} {...props}>
      <circle cx="8.5" cy="12" r="4" />
      <path d="M12.5 12H21" />
      <path d="M17.5 12v3" />
      <path d="M20.5 12v2" />
    </svg>
  );
}

export function Base64Icon(props: IconProps) {
  return (
    <svg {...baseProps} width={20} height={20} {...props}>
      <rect x="3.5" y="5" width="17" height="14" rx="2.5" />
      <path d="M8 9.5h2.5a1.25 1.25 0 0 1 0 2.5H8v-2.5Z" />
      <path d="M8 12h3a1.25 1.25 0 0 1 0 2.5H8V12Z" />
      <path d="M16 9.5l-2.5 3.5h3.2M16 9.5v5" />
    </svg>
  );
}

export function ConvertIcon(props: IconProps) {
  return (
    <svg {...baseProps} width={20} height={20} {...props}>
      <path d="M4 7h12l-3-3" />
      <path d="M20 17H8l3 3" />
      <path d="M16 7l-3 3" />
      <path d="M8 17l3-3" />
    </svg>
  );
}

export function RegexIcon(props: IconProps) {
  return (
    <svg {...baseProps} width={20} height={20} {...props}>
      <circle cx="6.5" cy="17.5" r="2" fill="currentColor" stroke="none" />
      <path d="M15 5v10" />
      <path d="m10.7 7.5 8.6 5" />
      <path d="m19.3 7.5-8.6 5" />
    </svg>
  );
}

export function HashIcon(props: IconProps) {
  return (
    <svg {...baseProps} width={20} height={20} {...props}>
      <path d="M4 9h16M4 15h16M10 3 8 21M16 3l-2 18" />
    </svg>
  );
}

export function ClockIcon(props: IconProps) {
  return (
    <svg {...baseProps} width={20} height={20} {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  );
}

export function CronIcon(props: IconProps) {
  return (
    <svg {...baseProps} width={20} height={20} {...props}>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
      <path d="M8 3v4M16 3v4M3.5 9.5h17" />
      <path d="M8.5 14h2M13.5 14h2M8.5 17.5h2" />
    </svg>
  );
}

export function TextListIcon(props: IconProps) {
  return (
    <svg {...baseProps} width={20} height={20} {...props}>
      <path d="M9 6h11M9 12h11M9 18h11" />
      <path d="m4 6 1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2" />
    </svg>
  );
}

export function GeneratorIcon(props: IconProps) {
  return (
    <svg {...baseProps} width={20} height={20} {...props}>
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <circle cx="9" cy="9" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="15" cy="9" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="9" cy="15" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="15" cy="15" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function ToolIcon({ slug, ...props }: IconProps & { slug: ToolSlug }) {
  switch (slug) {
    case "sql-formatter":
      return <SqlIcon {...props} />;
    case "json-formatter":
      return <JsonIcon {...props} />;
    case "xml-formatter":
      return <XmlIcon {...props} />;
    case "url-encoder":
      return <UrlIcon {...props} />;
    case "string-compare":
      return <CompareIcon {...props} />;
    case "jwt-decoder":
      return <JwtIcon {...props} />;
    case "base64":
      return <Base64Icon {...props} />;
    case "json-converter":
      return <ConvertIcon {...props} />;
    case "regex-tester":
      return <RegexIcon {...props} />;
    case "hash-generator":
      return <HashIcon {...props} />;
    case "timestamp":
      return <ClockIcon {...props} />;
    case "cron-parser":
      return <CronIcon {...props} />;
    case "text-tools":
      return <TextListIcon {...props} />;
    case "generators":
      return <GeneratorIcon {...props} />;
  }
}

export function SunIcon(props: IconProps) {
  return (
    <svg {...baseProps} {...props}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2.2M12 19.8V22M4.93 4.93l1.56 1.56M17.51 17.51l1.56 1.56M2 12h2.2M19.8 12H22M4.93 19.07l1.56-1.56M17.51 6.49l1.56-1.56" />
    </svg>
  );
}

export function MoonIcon(props: IconProps) {
  return (
    <svg {...baseProps} {...props}>
      <path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a6.8 6.8 0 0 0 11 11Z" />
    </svg>
  );
}

export function ShieldIcon(props: IconProps) {
  return (
    <svg {...baseProps} width={18} height={18} {...props}>
      <path d="M12 3 5 6v6c0 4.5 3 7.8 7 9 4-1.2 7-4.5 7-9V6l-7-3Z" />
      <path d="m9.2 12.2 1.8 1.8 3.8-4" />
    </svg>
  );
}

export function CpuIcon(props: IconProps) {
  return (
    <svg {...baseProps} width={18} height={18} {...props}>
      <rect x="6" y="6" width="12" height="12" rx="2" />
      <rect x="9.5" y="9.5" width="5" height="5" rx="0.5" />
      <path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" />
    </svg>
  );
}

export function LockIcon(props: IconProps) {
  return (
    <svg {...baseProps} width={18} height={18} {...props}>
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}

export function CopyIcon(props: IconProps) {
  return (
    <svg {...baseProps} width={14} height={14} {...props}>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <svg {...baseProps} width={14} height={14} {...props} className="icon-check">
      <path d="m5 12.5 4.2 4.2L19 7" />
    </svg>
  );
}

export function PasteIcon(props: IconProps) {
  return (
    <svg {...baseProps} width={14} height={14} {...props}>
      <rect x="8" y="3" width="8" height="4" rx="1" />
      <path d="M16 5h2a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2" />
    </svg>
  );
}

export function SwapIcon(props: IconProps) {
  return (
    <svg {...baseProps} width={14} height={14} {...props} className="icon-swap">
      <path d="m7 16-4-4 4-4" />
      <path d="M3 12h18" />
      <path d="m17 8 4 4-4 4" />
    </svg>
  );
}

export function TrashIcon(props: IconProps) {
  return (
    <svg {...baseProps} width={14} height={14} {...props}>
      <path d="M3 6h18" />
      <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
      <path d="M19 6v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
    </svg>
  );
}

export function SparkleIcon(props: IconProps) {
  return (
    <svg {...baseProps} width={14} height={14} {...props} className="icon-spark">
      <path d="M12 3 14 9l6 2-6 2-2 6-2-6-6-2 6-2 2-6Z" />
    </svg>
  );
}

export function AlertIcon(props: IconProps) {
  return (
    <svg {...baseProps} width={16} height={16} {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v5" />
      <circle cx="12" cy="16.5" r="0.7" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function ArrowRightIcon(props: IconProps) {
  return (
    <svg {...baseProps} width={15} height={15} {...props}>
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

export function ChevronUpIcon(props: IconProps) {
  return (
    <svg {...baseProps} width={14} height={14} {...props}>
      <path d="m18 15-6-6-6 6" />
    </svg>
  );
}

export function ChevronDownIcon(props: IconProps) {
  return (
    <svg {...baseProps} width={14} height={14} {...props}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export function SearchIcon(props: IconProps) {
  return (
    <svg {...baseProps} width={15} height={15} {...props}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.8-3.8" />
    </svg>
  );
}

export function MenuIcon(props: IconProps) {
  return (
    <svg {...baseProps} width={17} height={17} {...props}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <svg {...baseProps} width={16} height={16} {...props}>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}
