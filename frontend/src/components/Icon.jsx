const paths = {
  brand: 'm3 4 8 8-8 8m10 0h8',
  search: 'm21 21-4.4-4.4M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z',
  arrowUpRight: 'M6 18 18 6M8 6h10v10',
  arrowRight: 'M4 12h15m-6-6 6 6-6 6',
  arrowUp: 'M12 20V4m-6 6 6-6 6 6',
  chevron: 'm6 9 6 6 6-6',
  plus: 'M12 5v14M5 12h14',
  eye: 'M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Zm12.5 0a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
  eyeOff: 'm3 3 18 18M10.4 6.1A11 11 0 0 1 12 6c6.5 0 10 6 10 6a14 14 0 0 1-3 3.5M6.3 7.8A16 16 0 0 0 2 12s3.5 6 10 6a11 11 0 0 0 4.6-1',
  layers: 'M4 6h16M4 12h16M4 18h16',
  chat: 'M5 19v-4a4 4 0 0 1-2-3.5v-3A4 4 0 0 1 7 4h10a4 4 0 0 1 4 4.5v3a4 4 0 0 1-4 4.5H9l-4 3Z',
};

export default function Icon({ name, className = 'size-4' }) {
  return (
    <svg aria-hidden="true" className={className + ' shrink-0'} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75">
      <path d={paths[name]} />
    </svg>
  );
}
