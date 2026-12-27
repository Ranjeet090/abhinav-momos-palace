interface BrandMarkProps {
  className?: string;
}

export function BrandMark({ className = 'w-9 h-9' }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="18" fill="#24483D" />
      <path
        d="M32 15C21.2 15 13 24.4 13 36.2C13 43.2 19.6 47.5 32 47.5C44.4 47.5 51 43.2 51 36.2C51 24.4 42.8 15 32 15Z"
        fill="#FFF8EF"
      />
      <path
        d="M32 16V30"
        stroke="#C7432B"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M23.5 19.5C25.5 24.5 28 28 32 30"
        stroke="#C7432B"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M40.5 19.5C38.5 24.5 36 28 32 30"
        stroke="#C7432B"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="32" cy="14.5" r="2.2" fill="#F2C66D" />
    </svg>
  );
}
