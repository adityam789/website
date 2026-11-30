import { ImageResponse } from 'next/og';

export const alt = 'Meet-cute.exe: a 12-scene quiz by Aditya';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/** Poster-style share card for /rq: paper background, cherry title, ink border with an offset print shadow. */
export default function RqOgImage() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#FFF4E8' }}>
        <div
          style={{
            width: 1040, height: 470, display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
            padding: '48px 56px', background: '#FFF4E8', border: '4px solid #231A16', borderRadius: 32,
            boxShadow: '12px 12px 0 #231A16', color: '#231A16',
          }}
        >
          <div style={{ display: 'flex', fontSize: 30, fontFamily: 'monospace', color: '#C81E35' }}>a 12-scene quiz by aditya · ~3 min</div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', fontSize: 120, lineHeight: 1, letterSpacing: -3, color: '#C81E35' }}>Meet-cute.exe</div>
            <div style={{ display: 'flex', borderTop: '3px dashed #231A16', marginTop: 32, paddingTop: 28, fontSize: 34 }}>
              12 scenes. Pick yours, see mine. Plot twists welcome.
            </div>
          </div>
          <div style={{ display: 'flex', fontSize: 26, fontFamily: 'monospace', color: '#5A4A42' }}>mahicodes.com/rq</div>
        </div>
      </div>
    ),
    size,
  );
}
