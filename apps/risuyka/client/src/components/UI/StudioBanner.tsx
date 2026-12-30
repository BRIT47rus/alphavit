import { Link } from 'react-router-dom';
import { THEME as t } from '../../utils/theme';
import wink from '../../art/wink.webp';
import ArtIcon from '../Canvas/ArtIcon';

function Rainbow() {
  const colors = [t.pink, t.orange, t.yellow, t.green, t.cyan, t.blue, t.purple];
  return (
    <svg aria-hidden="true" className="absolute inset-0 h-full w-full" viewBox="0 0 430 214" fill="none">
      <g transform="rotate(-8 210 180)" strokeLinecap="round">
        {colors.map((color, i) => {
          const r = 147 - i * 13;
          return <path key={color} d={`M${206-r} 185a${r} ${r} 0 0 1 ${2*r} 0`} stroke={color} strokeWidth={14} />;
        })}
        <path d="M66 138q26-77 108-98" stroke={t.surface} opacity=".53" strokeWidth="4" strokeDasharray="9 12"/>
      </g>
      <path d="M14 214c-16-29 17-44 35-31 6-54 74-56 83-6 28-14 54 7 47 37M265 214c-6-21 17-41 37-30 6-43 70-48 83-7 18-21 53 5 38 37"
        fill={t.surface} stroke={t.backgroundTop} strokeWidth="4"/>
      <g strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
        <path d="m60 26 9 16 17 2-12 13 3 18-16-8-16 9 3-18-14-13 18-3Z" fill={t.yellow} stroke={t.orange} transform="rotate(15 60 51)" />
        <path d="M354 46q10-24 26-9 13 14-20 38-42-10-33-30 9-17 27 1Z" fill={t.pink} stroke={t.pink} />
        <path d="m24 102 2 17m-10-7 18-3M391 98l6 19m-13-6 20-7" stroke={t.blue}/>
        <path d="M111 22l6 12m-9-3 12-6m173 1 4-12m-8 4 12 4" stroke={t.cyan}/>
        <path d="m104 162-4 13m-4-9 12 4m122-84 5 14m-10-4 14-5" stroke={t.gold}/>
      </g>
    </svg>
  );
}

export default function StudioBanner() {
  return (
    <section className="studio-banner">
      <div className="banner-art" aria-hidden="true">
        <Rainbow />
        <img src={wink} alt="" draggable="false" width={192} height={192} />
      </div>
      <div className="relative">
        <h1 className="font-black leading-tight">Рисуй, что хочешь!</h1>
        <p className="mt-1 hidden font-bold text-text-secondary md:block">Радужная кисть, краски и штампы</p>
        <div className="banner-actions">
          <Link to="/play/free" className="studio-btn studio-download">
            <ArtIcon name="brush" /> Рисовать
          </Link>
          <Link to="/play/free" state={{ album: true }} className="studio-btn">
            <ArtIcon name="book" /> Мой альбом
          </Link>
        </div>
      </div>
    </section>
  );
}
