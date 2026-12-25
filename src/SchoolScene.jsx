export default function SchoolScene() {
  return <svg className="school-scene" viewBox="0 0 360 245" fill="none" role="img" aria-label="Иллюстрация школьного здания">
    <defs>
      <linearGradient id="sky" x1="30" y1="0" x2="330" y2="245" gradientUnits="userSpaceOnUse"><stop stopColor="#e9e3ff"/><stop offset="1" stopColor="#b9c9ff"/></linearGradient>
      <linearGradient id="wall" x1="90" y1="100" x2="263" y2="215" gradientUnits="userSpaceOnUse"><stop stopColor="#fff4d9"/><stop offset="1" stopColor="#f4c597"/></linearGradient>
      <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#6a6fbd"/><stop offset="1" stopColor="#a8a2e2"/></linearGradient>
    </defs>
    <path d="M37 106C35 44 92 14 166 19c68 4 131-4 156 49 24 52-4 113-62 137-68 28-151 10-199-29-24-20-23-44-24-70Z" fill="url(#sky)"/>
    <circle cx="273" cy="51" r="20" fill="#ffcf83"/>
    <path d="M55 61h36m-26-8h14m213 39h28m-18-7h10" stroke="white" strokeWidth="4" strokeLinecap="round" opacity=".8"/>
    <path d="m38 202 142-30 143 28-132 35z" fill="#aaa1e8"/>
    <path d="m38 202 153 33 132-35v8l-132 36-153-34z" fill="#8983d1"/>
    <path d="m82 122 95 19v65l-95-20z" fill="url(#wall)" stroke="#d39975" strokeWidth="1.5"/>
    <path d="m177 141 104-25v66l-104 24z" fill="#e7ad88" stroke="#c8876c" strokeWidth="1.5"/>
    <path d="m74 120 91-25 124 22-111 29z" fill="#7465bb"/>
    <path d="m74 120 104 26 111-29v6l-111 29-104-26z" fill="#5b50a4"/>
    <path d="m136 100 44 10v89l-44-10z" fill="#ffdfae" stroke="#d39975" strokeWidth="1.5"/>
    <path d="m180 110 43-12v88l-43 13z" fill="#edb58d" stroke="#c8876c" strokeWidth="1.5"/>
    <path d="m130 99 44-31 56 29-50 17z" fill="#8070c8"/>
    <path d="m130 99 50 15 50-17v5l-50 18-50-15z" fill="#6554ab"/>
    <path d="m174 68 2-17" stroke="#6357a8" strokeWidth="2.5" strokeLinecap="round"/>
    <path d="M176 51c9-7 14 7 24 1l-2 12c-9 5-15-8-23-2z" fill="#f5897e"/>
    <ellipse cx="157" cy="119" rx="8" ry="10" transform="rotate(-13 157 119)" fill="#fff5e3" stroke="#bd865f" strokeWidth="2"/>
    <path d="m157 113 1 7 4 3" stroke="#7960a3" strokeWidth="1.7" strokeLinecap="round"/>
    {[[91,137],[108,141],[91,161],[108,165],[120,146],[120,170]].map(([x,y]) =>
      <g key={x+','+y}><path d={`m${x} ${y} 11 2.4v15l-11-2.4z`} fill="#827cc4" stroke="#f8e3c3" strokeWidth="2"/><path d={`m${x+5.5} ${y+1}v15`} stroke="#dcd5ec" strokeWidth="1.2"/></g>)}
    {[[230,132],[247,128],[264,124],[230,156],[247,152],[264,148]].map(([x,y]) =>
      <g key={x+','+y}><path d={`m${x} ${y} 11-2.7v15l-11 2.7z`} fill="#7368b5" stroke="#f3c6a2" strokeWidth="2"/><path d={`m${x+5.5} ${y-1}v15`} stroke="#c9bce3" strokeWidth="1.2"/></g>)}
    <path d="m149 149 20 4.5v43l-20-4z" fill="#7664b4" stroke="#f6c995" strokeWidth="3"/>
    <path d="m159 152 0 42" stroke="#bca9df" strokeWidth="1.5"/>
    <path d="m142 194 35 8 15-5-35-8z" fill="#f7d1a3"/>
    <path d="m140 199 38 8 17-5-38-8z" fill="#d5a281"/>
    <path d="M59 190v-22m244 18v-24" stroke="#8b686e" strokeWidth="4" strokeLinecap="round"/>
    <path d="M58 148c-14 4-20 21-10 29 8 7 23 5 26-5 5-12-5-26-16-24Z" fill="#68ac9d" stroke="#55998c" strokeWidth="2"/>
    <path d="M302 142c-12 5-18 17-12 26 6 9 23 8 28-3 5-10-4-25-16-23Z" fill="#78b8a7" stroke="#55998c" strokeWidth="2"/>
    <path d="m42 78 2.5 6.5 6.5 2.5-6.5 2.5-2.5 6.5-2.5-6.5-6.5-2.5 6.5-2.5zM316 108l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z" fill="#fff"/>
  </svg>;
}
