const paths = {
  brand: 'm3 4 8 8-8 8m10 0h8',
  search: 'm21 21-4.4-4.4M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z',
  arrowUpRight: 'M6 18 18 6M8 6h10v10',
  arrowRight: 'M4 12h15m-6-6 6 6-6 6',
  arrowUp: 'M12 20V4m-6 6 6-6 6 6',
  chevron: 'm6 9 6 6 6-6',
  plus: 'M12 5v14M5 12h14',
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
