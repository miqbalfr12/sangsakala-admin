import { ImageResponse } from 'next/og';
import fs from 'fs';
import path from 'path';

export const runtime = 'nodejs';
export const alt = 'Sangsakala IT Admin & Control Center';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image() {
  const oswaldBold = await fs.promises.readFile(
    path.join(process.cwd(), 'public/fonts/Oswald-Bold.ttf')
  );
  const shareTechMono = await fs.promises.readFile(
    path.join(process.cwd(), 'public/fonts/ShareTechMono.ttf')
  );

  const logoBuffer = await fs.promises.readFile(
    path.join(process.cwd(), 'public/logo-sangsakala.png')
  );
  const logoBase64 = `data:image/png;base64,${logoBuffer.toString('base64')}`;

  const accentColor = '#FF4655';

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#05070B',
          backgroundImage:
            'radial-gradient(circle at 85% 50%, rgba(255, 70, 85, 0.18) 0%, rgba(5, 7, 11, 0) 65%), linear-gradient(135deg, #080B10 0%, #030407 100%)',
          color: '#ECE8E1',
          padding: '48px 56px',
          position: 'relative',
          overflow: 'hidden',
          fontFamily: 'Share Tech Mono, monospace',
        }}
      >
        {/* Tactical Grid */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            backgroundImage:
              'linear-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255, 255, 255, 0.03) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
            pointerEvents: 'none',
          }}
        />

        {/* Crosshairs (+) */}
        <div style={{ position: 'absolute', top: 24, left: 28, color: accentColor, fontSize: 20, display: 'flex' }}>+</div>
        <div style={{ position: 'absolute', top: 24, right: 28, color: accentColor, fontSize: 20, display: 'flex' }}>+</div>
        <div style={{ position: 'absolute', bottom: 24, left: 28, color: accentColor, fontSize: 20, display: 'flex' }}>+</div>
        <div style={{ position: 'absolute', bottom: 24, right: 28, color: accentColor, fontSize: 20, display: 'flex' }}>+</div>

        {/* Top Accent Line */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: 3,
            display: 'flex',
            background: `linear-gradient(90deg, transparent 0%, ${accentColor} 30%, ${accentColor} 70%, transparent 100%)`,
          }}
        />

        {/* Top HUD Status */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            width: '100%',
            zIndex: 10,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              fontSize: 13,
              letterSpacing: '0.18em',
              color: 'rgba(236, 232, 225, 0.7)',
            }}
          >
            <div
              style={{
                width: 8,
                height: 8,
                backgroundColor: accentColor,
                borderRadius: '50%',
                display: 'flex',
                boxShadow: `0 0 10px ${accentColor}`,
              }}
            />
            <span>SYS.ADMIN // RESTRICTED ACCESS TERMINAL</span>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 13,
              letterSpacing: '0.18em',
              color: 'rgba(236, 232, 225, 0.6)',
            }}
          >
            <span>SECURITY LEVEL // ALPHA</span>
            <span style={{ color: accentColor, fontWeight: 'bold' }}>[AUTH_REQ]</span>
          </div>
        </div>



        {/* Main Content Area */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
            zIndex: 10,
            margin: 'auto 0',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 780 }}>
            {/* Pill Badge */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '6px 14px',
                backgroundColor: 'rgba(255, 70, 85, 0.12)',
                border: '1px solid rgba(255, 70, 85, 0.45)',
                marginBottom: 20,
                alignSelf: 'flex-start',
              }}
            >
              <div style={{ width: 6, height: 6, backgroundColor: accentColor, display: 'flex' }} />
              <span style={{ fontSize: 12, letterSpacing: '0.22em', color: '#ECE8E1', fontWeight: 'bold' }}>
                ADMIN.SANGSAKALA.COM // CONTROL CENTER
              </span>
            </div>

            {/* Display Headline */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                fontFamily: 'Oswald, sans-serif',
                fontSize: 66,
                fontWeight: 700,
                lineHeight: 1.05,
                letterSpacing: '-0.01em',
                textTransform: 'uppercase',
                marginBottom: 16,
              }}
            >
              <span style={{ color: '#ECE8E1', textShadow: '0 2px 10px rgba(0,0,0,0.5)' }}>
                IT COMMAND CENTER &
              </span>
              <span style={{ color: accentColor, textShadow: `0 0 35px ${accentColor}85` }}>
                SCORING DESK CONTROL.
              </span>
            </div>

            {/* Sub-Headline */}
            <p
              style={{
                fontSize: 20,
                color: 'rgba(236, 232, 225, 0.78)',
                lineHeight: 1.45,
                margin: 0,
                maxWidth: 700,
                fontFamily: 'sans-serif',
              }}
            >
              Pusat Kontrol IT, Manajemen G-BT, Verifikasi Tiket, dan Administrasi Scoring Panahan Sangsakala.
            </p>
          </div>

          {/* Right Logo Card */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
              padding: '24px 32px',
              backgroundColor: 'rgba(8, 11, 16, 0.85)',
              border: `1px solid ${accentColor}55`,
              boxShadow: `0 0 35px ${accentColor}25`,
              marginRight: 20,
            }}
          >
            <div style={{ position: 'absolute', top: -1, left: -1, width: 10, height: 10, borderTop: `2px solid ${accentColor}`, borderLeft: `2px solid ${accentColor}`, display: 'flex' }} />
            <div style={{ position: 'absolute', top: -1, right: -1, width: 10, height: 10, borderTop: `2px solid ${accentColor}`, borderRight: `2px solid ${accentColor}`, display: 'flex' }} />
            <div style={{ position: 'absolute', bottom: -1, left: -1, width: 10, height: 10, borderBottom: `2px solid ${accentColor}`, borderLeft: `2px solid ${accentColor}`, display: 'flex' }} />
            <div style={{ position: 'absolute', bottom: -1, right: -1, width: 10, height: 10, borderBottom: `2px solid ${accentColor}`, borderRight: `2px solid ${accentColor}`, display: 'flex' }} />

            <img
              src={logoBase64}
              alt="Logo Sangsakala"
              style={{
                width: 140,
                height: 200,
                objectFit: 'contain',
                filter: `drop-shadow(0 0 15px ${accentColor}60)`,
              }}
            />

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                marginTop: 12,
                borderTop: '1px solid rgba(255, 255, 255, 0.1)',
                paddingTop: 10,
                width: '100%',
              }}
            >
              <span style={{ fontFamily: 'Oswald, sans-serif', fontSize: 18, fontWeight: 700, letterSpacing: '0.2em', color: '#ECE8E1' }}>
                SANGSAKALA
              </span>
              <span style={{ fontSize: 9, letterSpacing: '0.25em', color: accentColor, marginTop: 2, fontWeight: 'bold' }}>
                ADMIN CONTROL HUB
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Feature Chips */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
            zIndex: 10,
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            paddingTop: 18,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 14px', backgroundColor: 'rgba(255, 255, 255, 0.04)', border: '1px solid rgba(255, 255, 255, 0.12)', fontSize: 12, letterSpacing: '0.1em', color: '#ECE8E1' }}>
              <span style={{ color: accentColor }}>[ 🔒 ]</span>
              <span>RESTRICTED ACCESS</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 14px', backgroundColor: 'rgba(255, 255, 255, 0.04)', border: '1px solid rgba(255, 255, 255, 0.12)', fontSize: 12, letterSpacing: '0.1em', color: '#ECE8E1' }}>
              <span style={{ color: accentColor }}>[ ⚡ ]</span>
              <span>G-BT CONTROL</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 14px', backgroundColor: 'rgba(255, 255, 255, 0.04)', border: '1px solid rgba(255, 255, 255, 0.12)', fontSize: 12, letterSpacing: '0.1em', color: '#ECE8E1' }}>
              <span style={{ color: accentColor }}>[ 🛡️ ]</span>
              <span>PANITIA & IT DESK</span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11, letterSpacing: '0.2em', color: 'rgba(236, 232, 225, 0.45)' }}>
            <span>INTERNAL // USE ONLY</span>
            <span>•</span>
            <span style={{ color: accentColor }}>AUTHORIZED ONLY</span>
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: 'Oswald', data: oswaldBold, style: 'normal', weight: 700 },
        { name: 'Share Tech Mono', data: shareTechMono, style: 'normal', weight: 400 },
      ],
    }
  );
}
